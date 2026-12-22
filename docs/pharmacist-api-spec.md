# Medisina — 1.2 Pharmacist Interface REST API Specification (`v1`)

Language-agnostic REST contract aligned with the **Medisina Concept Note** (FDA Advisory No. 2019-154 & RA 10173) and the **1.2 Pharmacist Interface** (`Inventory`, `Orders`, `Prescriptions`, `Demand Guide`, and per-customer `Chat`).

---

## Implementation status (2026-12-21)

This document is the target contract. `apps/api` implements part of it, under different paths and without the envelope below. Source code wins where they differ (`apps/api/src/routes/`); see [`ADR-0007`](./adr/0007-api-ownership-and-order-rules.md) for why the routes are flat. None of these routes is called by the web yet, and none has been run against a live database.

| Spec endpoint | Implemented as | Notes |
| :--- | :--- | :--- |
| `GET /pharmacist/profile` | `GET /api/pharmacies/me` | Includes `sms_fallback_active`, `lat`, `lng` |
| `PATCH /pharmacist/sms-fallback` | `PATCH /api/pharmacies/me` | Body `{ "sms_fallback_active": boolean }` |
| `GET /pharmacist/inventory` | `GET /api/stock?medicine=` | Searches all boticas by generic name (the customer search); a list scoped to the caller's botica is not implemented |
| `POST /pharmacist/inventory` | `POST /api/stock` | Resolves `med_name` to a medicine, upserts on `(pharmacy_id, medicine_id)`; `attach_to_reminders` is ignored; no `stock_code` |
| `POST /pharmacist/inventory/photo` | not implemented | Needs Storage and OCR |
| `PATCH /pharmacist/inventory/{id}/quantity` | `PATCH /api/stock/:id` | Body takes `stock_count`, `unit_price`, `recommended_dosage` (no `delta`); re-stamps `confirmed_at` |
| `GET /pharmacist/demand-guide` | not implemented | |
| `GET /pharmacist/orders`, `GET /pharmacist/prescriptions` | `GET /api/orders?status=` | Role-scoped list; no `search` or `sort` |
| `GET /pharmacist/stock-requests` | `GET /api/pings?status=` | Role-scoped list; no `search` or `sort` |
| `POST .../stock-requests/{id}/confirm` and `/pass` | `POST /api/pings/:id/respond` | Body `{ "status": "confirmed" \| "passed" }`; no PostGIS re-routing on pass; no optional `stock_count` |
| `POST .../prescriptions/{id}/verify` and `/reject` | `POST /api/orders/:id/verify` | Body `{ "verified": boolean, "reason"?: string }` (reason required to reject); no `pharmacist_prc_id`; a rejection posts a chat notice |
| `GET .../prescriptions/{id}/image` | not implemented | Needs Storage signed URLs |
| `GET`/`POST .../customers/{id}/messages` | `GET`/`POST /api/messages` | Keyed by `order_id` and `channel`, not by customer |

Differences from sections 1 and 4:

- **Paths:** `/api/...` flat routes, not `/api/v1/pharmacist/...`.
- **Envelope:** success bodies are plain objects (`{ "order": ... }`, `{ "items": [...] }`); errors are `{ "error": "...", "code": "..." }`. There is no `data`/`meta`/`error` wrapper. The request id is the `x-request-id` response header.
- **IDs:** database defaults are UUIDv4, not UUIDv7.
- **Extra codes:** `409` conflicts use codes such as `BAD_STATE`, `ALREADY_ANSWERED`, `NOT_AVAILABLE`; wrong delivery PINs return `403 BAD_PIN` and a locked order `429 PIN_LOCKED`. `PDEA_S2_RESTRICTED` is not implemented.
- **Role guard:** pharmacist routes require `users.role = 'pharmacist'` with a linked botica that has `is_verified = true` (`403 NO_PHARMACY` otherwise), as in section 1.

---

## 1. Conventions & Envelope

