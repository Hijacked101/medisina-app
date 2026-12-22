---
type: process
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
implementation: API routes exist for stock read, publish, adjust, and ping/respond; no end-to-end PWA wiring or live database verification.
consumes:
  - ../objects/shared-contract.md
  - ../objects/api.md
  - ../objects/supabase-data.md
produces:
  - ../objects/supabase-data.md
---

# Stock Read, Publish, Adjust, and Ping

The API exposes authenticated stock reads, pharmacist stock publication and adjustment, and the ping request/response loop between a patient and a botica.

## Input → Movement → Output

Input: an authenticated request and a shared Zod payload. Movement: the route validates, checks that the caller owns the botica (pharmacist routes), and queries or writes through the server Supabase client. Output: inventory or ping rows when a live database and valid identifiers are available.

## Why this shape

Inventory writes pass through role-gated server routes so validation, ownership, and audit stay in one boundary. The current UI store does not call these routes.

## Steps

1. `GET /api/stock` queries inventory with pharmacy and medicine relations. The medicine relation is `!inner` so the `?medicine=` filter removes non-matching rows (`apps/api/src/routes/stock.ts:17-31`). It reads `pharmacies.lat`/`lng`, which exist only after migration `0003`.
2. `POST /api/stock` requires a pharmacist or admin with a verified botica, parses `PublishStockRequest`, and rejects a `pharmacy_id` that is not the caller's botica (`apps/api/src/routes/stock.ts:34-43`).
3. The route resolves `med_name` to a `medicines` UUID (case-insensitive lookup, insert if absent), then upserts on `(pharmacy_id, medicine_id)` so republishing updates the row (`apps/api/src/routes/stock.ts:47-86`).
4. `PATCH /api/stock/:id` changes count, price, or dosage after an ownership check, and re-stamps `confirmed_at` (`apps/api/src/routes/stock.ts:94-121`).
5. `POST /api/pings` lets a customer ping an inventory row. It stores the requester in `stock_pings.user_id` and returns `409 PING_PENDING` if that customer already has an open ping for the item (`apps/api/src/routes/pings.ts:17`).
6. `GET /api/pings` returns the customer's own pings or the pharmacist's botica pings (`apps/api/src/routes/pings.ts:50`).
7. `POST /api/pings/:id/respond` lets the botica's staff confirm or pass. It uses a conditional update, so a second answer gets `409 ALREADY_ANSWERED`; confirming also refreshes the inventory's `confirmed_at` (`apps/api/src/routes/pings.ts:78`). `POST /api/stock/ping` no longer exists.

## If you change this

- **Hits:** inventory schema, medicine identifier resolution, ownership rules, audit logging, and web API integration when added.
- **Does not hit:** the local demo store unless the PWA is explicitly migrated to these routes.

## Surfaces

| Surface | Role |
|---|---|
| Pharmacist API caller | Publishes and adjusts stock, answers pings; no current web caller |
| Customer API caller | Searches stock and pings; no current web caller |
| Supabase | Persists inventory and pings only when configured |

## See

- Objects: [`shared-contract.md`](../objects/shared-contract.md), [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md)
- Source: [`apps/api/src/routes/stock.ts`](../../../apps/api/src/routes/stock.ts), [`apps/api/src/routes/pings.ts`](../../../apps/api/src/routes/pings.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md), rows C1-C4 and P1-P5
