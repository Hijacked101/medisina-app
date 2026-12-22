# Medisina — System Architecture

Target design for the whole application, optimized so any agent can understand the system from this one file.

> This document describes the intended boundaries and request flow. For what is actually wired today, use [`docs/system-map/AGENTS.md`](./system-map/AGENTS.md) and [`Project Tracker.md`](../Project%20Tracker.md), then inspect the source. In particular, the web store is still local/demo state. Sign-in against Supabase is wired but has not been run against a provisioned project.

## 1. High-level diagram

```mermaid
flowchart LR
  subgraph Client["apps/web — PWA (React + TS + Vite)"]
    C[Customer]
    P[Pharmacist]
    D[Driver]
    SW[Service Worker<br/>offline cache · reminders · push]
  end

  subgraph API["apps/api — Hono thin layer"]
    LOG[requestLog<br/>id · LOG_LEVEL]
    AUTH[requireAuth<br/>JWT → role · botica]
    VAL[validate<br/>zod @ packages/shared]
    BIZ[business rules<br/>ownership · FDA · Rx · pricing]
    AUD[auditLog<br/>RA 10173]
  end

  subgraph Data["Supabase"]
    DB[(PostgreSQL + PostGIS<br/>RLS)]
    ST[(Storage<br/>reseta · stock photos)]
    RT[(Realtime<br/>chat · pings)]
    PUSH[Web Push / SMS]
  end

  C & P & D --> SW --> LOG --> AUTH --> VAL --> BIZ --> AUD --> DB
  BIZ --> ST
  BIZ --> RT
  BIZ --> PUSH
```

## 2. Non-negotiable invariants

1. **One write path.** Every mutation → `apps/api`. Components never touch the DB. Validation, auth, and audit share one choke point.
2. **One contract.** `packages/shared` zod schemas are the client ⇄ API boundary. Change schema first; TS surfaces all callers.
3. **Identity from JWT.** `requireAuth` sets `c.get('auth')`. Never read user id from the request body.
4. **Audit everything.** `middleware/audit.ts` is applied app-wide; each handler tags `auditRecordId`.
5. **Role separation.** customer / pharmacist / driver are distinct interfaces and distinct `requireRole` gates.
6. **The server decides the role.** Role and botica come from `public.users`, returned by `GET /api/me`. The web never takes them from a form, browser storage, or JWT claims ([ADR-0005](./adr/0005-supabase-auth-server-decides-role.md)). Self-signup is always a customer; pharmacist and driver are requests that staff approve ([ADR-0006](./adr/0006-role-requests-approved-by-staff.md)).
7. **Ownership is enforced in the API.** The service-role client bypasses RLS, so every route that touches another user's rows checks ownership itself (`apps/api/src/lib/access.ts`) ([ADR-0007](./adr/0007-api-ownership-and-order-rules.md)).
8. **Secrets stay out of logs and the browser.** Passwords go only to Supabase Auth. Tokens, PINs, and keys are redacted from logs ([ADR-0008](./adr/0008-request-logging-and-log-level.md)). The service-role key is server-only; the browser gets the anon key.

## 3. Request lifecycle (example: pharmacist publishes stock)

```
1. PharmacistPWA  → feature/pharmacist → POST /api/stock   (Bearer JWT)
2. api            → requestLog (request id, timing)
3.                → auditLog (records method+path)
4.                → requireAuth   → verifies JWT, loads role + verified botica, c.set('auth')
5.                → requireRole('pharmacist','admin') → requirePharmacy
6.                → readBody(PublishStockRequest)           ← shared schema
7.                → ownership check (isPharmacyStaff)       ← service role bypasses RLS
8.                → Supabase upsert → returns row
9.                → c.set('auditRecordId', row.id)          ← who/what/when
10. web           → updates local store → UI shows "Confirmed just now"
```

## 4. Web layout (`apps/web/src`)

