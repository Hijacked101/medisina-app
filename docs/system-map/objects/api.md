---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
entity: apps/api/src
implementation: Hono API with auth, per-row ownership checks, validated routes for stock, orders, pings, messages, reminders, pharmacies and /me, request logging, and best-effort audit. Exercised only against a fake Supabase; the PWA calls only /api/me.
---

# API

`apps/api` is the server boundary for auth, role and ownership checks, Zod validation, business rules, and database writes.

## Why this shape

One API boundary lets each mutation share validation, identity, ownership checks, and audit behavior. It uses the service-role client, which bypasses RLS, so access control is enforced in code ([ADR-0007](../../adr/0007-api-ownership-and-order-rules.md)). The web app calls it only for `/api/me` so far; every other flow in the UI still uses local demo state.

## Shape

- `src/index.ts` mounts, in order: request logging, CORS, audit, then the routers `health`, `me`, `stock`, `orders`, `pings`, `messages`, `reminders`, `pharmacies` (`apps/api/src/index.ts:24-35`). Unhandled errors are logged and returned as `500 INTERNAL` (`:37-40`).
- `middleware/auth.ts` validates the Supabase bearer token and loads the role and botica from `users`. `pharmacyId` is set only when the botica is verified (`apps/api/src/middleware/auth.ts:25`); `requirePharmacy` gates pharmacist routes (`:77`).
- `middleware/requestLog.ts` assigns a request id and logs one summary line per request (`apps/api/src/middleware/requestLog.ts:20`); `lib/logger.ts` owns the levels and redaction ([ADR-0008](../../adr/0008-request-logging-and-log-level.md)).
- `middleware/audit.ts` attempts an audit row after mutating requests. A failed write is logged and the request continues (`apps/api/src/middleware/audit.ts:12`).
- `lib/supabase.ts` creates the service-role client only when both environment values exist, and wraps `fetch` so every database call is logged (`apps/api/src/lib/supabase.ts:17`, `:68`).
- `lib/access.ts` holds the ownership rules: `isPharmacyStaff` (`:11`) and `canUseThread` (`:18`). `lib/http.ts` holds `fail`, `dbError`, and `readBody` (`apps/api/src/lib/http.ts:5-12`).
- Routes (all require auth; role gates in brackets):
  - `GET /me` (`routes/me.ts:14`)
  - `GET /stock`, `POST /stock` [pharmacist/admin], `PATCH /stock/:id` [pharmacist/admin] (`routes/stock.ts:17`, `:34`, `:94`)
  - `GET /orders`, `POST /orders` [customer], `POST /orders/:id/verify` [pharmacist/admin], `POST /orders/:id/accept` [driver], `POST /orders/:id/step` [driver] (`routes/orders.ts:40`, `:75`, `:128`, `:176`, `:202`)
  - `POST /pings` [customer], `GET /pings`, `POST /pings/:id/respond` [pharmacist/admin] (`routes/pings.ts:17`, `:50`, `:78`)
  - `GET /messages`, `POST /messages` (`routes/messages.ts:17`, `:47`)
  - `GET /reminders`, `POST /reminders` [customer/pharmacist], `POST /reminders/:id/toggle` [customer] (`routes/reminders.ts:15`, `:32`, `:79`)
  - `GET /pharmacies/me`, `PATCH /pharmacies/me` [pharmacist] (`routes/pharmacies.ts:15`, `:24`)
- Request/SQL parity: stock publish resolves `med_name` to a `medicines` UUID and upserts on `(pharmacy_id, medicine_id)` (`routes/stock.ts:47-86`); order creation prices server-side and stores `inventory_id`, `quantity`, `senior_discount` (`routes/orders.ts:75-120`). The SQL for these columns is in migrations `0003` and `0004`. None of it is verified against a live database.

## Connected to

- **owns:** HTTP routes, auth/role/ownership enforcement, request-to-database orchestration, order lifecycle rules, request logging, audit attempts.
- **owned-by:** payload schemas in `packages/shared`; table constraints in `supabase/migrations`.
- **joins:** `web-pwa.md` (sign-in and `/api/me` today; other flows after integration); `supabase-data.md` for persistence.
- **looks-like-but-is-not:** a registered route is not proof of a working end-to-end flow or a provisioned backend. The `/api/v1/pharmacist/*` paths in `docs/pharmacist-api-spec.md` are a target contract, not these routes.

## If you change this

- **Hits:** shared request schemas, SQL constraints/RLS, ownership helpers, privacy audit and logging behavior, `.env.example`, and the tracker.
- **Does not hit:** PWA behavior unless the client calls the changed endpoint (today only `/api/me`).

## Surfaces

| Surface | Role |
|---|---|
| Web PWA | Calls `/api/me` after sign-in; other flows not connected |
| Supabase | Server-side service-role client; needs project URL and key |
| Customer / pharmacist / driver | Authenticated API roles with per-route gates |
| Operator | Reads logs; `LOG_LEVEL` controls detail |

## See

- Source: [`apps/api/src/index.ts`](../../../apps/api/src/index.ts), [`apps/api/src/middleware/`](../../../apps/api/src/middleware/), [`apps/api/src/routes/`](../../../apps/api/src/routes/), [`apps/api/src/lib/`](../../../apps/api/src/lib/)
- Contracts and storage: [`shared-contract.md`](./shared-contract.md), [`supabase-data.md`](./supabase-data.md)
- Decisions: ADR-0005, 0007, 0008 in [`docs/adr/`](../../adr/)
