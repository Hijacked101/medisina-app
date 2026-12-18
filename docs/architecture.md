# Medisina — System Architecture

Target design for the whole application, optimized so any agent can understand the system from this one file.

> This document describes the intended boundaries and request flow. For what is actually wired today, use [`docs/system-map/AGENTS.md`](./system-map/AGENTS.md) and [`Project Tracker.md`](../Project%20Tracker.md), then inspect the source. In particular, the web store is still local/demo state and there is no live Supabase project.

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
    AUTH[requireAuth<br/>JWT → role]
    VAL[validate<br/>zod @ packages/shared]
    BIZ[business rules<br/>FDA · Rx · pricing]
    AUD[auditLog<br/>RA 10173]
  end

  subgraph Data["Supabase"]
    DB[(PostgreSQL + PostGIS<br/>RLS)]
    ST[(Storage<br/>reseta · stock photos)]
    RT[(Realtime<br/>chat · pings)]
    PUSH[Web Push / SMS]
  end

  C & P & D --> SW --> AUTH --> VAL --> BIZ --> AUD --> DB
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

## 3. Request lifecycle (example: pharmacist publishes stock)

```
1. PharmacistPWA  → feature/pharmacist → POST /api/stock   (Bearer JWT)
2. api            → auditLog (records method+path)
3.                → requireAuth   → verifies JWT, loads role, c.set('auth')
4.                → requireRole('pharmacist','admin')
5.                → PublishStockRequest.safeParse(body)     ← shared schema
6.                → Supabase insert → returns row
7.                → c.set('auditRecordId', row.id)          ← who/what/when
8. web            → updates local store → UI shows "Confirmed just now"
```

## 4. Web layout (`apps/web/src`)

```
App.tsx                    shell: 3-up desktop grid, mobile role switcher
index.css                  M3 design tokens (Tailwind v4)
features/
  customer/                search, stock list, pre-order, reminders, chats
  pharmacist/              Picture-to-Stock, pings, reseta & chat tabs
  driver/                  delivery queue, active run, driver chat
  shared/                  OfflineIndicator, PWAInstallButton
hooks/                     useOnlineStatus, usePWAInstall
store/                     demo state — domain-split & API-swappable
                             types · seedData · medisinaStore · domain/*
```

**Current-state note:** the store is already **domain-split** — `store/types.ts`, `store/seedData.ts`, `store/medisinaStore.tsx` (thin provider) and pure transitions in `store/domain/{stock,orders,reminders,chat}.ts`. It still persists to localStorage. The migration path is: keep the `useMedisina()` surface identical, swap each `domain/*` body's localStorage write for an API call — components don't change. Tracked in `Project Tracker.md` (B8).

## 5. Data model

9 tables — full DDL + RLS in `supabase/migrations/0001_init.sql`; the Zod package mirrors 8 core records plus route payloads in `packages/shared/src/schemas.ts`:

`users`, `pharmacies`, `medicines`, `store_inventory`, `stock_pings`, `orders_reservations`, `chat_messages`, `medication_schedules`, `audit_logs`

- **Freshness:** `store_inventory.confirmed_at` powers "Confirmed X min ago".
- **Nearest botica:** `pharmacies.location` (PostGIS geography) + GiST index.
- **RLS:** public catalog reads; customers see only their own orders/reminders/messages; audit append-only.

## 6. Compliance mapping

| Requirement | Where enforced |
| :-- | :-- |
| FDA Adv. 2019-154 (licensed botica extension, no S-2) | API `requireRole` + order flow; Rx verify before dispatch |
| Rx verification | `POST /orders/:id/verify` (pharmacist only) → `status: verified` |
| RA 10173 audit trail | `audit_logs` table + `middleware/audit.ts` on all writes |
| RA 10173 access control | Postgres RLS + JWT role in `requireAuth` |

## 7. Offline & notifications strategy

- **Precache** app shell + fonts (Workbox, already configured).
- **Reminders** must fire offline → local schedule + service-worker notification; sync on reconnect.
- **Degradation ladder:** Web Push → SMS fallback → in-app badge. Never block a reminder on connectivity.
- **Stock reads offline** are clearly labeled stale (freshness rule).

## 8. Environments

| Env | Supabase | Notes |
| :-- | :-- | :-- |
| Local dev | not required | API boots, `/health` → `supabase: not_configured`; web runs demo state |
| Staging | real project | apply migrations, set `apps/api/.env` |
| Production | real project, Singapore region | + Web Push VAPID keys, SMS gateway creds |