```
App.tsx                    shell: login → role workspace (role from /api/me in live mode)
auth/                      AuthProvider: Supabase session, profile, sign in/up/out
lib/                       supabase.ts (browser client), api.ts (API client with session token)
index.css                  M3 design tokens (Tailwind v4)
features/
  customer/                search, stock list, pre-order, reminders, chats
  pharmacist/              Picture-to-Stock, pings, reseta & chat tabs
  driver/                  delivery queue, active run, driver chat
  shared/                  DemoLogin (login + register), OfflineIndicator, PWAInstallButton
hooks/                     useOnlineStatus, usePWAInstall
store/                     demo state — domain-split & API-swappable
                             types · seedData · medisinaStore · domain/*
```

**Current-state note:** the app has two modes ([ADR-0009](./adr/0009-demo-and-live-modes.md)). With the Supabase env vars set it signs users in for real; the data underneath is still the demo store. The store is already **domain-split** — `store/types.ts`, `store/seedData.ts`, `store/medisinaStore.tsx` (thin provider) and pure transitions in `store/domain/{stock,orders,reminders,chat}.ts`. It still persists to localStorage. The migration path is: keep the `useMedisina()` surface identical, swap each `domain/*` body's localStorage write for an API call — components don't change. Tracked in `Project Tracker.md` (B8).

## 5. Data model

9 tables — full DDL + RLS in `supabase/migrations/0001_init.sql`, extended by `0002_auth_link.sql` (auth trigger), `0003_api_routes.sql` (columns the routes need, including `users.pharmacy_id`) and `0004_requested_role.sql` (role requests). The Zod package mirrors 8 core records plus route payloads in `packages/shared/src/schemas.ts`:

`users`, `pharmacies`, `medicines`, `store_inventory`, `stock_pings`, `orders_reservations`, `chat_messages`, `medication_schedules`, `audit_logs`

- **Freshness:** `store_inventory.confirmed_at` powers "Confirmed X min ago".
- **Nearest botica:** `pharmacies.location` (PostGIS geography) + GiST index.
- **RLS:** public catalog reads; customers see only their own orders/reminders/messages/pings; audit append-only. There is no insert/update policy on `users`, so a client cannot change its own role. RLS is defence in depth only: the API's service role bypasses it.

## 6. Compliance mapping

| Requirement | Where enforced |
| :-- | :-- |
| FDA Adv. 2019-154 (licensed botica extension, no S-2) | API `requireRole` + order flow; Rx verify before dispatch |
| Rx verification | `POST /orders/:id/verify` (pharmacist only) → `status: verified` |
| RA 10173 audit trail | `audit_logs` table + `middleware/audit.ts` on all writes |
| RA 10173 access control | JWT role + per-row ownership checks in the API; Postgres RLS as defence in depth |
| Pharmacist / rider authority | Role is assigned by staff approval, not self-service ([ADR-0006](./adr/0006-role-requests-approved-by-staff.md)); LTO/PRC checking happens outside the app |
| Delivery handoff | Pickup PIN checked server-side with a lockout; riders never receive the PIN ([ADR-0007](./adr/0007-api-ownership-and-order-rules.md)) |
| RA 10173 logging hygiene | Passwords never reach the API; secrets redacted from logs; `debug` logs are local-only ([ADR-0008](./adr/0008-request-logging-and-log-level.md)) |

## 7. Offline & notifications strategy

- **Precache** app shell + fonts (Workbox, already configured).
- **Reminders** must fire offline → local schedule + service-worker notification; sync on reconnect.
- **Degradation ladder:** Web Push → SMS fallback → in-app badge. Never block a reminder on connectivity.
- **Stock reads offline** are clearly labeled stale (freshness rule).

## 8. Environments

| Env | Supabase | Notes |
| :-- | :-- | :-- |
| Local dev (demo) | not required | API boots, `/health` → `supabase: not_configured`; web runs demo mode |
| Local dev (live) | real project | apply migrations 0001–0004, set `apps/api/.env` and `apps/web/.env`; Vite proxies `/api` to the API |
| Staging | real project | same, with deployed API (`VITE_API_URL`) and web origins in the Supabase Redirect URLs |
| Production | real project, Singapore region | + Web Push VAPID keys, SMS gateway creds; `LOG_LEVEL` no higher than `verbose` |

Environment variables, setup steps, and troubleshooting are in [`workflows/run-the-app.md`](./workflows/run-the-app.md).
