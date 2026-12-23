# Medisina driver REST API specification

This reference describes the driver-facing endpoints implemented in `apps/api`. It documents the current `/api` routes, not a proposed `/api/v1` contract. The server source and shared Zod schemas remain authoritative.

## Implementation status

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/orders` | List verified, unassigned orders and the authenticated driver's own orders |
| `POST` | `/api/orders/{order_id}/accept` | Claim an available order |
| `POST` | `/api/orders/{order_id}/step` | Advance an assigned delivery to step 3 or 4 |
| `GET` | `/api/messages` | Read an order's driver chat |
| `POST` | `/api/messages` | Send a message to an order's driver chat |

There is no separate driver queue, profile, decline, withdrawal, or location endpoint. The web driver interface still uses local demo state and does not call these routes.

## Conventions

- **Base path:** `/api`. For local development, the API listens on `http://localhost:8787`; the web dev server proxies `/api`.
- **Authentication:** Send a Supabase access token in `Authorization: Bearer <access_token>`.
- **Content type:** Send JSON for request bodies.
- **Role:** Accept and delivery-step actions require the authenticated user to have the `driver` role. The order list is role-scoped. Order and chat access use the authenticated user ID from the token, not an ID in the request body.
- **Responses:** Success bodies are plain JSON objects. Errors use `{ "error": "message", "code": "CODE" }`. Responses include an `x-request-id` header.
- **Identifiers:** `order_id` and message IDs are UUIDs.

The API does not wrap success responses in a `data` or `meta` object.

## Driver role approval

Registration does not grant the `driver` role. The sign-up flow stores a driver request in `requested_role` while `users.role` remains `customer`. Staff must approve the request by updating `users.role` before driver-only order actions are available. Until then, those actions return `403 FORBIDDEN`. If the API cannot find a public user profile, its auth middleware logs a warning and treats the account as a customer.

## Order lifecycle

| Delivery step | Status | Meaning |
| ---: | --- | --- |
| `1` | `pending_verification` or `verified` | Waiting for pharmacist review or driver assignment |
| `2` | `dispatched` | A driver accepted the order |
| `3` | `dispatched` | Driver confirmed pickup with the customer's PIN |
| `4` | `delivered` | Driver completed the delivery |

The API allows one step per request. A driver must accept an order before advancing it.

## List available and assigned orders

```http
GET /api/orders
Authorization: Bearer <access_token>
```

Optionally filter by a valid order status:

```http
GET /api/orders?status=verified
```

Valid statuses are `draft`, `pending_verification`, `verified`, `dispatched`, `delivered`, and `cancelled`. The driver result includes verified orders without an assigned driver and orders assigned to the authenticated driver. Results are ordered newest first. A valid `status` filter applies to both groups. An unrecognized status is currently ignored rather than rejected.

The response is `{ "orders": [...] }`. Each item is a database order row with `pharmacies` and `users` relation data. The driver response omits `pickup_pin`, `pin_attempts`, and `pin_locked_until`.

```json
{
  "orders": [
    {
      "id": "00000000-0000-4000-8000-000000000001",
      "order_number": "#MDS-00001",
      "user_id": "00000000-0000-4000-8000-000000000002",
      "pharmacy_id": "00000000-0000-4000-8000-000000000003",
      "driver_id": null,
      "status": "verified",
      "delivery_step": 1,
      "pharmacies": {
        "name": "Test Botica",
        "address": "Sayre Highway"
      },
      "users": {
        "name": "Test Customer"
      }
    }
  ]
}
```

The list currently returns database rows with only the three PIN-related fields above removed. It is not a versioned driver response type. Review any sensitive order columns before relying on this response in a production client.

## Accept an order

```http
POST /api/orders/{order_id}/accept
Authorization: Bearer <access_token>
```

The request has no required body. The server assigns the authenticated driver and changes the order to `dispatched`, step `2`. A conditional database update ensures that only one driver can claim an available order.

On success, the response is `{ "order": <order row> }`. The response omits `pickup_pin`, `pin_attempts`, and `pin_locked_until`.

If another driver has claimed the order or it is no longer `verified`, the API returns `409` with code `NOT_AVAILABLE`.

## Advance a delivery

