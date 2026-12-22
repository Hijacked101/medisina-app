---
type: process
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
implementation: API routes cover create, list, verify, rider accept, and delivery steps; the PWA does not call them, and nothing has been run against a live database.
consumes:
  - ../objects/shared-contract.md
  - ../objects/api.md
  - ../objects/supabase-data.md
produces:
  - ../objects/supabase-data.md
---

# API Order Lifecycle: Create, Verify, Dispatch, Deliver

The API runs an order from a customer pre-order through pharmacist verification and rider delivery. The PWA does not use these routes yet, and the SQL has not been verified against a live database.

## Input → Movement → Output

Input: an authenticated request for the caller's role. Movement: each route changes the order only from the expected state and only for the people allowed to act on it. Output: an order row, plus a chat notice on rejection, and an audit attempt when Supabase is configured.

## Why this shape

Prescription items must be reviewed by a pharmacist before dispatch, and the delivery handoff needs a PIN. Those safety gates belong in the API and database-backed state, not only in UI state ([ADR-0007](../../adr/0007-api-ownership-and-order-rules.md)).

## Steps

1. `POST /api/orders` (customer) parses `CreateOrderRequest`, loads the inventory row, rejects a mismatched `pharmacy_id` or a quantity above `stock_count` (`409 INSUFFICIENT_STOCK`), and computes the total server-side with the 20% Senior/PWD estimate (`apps/api/src/routes/orders.ts:75-100`). It generates `order_number` and a 4-digit pickup PIN and inserts with status `pending_verification` (`:102-120`). Stock is checked, not reserved.
2. `GET /api/orders` is scoped by role: customers see their own, pharmacists their botica's, riders the open queue (`verified`, unassigned) plus their own runs. Rider responses have `pickup_pin` and lock fields removed (`apps/api/src/routes/orders.ts:20-22`, `:40-71`).
3. `POST /api/orders/:id/verify` (pharmacist/admin) checks the order belongs to the caller's botica, then sets `verified`, or `cancelled` with `reject_reason` (a reason is required to reject). The update only applies while the order is `pending_verification` (`409 BAD_STATE` otherwise). A rejection also posts a notice to the customer's pharmacist chat (`apps/api/src/routes/orders.ts:128-170`).
4. `POST /api/orders/:id/accept` (driver) claims a `verified`, unassigned order in one conditional update, setting `driver_id`, status `dispatched`, step 2. A second rider gets `409 NOT_AVAILABLE` (`apps/api/src/routes/orders.ts:176-198`).
5. `POST /api/orders/:id/step` (driver) lets only the assigned rider advance one step at a time. Step 3 requires the pickup PIN; five wrong PINs lock the order for 30 seconds (`PIN_STEP`, `MAX_PIN_ATTEMPTS`, `PIN_LOCK_MS` at `apps/api/src/routes/orders.ts:15-17`; `:202-263`). Step 4 sets `delivered`.
6. The global audit middleware attempts to record each mutating request (`apps/api/src/index.ts:26`, `apps/api/src/middleware/audit.ts:12`).

## If you change this

- **Hits:** Rx policy, order request/record schemas, SQL columns from `0003`, audit behavior, which step needs the PIN, and customer/pharmacist/driver PWA flows when integrated.
- **Does not hit:** the web demo's local PIN check, which is separate client-side logic and not a security control.

## Surfaces

| Surface | Role |
|---|---|
| Customer API | Creates and lists own orders |
| Pharmacist API | Verification gate for their botica |
| Driver API | Accepts and advances deliveries; never sees the PIN |
| Web PWA | Still uses local demo state |

## See

- Objects: [`shared-contract.md`](../objects/shared-contract.md), [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md)
- Product safety rules: [`Medisina concept note.md`](../../../Medisina%20concept%20note.md)
- Source: [`apps/api/src/routes/orders.ts`](../../../apps/api/src/routes/orders.ts)