- **Base URL:** `/api/v1`
- **Content-Type:** `application/json` (except image upload: `multipart/form-data`)
- **Authentication:** `Authorization: Bearer <jwt>`
- **Role Guard:** `users.role == "pharmacist"` AND `pharmacies.is_verified == true`
- **Naming:** `snake_case` JSON keys (maps 1:1 to PostgreSQL columns and parses cleanly in Python, Go, C#, Java, TS)
- **Timestamps:** ISO-8601 UTC string (`"2026-12-18T14:30:00Z"`)
- **IDs:** `UUIDv4` for identity/customer/user records; `UUIDv7` for operational/transactional records (`stock_items`, `orders`, `messages`, `audit_logs`)

### Standard Response Envelope
```json
{
  "data": {},
  "meta": {
    "timestamp": "2026-12-18T14:30:00Z",
    "request_id": "01947a2c-8b10-7c21-9a14-001122334455"
  },
  "error": null
}
```

### Standard Error Envelope
```json
{
  "data": null,
  "meta": {
    "timestamp": "2026-12-18T14:30:00Z",
    "request_id": "01947a2c-8b10-7c21-9a14-001122334455"
  },
  "error": {
    "code": "PDEA_S2_RESTRICTED",
    "message": "PDEA S-2 controlled drugs are excluded under FDA Advisory No. 2019-154.",
    "details": {}
  }
}
```

---

## 2. Core Data Objects & Attributes

### 2.1 `PharmacyProfile`
| Attribute | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string (uuid)` | Yes | Pharmacy identifier |
| `name` | `string` | Yes | Botica name (e.g., `"Botica San Jose"`) |
| `address` | `string` | Yes | Physical address along Sayre Hwy |
| `fda_lto_number` | `string` | Yes | FDA License to Operate (e.g., `"FDA LTO-RX-10248"`) |
| `pharmacist_prc_id` | `string` | Yes | Assigned RPh PRC license number |
| `is_verified` | `boolean` | Yes | FDA/LTO verification flag |
| `sms_fallback_active` | `boolean` | Yes | Whether low-signal SMS fallback is active |

### 2.2 `StockItem`
| Attribute | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string (uuid)` | Yes | Internal inventory record ID (`UUIDv7`) |
| `stock_code` | `string` | Yes | Unique display SKU (e.g., `"STK-1001"`) |
| `pharmacy_id` | `string (uuid)` | Yes | Owning pharmacy ID |
| `medicine_id` | `string (uuid)` | No | Linked PNDF `medicines.id` |
| `med_name` | `string` | Yes | Display name & strength |
| `generic_name` | `string` | Yes | Generic name (Generics Act of 1988) |
| `brand_name` | `string \| null` | No | Optional brand name |
| `dosage_form` | `enum` | Yes | `"Tablet" \| "Capsule" \| "Syrup" \| "Suspension" \| "Sachet" \| "Inhaler"` |
| `packaging_unit` | `enum` | Yes | `"Per Tab/Cap" \| "Per Blister/Banig" \| "Per Box" \| "Per Bottle"` |
| `rx_required` | `boolean` | Yes | `true` = Rx only, `false` = OTC |
| `stock_count` | `integer (>= 0)` | Yes | Current shelf quantity |
| `unit_price` | `number (decimal)` | Yes | Price in PHP (`₱`) |
| `reorder_threshold` | `integer (>= 1)` | Yes | Low-stock alert threshold (default `15`) |
| `recommended_dosage` | `string` | Yes | Dosing instructions for patient reminders |
| `expiry_date` | `string (YYYY-MM-DD) \| null` | No | FEFO expiry date |
| `batch_number` | `string \| null` | No | Manufacturer batch/lot number |
| `photo_url` | `string (url) \| null` | No | Packaging photo URL |
| `status` | `enum` | Yes | `"confirmed" \| "low"` |
| `expires_at` | `string (iso8601)` | Yes | Freshness TTL for `"Confirmed X min ago"` |
| `updated_at` | `string (iso8601)` | Yes | Last stock update timestamp |

### 2.3 `TrendingMedicine` (PNDF FSN Demand Guide)
| Attribute | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `rank` | `integer (1..20)` | Yes | Velocity rank (`1` = most used) |
| `tier` | `enum` | Yes | `"Tier 1" \| "Tier 2" \| "Tier 3" \| "Tier 4"` |
| `tier_label` | `string` | Yes | `"Daily Critical" \| "High-Volume" \| "Steady Velocity" \| "Specialized"` |
| `generic_name` | `string` | Yes | PNDF generic name |
| `strength_form` | `string` | Yes | Standard strength & form |
| `dosage_form` | `string` | Yes | Form enum value |
| `common_reference` | `string` | Yes | Common local brand reference |
| `category` | `string` | Yes | Therapeutic category |
| `rx_required` | `boolean` | Yes | Rx vs. OTC flag |
| `recommended_safety_stock` | `integer` | Yes | Suggested minimum shelf quantity |
| `current_stock_count` | `integer` | Yes | Live count in current pharmacy (`0` if out) |
| `stock_state` | `enum` | Yes | `"ok" \| "low" \| "out"` |

### 2.4 `StockRequest` *(Stock Pings)*
| Attribute | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string (uuid)` | Yes | Request ID (`UUIDv7`) |
| `customer_id` | `string` | Yes | Unique customer ID (e.g., `"CUST-1002"`) |
| `customer_name` | `string` | Yes | Customer display name |
| `pharmacy_id` | `string (uuid)` | Yes | Target pharmacy ID |
| `stock_item_id` | `string (uuid) \| null` | No | Referenced `StockItem.id` |
| `med_label` | `string` | Yes | Requested medicine & qty (e.g., `"Losartan 50mg (30 tabs)"`) |
| `patient_location` | `string` | Yes | Approximate barangay & distance |
| `status` | `enum` | Yes | `"pending" \| "confirmed" \| "passed"` |
| `created_at` | `string (iso8601)` | Yes | Used for `latest` / `oldest` sorting |
| `responded_at` | `string (iso8601) \| null` | No | Timestamp of pharmacist reply (`<5m` SLA) |

### 2.5 `PrescriptionOrder` *(Pre-Orders & Prescriptions)*
| Attribute | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string (uuid)` | Yes | Order ID (`UUIDv7`) |
| `order_number` | `string` | Yes | Human-readable code (e.g., `"#MDS-4082"`) |
| `customer_id` | `string` | Yes | Unique customer ID (e.g., `"CUST-1001"`) |
| `patient_name` | `string` | Yes | Patient full name |
| `caregiver_name` | `string \| null` | No | Caregiver / watcher name |
| `pharmacy_id` | `string (uuid)` | Yes | Fulfilling pharmacy ID |
| `driver_id` | `string (uuid) \| null` | No | Assigned rider ID once dispatched |
| `med_summary` | `string` | Yes | Ordered medicine & quantity |
| `total_price` | `number (decimal)` | Yes | Net total in PHP (`₱`) |
| `senior_discount_applied` | `boolean` | Yes | 20% Senior/PWD estimate flag |
| `payment_note` | `string` | Yes | Counter / COD terms |
| `doctor_info` | `string` | Yes | Prescribing MD, PRC #, date |
| `rx_image_url` | `string (url) \| null` | No | Private signed URL (RA 10173, short TTL) |
| `rx_status` | `enum` | Yes | `"needs_verification" \| "verified" \| "rejected"` |
| `rejection_reason` | `string \| null` | No | Populated when `rx_status == "rejected"` |
| `pickup_pin` | `string` | Yes | 4-digit rider pickup PIN |
| `delivery_step` | `integer (1..4)` | Yes | `1`=Screening, `2`=En route, `3`=Transit, `4`=Delivered |
| `created_at` | `string (iso8601)` | Yes | Used for `oldest` / `latest` sorting |

### 2.6 `ChatMessage`
| Attribute | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `id` | `string (uuid)` | Yes | Message ID (`UUIDv7`) |
| `customer_id` | `string` | Yes | Thread owner (`CUST-XXXX`) |
| `order_id` | `string (uuid) \| null` | No | Optional linked order/request ID |
| `channel` | `enum` | Yes | Strictly `"pharmacist"` (isolated from `"driver"`) |
| `sender_role` | `enum` | Yes | `"pharmacist" \| "customer"` |
| `message` | `string` | Yes | Message body (max 1000 chars) |
| `sent_at` | `string (iso8601)` | Yes | UTC timestamp |

---

## 3. REST Endpoints

### 3.1 Pharmacy Profile & SMS Fallback
| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `GET` | `/pharmacist/profile` | Fetch authenticated `PharmacyProfile` |
| `PATCH` | `/pharmacist/sms-fallback` | Toggle SMS fallback `{ "sms_fallback_active": true }` |

### 3.2 Inventory & Picture-to-Stock
| Method | Endpoint | Query / Body | Returns |
| :--- | :--- | :--- | :--- |
| `GET` | `/pharmacist/inventory` | `?search=<name\|stock_code\|brand>` | `StockItem[]` |
| `POST` | `/pharmacist/inventory` | `StockItem` create payload + `attach_to_reminders: boolean` | `201 Created` (`StockItem` with auto-generated `stock_code`) |
| `POST` | `/pharmacist/inventory/photo` | `multipart/form-data` (`file`) | `200 OK` `{ "photo_url": "...", "ocr_suggestion": { ... } }` |
| `PATCH` | `/pharmacist/inventory/{stock_id}/quantity` | `{ "delta": 1 }` or `{ "stock_count": 42 }` | `200 OK` (`StockItem`) |
| `GET` | `/pharmacist/demand-guide` | `?filter=all\|missing\|top&search=<q>` | `TrendingMedicine[]` (ranked `1..20`) |

### 3.3 Orders — Pre-Orders & Stock Requests
| Method | Endpoint | Query / Body | Returns |
| :--- | :--- | :--- | :--- |
| `GET` | `/pharmacist/orders` | `?search=<q>&sort=latest\|oldest&status=all\|pending\|verified\|unverified` | `PrescriptionOrder[]` |
| `GET` | `/pharmacist/stock-requests` | `?search=<q>&sort=latest\|oldest&status=all\|pending\|confirmed\|unconfirmed` | `StockRequest[]` |
| `POST` | `/pharmacist/stock-requests/{request_id}/confirm` | `{ "stock_count": 30 }` *(optional)* | `200 OK` (`StockRequest`) + refreshes `store_inventory.expires_at` |
| `POST` | `/pharmacist/stock-requests/{request_id}/pass` | `{}` | `200 OK` (`StockRequest`) + triggers PostGIS nearest-next-botica routing |

### 3.4 Prescriptions (*Reseta* Pre-Screening)
| Method | Endpoint | Query / Body | Returns |
| :--- | :--- | :--- | :--- |
| `GET` | `/pharmacist/prescriptions` | `?search=<q>&sort=oldest\|latest&status=all\|pending\|verified\|unverified` | `PrescriptionOrder[]` |
| `GET` | `/pharmacist/prescriptions/{order_id}/image` | — | `200 OK` `{ "signed_url": "...", "expires_in_seconds": 300 }` (logs RA 10173 `audit_logs`) |
| `POST` | `/pharmacist/prescriptions/{order_id}/verify` | `{ "pharmacist_prc_id": "0051290" }` | `200 OK` (`PrescriptionOrder`, `rx_status = "verified"`) + queues rider ticket + logs `audit_logs` |
| `POST` | `/pharmacist/prescriptions/{order_id}/reject` | `{ "reason": "Illegible reseta \| Out of stock \| PDEA S-2 Controlled (Excluded — FDA Adv. 2019-154)" }` | `200 OK` (`PrescriptionOrder`, `rx_status = "rejected"`) + removes queued rider ticket + posts notice to customer chat + logs `audit_logs` |

### 3.5 Per-Customer Pharmacist Chat
| Method | Endpoint | Query / Body | Returns |
| :--- | :--- | :--- | :--- |
| `GET` | `/pharmacist/customers/{customer_id}/messages` | `?order_id=<uuid>&limit=50` | `ChatMessage[]` (`channel == "pharmacist"`) |
| `POST` | `/pharmacist/customers/{customer_id}/messages` | `{ "message": "Generic equivalent available", "order_id": null }` | `201 Created` (`ChatMessage`) |

---

## 4. HTTP Status Codes

| Code | Meaning |
| :---: | :--- |
| `200` | Success (read / update / action) |
| `201` | Resource created (`StockItem`, `ChatMessage`) |
| `400` | Malformed JSON or invalid query parameter |
| `401` | Missing or expired JWT |
| `403` | User is not a verified `pharmacist` for this `pharmacy_id` (RLS violation) |
| `404` | Stock item, request, order, or customer not found |
| `409` | State conflict (e.g., verifying an already rejected order) |
| `422` | Validation error (e.g., negative `stock_count`, `PDEA_S2_RESTRICTED`) |
| `500` | Internal server error |