```http
POST /api/orders/{order_id}/step
Authorization: Bearer <access_token>
Content-Type: application/json
```

Request body:

```json
{
  "step": 3,
  "pin": "1234"
}
```

`step` must be `3` or `4`. The driver can advance only their assigned order and only to the next step.

- Send `step: 3` and the four-digit `pin` to confirm pickup. The PIN is required by the route for this step, though the shared request schema marks the field optional.
- Send `step: 4` to complete delivery. A PIN is not required for this step.

On success, the response is `{ "order": <order row> }`. It omits `pickup_pin`, `pin_attempts`, and `pin_locked_until`.

The route sets a 30-second lock when it observes the fifth incorrect attempt, then resets the counter. A wrong PIN returns `403 BAD_PIN`; an active lock returns `429 PIN_LOCKED`. The server does not log the PIN value. The attempt count update is not atomic, so concurrent incorrect requests can race. Do not rely on this lockout as a concurrency-safe security control.

## Read driver chat

```http
GET /api/messages?order_id={order_id}&channel=driver_to_customer
Authorization: Bearer <access_token>
```

Both query parameters are required. The order must exist, and the authenticated driver must be assigned to it. Admins can also access the thread. Messages are returned oldest first, with a maximum of 200:

```json
{
  "messages": [
    {
      "id": "00000000-0000-4000-8000-000000000004",
      "order_id": "00000000-0000-4000-8000-000000000001",
      "sender_id": "00000000-0000-4000-8000-000000000005",
      "channel": "driver_to_customer",
      "message": "I have picked up your order.",
      "sent_at": "2026-12-23T05:00:00Z"
    }
  ]
}
```

The shared channel enum also includes `pharmacist_to_customer`, but drivers cannot read or write that channel. Admins can access either channel.

## Send a driver chat message

```http
POST /api/messages
Authorization: Bearer <access_token>
Content-Type: application/json
```

Request body:

```json
{
  "order_id": "00000000-0000-4000-8000-000000000001",
  "channel": "driver_to_customer",
  "message": "I have picked up your order."
}
```

The message must contain 1 to 1000 characters after trimming. The order must exist, and the authenticated driver must be assigned to it. Admins can also write to the thread. The server sets `sender_id` from the authenticated session.

Success returns `201 Created` with `{ "message": <message row> }`.

## Errors

| Status | Codes | Meaning |
| ---: | --- | --- |
| `400` | `VALIDATION` | Invalid JSON, query parameters, or request fields |
| `401` | `UNAUTHENTICATED` | Missing or invalid bearer token |
| `403` | `FORBIDDEN`, `BAD_PIN` | Role or order access denied, or pickup PIN is incorrect |
| `404` | `NOT_FOUND` | Order does not exist, or a driver is not assigned to it when advancing a delivery |
| `409` | `NOT_AVAILABLE`, `BAD_STATE`, `BAD_TRANSITION` | Order is unavailable or cannot advance from its current state |
| `429` | `PIN_LOCKED` | Too many incorrect pickup PIN attempts |
| `500` | `DB_ERROR`, `INTERNAL` | Database or unexpected server error |
| `503` | `AUTH_UNAVAILABLE` | Supabase authentication is not configured |

Not every endpoint returns every error. Each response body follows the common `{ "error": "message", "code": "CODE" }` shape.

## Source of truth

- [`apps/api/src/routes/orders.ts`](../apps/api/src/routes/orders.ts)
- [`apps/api/src/routes/messages.ts`](../apps/api/src/routes/messages.ts)
- [`apps/api/src/lib/access.ts`](../apps/api/src/lib/access.ts)
- [`apps/api/src/middleware/auth.ts`](../apps/api/src/middleware/auth.ts)
- [`packages/shared/src/schemas.ts`](../packages/shared/src/schemas.ts)
- [`supabase/migrations/0001_init.sql`](../supabase/migrations/0001_init.sql)
- [`supabase/migrations/0002_auth_link.sql`](../supabase/migrations/0002_auth_link.sql)
- [`supabase/migrations/0003_api_routes.sql`](../supabase/migrations/0003_api_routes.sql)
- [`supabase/migrations/0004_requested_role.sql`](../supabase/migrations/0004_requested_role.sql)
