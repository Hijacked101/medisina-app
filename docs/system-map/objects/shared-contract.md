---
type: object
cluster: contracts
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
entity: packages/shared/src/schemas.ts
implementation: Zod request and domain schemas consumed by the API; the web does not import them yet (it duplicates the /api/me Profile type).
---

# Shared Contract

`packages/shared/src/schemas.ts` is the typed Zod boundary for user roles, domain records, and API request/response shapes.

## Why this shape

A shared schema gives TypeScript one source for validating incoming JSON and describing cross-app data. SQL is maintained separately, so schema-to-database parity still requires an explicit check.

## Shape

- Roles, order states, delivery steps, channels, stock, ping, and reminder enums start at `packages/shared/src/schemas.ts:14`.
- Core domain records start at `:44` (`Pharmacy` `:53`, `Order` `:89`, `MedicationSchedule` `:118`). `Pharmacy` carries `sms_fallback_active`; `Order` carries `inventory_id`, `quantity`, `senior_discount`, `reject_reason`; `MedicationSchedule` carries `status`, `snoozed_until`, `verified_by`.
- Request schemas: stock publish (`:151`), order create (`:163`), verify with a required reason when rejecting (`:173`), chat (`:185`), reminder action with snooze minutes (`:193`).
- Added for the remaining routes: `ListMessagesQuery` (`:200`), `UpdateStockRequest` (`:207`), `RespondPingRequest` (`:217`), `AdvanceDeliveryRequest` with PIN required at step 3 (`:223`), `CreateReminderRequest` (`:230`), `UpdatePharmacyRequest` (`:241`).
- API routes import these schemas; the SQL migrations are not generated from them. `GET /api/me` has no schema here: the web mirrors it as `Profile` in `apps/web/src/auth/AuthProvider.tsx:8`.

## Connected to

- **owns:** shared TypeScript/Zod payload and record shapes.
- **owned-by:** domain and product rules in the concept note and ADRs.
- **joins:** `api.md` for validation; `supabase-data.md` for manually mirrored persistence.
- **looks-like-but-is-not:** a Zod schema alone does not make a web flow call the API or guarantee SQL parity.

## If you change this

- **Hits:** API validation, web types/callers, and corresponding SQL fields when persistence changes.
- **Does not hit:** SQL migrations automatically; update and inspect them separately.

## Surfaces

| Surface | Role |
|---|---|
| `apps/api` | Parses request payloads |
| `apps/web` | Does not import it yet; duplicates the `/api/me` type |
| Supabase SQL | Manually mirrors persisted entities and constraints |

## See

- Source: [`packages/shared/src/schemas.ts`](../../../packages/shared/src/schemas.ts), [`packages/shared/src/index.ts`](../../../packages/shared/src/index.ts)
- Database counterpart: [`supabase-data.md`](./supabase-data.md)
