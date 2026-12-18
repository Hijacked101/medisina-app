---
type: process
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: unversioned-workspace
implementation: API route exists; no end-to-end PWA wiring or live database verification.
consumes:
  - ../objects/shared-contract.md
  - ../objects/api.md
  - ../objects/supabase-data.md
produces:
  - ../objects/supabase-data.md
---

# Stock Read, Publish, and Ping

The API exposes authenticated stock reads, pharmacist/admin stock publication, and stock-ping creation.

## Input → Movement → Output

Input: an authenticated request and a shared Zod payload. Movement: the stock route validates and queries/inserts through the server Supabase client. Output: returned inventory or ping rows when a live database and valid identifiers are available.

## Why this shape

Inventory writes pass through a role-gated server route so validation and audit remain in one boundary. The current UI store does not call this route.

## Steps

1. `GET /api/stock` queries inventory with pharmacy and medicine relations (`apps/api/src/routes/stock.ts:16-30`).
2. `POST /api/stock` requires pharmacist/admin role and parses `PublishStockRequest` (`apps/api/src/routes/stock.ts:33-39`).
3. Before inserting inventory, the route resolves `med_name` to a real `medicines` UUID: case-insensitive lookup by generic name, insert a catalog row if absent, then store that ID (`apps/api/src/routes/stock.ts:40-66`).
4. `POST /api/stock/ping` parses `PingRequest` and inserts a pending ping (`apps/api/src/routes/stock.ts:61-78`).

## If you change this

- **Hits:** inventory schema, medicine identifier resolution, auth roles, audit logging, and web API integration if added.
- **Does not hit:** the local demo store unless the PWA is explicitly migrated to this API.

## Surfaces

| Surface | Role |
|---|---|
| Pharmacist API caller | Intended stock publisher; no current web caller |
| Customer API caller | Intended search/ping caller; no current web caller |
| Supabase | Persists inventory and pings only when configured |

## See

- Objects: [`shared-contract.md`](../objects/shared-contract.md), [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md)
- Source: [`apps/api/src/routes/stock.ts`](../../../apps/api/src/routes/stock.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md), rows C1-C4 and P1-P5
