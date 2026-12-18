---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: unversioned-workspace
entity: apps/api/src
implementation: Hono API scaffold with auth, validation, route handlers, and best-effort audit logging; no live Supabase project.
---

# API

`apps/api` is the server boundary for auth, role checks, Zod validation, business rules, and database writes.

## Why this shape

One API boundary lets each mutation share validation, identity, and audit behavior. The web app is not wired to it yet, so current UI flows still use local demo state.

## Shape

- `src/index.ts` mounts CORS, audit middleware, health, stock, and order routes (`apps/api/src/index.ts:15-22`).
- `middleware/auth.ts` validates the Supabase bearer token and derives user/role from the profile (`apps/api/src/middleware/auth.ts:20-51`).
- `middleware/audit.ts` attempts an audit row after mutating requests; it logs write failures and lets the request continue (`apps/api/src/middleware/audit.ts:11-38`).
- `lib/supabase.ts` creates a server-side service-role client only when environment values exist (`apps/api/src/lib/supabase.ts:1-20`).
- `routes/stock.ts` and `routes/orders.ts` parse shared Zod payloads and write to Supabase.
- Request/SQL parity: stock publish resolves `med_name` to a `medicines` UUID (lookup-or-create) before inserting (`apps/api/src/routes/stock.ts:40-66`); order creation generates `order_number` and supplies `pharmacy_id` from the shared payload (`apps/api/src/routes/orders.ts:23-37`, `packages/shared/src/schemas.ts` `CreateOrderRequest`). Both reconciled 2026-12-18; neither is live-database verified.

## Connected to

- **owns:** HTTP routes, auth/role enforcement, request-to-database orchestration, audit attempts.
- **owned-by:** payload schemas in `packages/shared` and table constraints in `supabase/migrations`.
- **joins:** `web-pwa.md` after client API integration; `supabase-data.md` for persistence and policies.
- **looks-like-but-is-not:** registered route code is not proof of a working end-to-end flow or provisioned backend.

## If you change this

- **Hits:** shared request schemas, SQL constraints/RLS, privacy audit behavior, and relevant tracker rows.
- **Does not hit:** PWA behavior unless the client is wired to or depends on the changed endpoint.

## Surfaces

| Surface | Role |
|---|---|
| Web PWA | Intended API client; currently not connected |
| Supabase | Server-side service-role client; requires project URL and key |
| Patient / pharmacist | Authenticated API roles on protected routes |

## See

- Source: [`apps/api/src/index.ts`](../../../apps/api/src/index.ts), [`apps/api/src/middleware/`](../../../apps/api/src/middleware/), [`apps/api/src/routes/`](../../../apps/api/src/routes/), [`apps/api/src/lib/supabase.ts`](../../../apps/api/src/lib/supabase.ts)
- Contracts and storage: [`shared-contract.md`](./shared-contract.md), [`supabase-data.md`](./supabase-data.md)
