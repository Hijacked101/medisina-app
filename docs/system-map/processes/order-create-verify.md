---
type: process
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: 7c26fb1
implementation: API routes exist but are not called by the PWA; inserts satisfy SQL required columns but are not live-database verified.
consumes:
  - ../objects/shared-contract.md
  - ../objects/api.md
  - ../objects/supabase-data.md
produces:
  - ../objects/supabase-data.md
---

# API Order Creation and Pharmacist Verification

The API has customer order-create and pharmacist/admin verify routes. The PWA does not yet use them, and the inserts have been reconciled with SQL required columns but not verified against a live database.

## Input → Movement → Output

Input: an authenticated customer request matching `CreateOrderRequest`. Movement: the API inserts a pending-verification order; a pharmacist/admin route later changes its status to verified or cancelled. Output: an order row and an audit attempt when Supabase is configured and the insert satisfies database constraints.

## Why this shape

Prescription items must be reviewed by a pharmacist before dispatch. That safety gate belongs in the API and database-backed state, not only in UI state.

## Steps

1. All order routes pass through `requireAuth`; create parses `CreateOrderRequest` (`apps/api/src/routes/orders.ts:11-22`).
2. Create parses `pharmacy_id` from the shared payload, generates an `order_number` server-side, and inserts it with `user_id`, optional `rx_image_url`, status, delivery step, and pickup PIN (`apps/api/src/routes/orders.ts:23-37`).
3. The insert now satisfies the SQL required columns `order_number` and `pharmacy_id` (`supabase/migrations/0001_init.sql:71-84`); still verify against a live database before calling order creation proven.
4. `POST /api/orders/:id/verify` is pharmacist/admin gated and sets verified or cancelled (`apps/api/src/routes/orders.ts:42-63`).
5. The global audit middleware attempts to record the mutating request (`apps/api/src/index.ts:17-18`, `apps/api/src/middleware/audit.ts:11-38`).

## If you change this

- **Hits:** Rx policy, order request/record schemas, SQL required fields, audit behavior, and customer/pharmacist PWA flows when integrated.
- **Does not hit:** driver dispatch or delivery state; no API dispatch route is mounted today. The driver PIN check lives in the local web demo and is not a server authorization control.

## Surfaces

| Surface | Role |
|---|---|
| Customer API | Intended order creation |
| Pharmacist API | Verification gate |
| Driver API | Not present in this route flow |
| Web PWA | Still uses local demo state |

## See

- Objects: [`shared-contract.md`](../objects/shared-contract.md), [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md)
- Product safety rules: [`Medisina concept note.md`](../../../Medisina%20concept%20note.md)
- Source: [`apps/api/src/routes/orders.ts`](../../../apps/api/src/routes/orders.ts)
