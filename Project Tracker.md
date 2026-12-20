# MEDISINA — Project Tracker

> **Purpose:** Live status of every phase and feature — what is built, what is partial, what is missing, and what is next.
> **Context source:** [`AGENTS.md`](./AGENTS.md) → [`CONTEXT.md`](./CONTEXT.md) · [`docs/system-map/`](./docs/system-map/AGENTS.md) · [`Medisina concept note.md`](./Medisina%20concept%20note.md) · [`docs/architecture.md`](./docs/architecture.md)
> **Codebase:** monorepo (`apps/web`, `apps/api`, `packages/shared`, `supabase/`)
> **Last updated:** 2026-12-20

---

## Status Legend

| Status | Meaning |
| :---- | :---- |
| ✅ Done | Implemented and working |
| 🟡 Partial | Exists but incomplete / demo-only |
| 🔴 Missing | Not started |
| ⚪ N/A (Phase 2+) | Out of scope for the current phase |

---

## 0. Overall Snapshot

| Area | Status | Exit criterion (Definition of Done) | Note |
| :---- | :---- | :---- | :---- |
| **Current phase** | **Phase 1 — UI Prototype + Scaffold (Track A)** | — | Three role PWAs on demo data; monorepo/API/DB scaffolded |
| Monorepo restructure | ✅ Done | `apps/`+`packages/` layout, lint+build green | Moved from `Medisina-App/` → `apps/web/`, feature-sliced |
| Shared contract (`packages/shared`) | ✅ Done | Zod schemas for 8 core records + route payloads compile | Client⇄API boundary defined |
| Thin API scaffold (`apps/api`) | ✅ Done | Hono app boots; auth/audit/validate wired | Routes: health, stock, orders |
| SQL schema + RLS | ✅ Done | `0001_init.sql` defines 9 tables + RLS | SQL-now, cloud-later; no live project yet |
| Agent context docs | ✅ Done | Root router, cross-agent pointers, Pstack, ICM system map, architecture, glossary, ADRs, workflows | Task-based read paths; current code distinguished from target design |
| UI redesign and three-role demo plan | 🟡 Partial | Role-specific mobile UI, local checkout/order flow, pharmacist verification, driver PIN handoff, and same-browser tab sync | Implemented and browser-walked; server-backed cross-device sync, auth, and isolated sandbox remain planned. See [`uiplan.md`](./uiplan.md) and [`docs/sandbox-demo.md`](./docs/sandbox-demo.md) |
| Web: Customer interface | 🟡 Partial | Customer flows backed by authenticated API and persistent data | UI is a local demo; actions do not reach pharmacies or riders |
| Web: Pharmacist interface | 🟡 Partial | All P-items ✅ (see §1.2) | 4-tab modular UI complete (`Orders` w/ `Orders` \| `Prescription review`, `Inventory`, `Sales`, `Profile`), PNDF Demand Guide, FEFO `Add Stock`, zoomable *Reseta* + 3-reason Flag/Reject, per-customer chat, restored `SMS Ready` ↔ `SMS Fallback Active` toggle, [`pharmacist-api-spec.md`](./docs/pharmacist-api-spec.md); live Supabase/Storage/SMS wiring pending |
| Web: Driver interface | 🟡 Partial | All D-items ✅ (see §1.3) | PR #7 is in the base history; PIN chat request, 30-second request cooldown, five-attempt/30-second client lockout, and local PIN verification are present. Server-side auth and delivery verification remain pending |
| PWA infrastructure | ✅ Done | Manifest, SW, offline, install all working | I1–I6 |
| Live backend (API ⇄ Supabase) | 🔴 Missing | API routes backed by real DB + auth | Scaffold exists, not wired to a project |
| Offline alarms / notifications | 🟡 Partial | Reminders fire offline + Web Push | UI only, no scheduling |
| Component debt (giant files) | 🟡 Partial | No file > ~300 lines | Store ✅ split into domain modules; Pharmacist ✅ modularized (`apps/web/src/features/pharmacist/*`); **Customer/Driver still need splitting** |
| Tests | 🟡 Partial | Domain tests cover pharmacist verification, driver eligibility, and PIN delivery | API route, shared-schema, and cross-device integration tests remain unimplemented |
| Compliance (FDA / RA 10173) | 🔴 Missing | Written review + audit path proven | Code hooks exist (audit middleware) |
| Pilot (6–8 boticas, Maramag) | 🔴 Missing | 30-day pilot run | Pre-sales not started |

**Biggest gap overall:** the web app still runs on in-browser demo state (`localStorage`); the API and database are scaffolded but not connected to a live Supabase project.

---

## 1. Phase 1 — Order, Pre-Order, Picture-to-Stock & Reminders (Track A Scope)

### 1.1 Customer / Patient Interface

The customer screen now labels its interactions as demo-only. It stores activity in this browser, does not send prescription images, and does not schedule reminders. C1–C11 remain partial until their live data and service dependencies are connected and verified. See [`CustomerPWA.tsx`](./apps/web/src/features/customer/CustomerPWA.tsx) and the [web PWA map](./docs/system-map/objects/web-pwa.md).

| # | Feature | Status | Current state / gap |
| :---- | :---- | :---- | :---- |
| C1 | Medicine search (generic/brand, PNDF, generics) | 🟡 Partial | Client-side filter over demo items. Needs `GET /api/stock?medicine=` + real table. |
| C2 | Nearby *botica* list (distance, hours, stock) | 🟡 Partial | Labels hardcoded. Needs PostGIS nearest-query + real hours. |
| C3 | "Confirmed X min ago" freshness labels | 🟡 Partial | Static strings. Needs `store_inventory.confirmed_at` computation. |
| C4 | Stock ping to pharmacist (<5 min) | 🟡 Partial | API route exists; current PWA only updates local demo state and does not notify the pharmacy. |
| C5 | Pre-order with *reseta* upload | 🟡 Partial | Demo file input reads the filename only; the image is not uploaded or saved. Needs authenticated order API and Storage upload. |
| C6 | Senior/PWD discount estimate | 🟡 Partial | Senior 20% is a demo estimate only; PWD eligibility and server-side pricing are not implemented. Pharmacy staff must verify eligibility. |
| C7 | Pharmacist-to-Customer chat | 🟡 Partial | Local demo thread only. Needs Realtime channel + auth. |
| C8 | Driver-to-Customer chat | 🟡 Partial | Local demo thread only. Needs Realtime channel + auth. |
| C9 | Offline Pill Reminders (Taken/Snooze/refill) | 🟡 Partial | Taken/snooze state is local; **no scheduling, alarm, or notification fires.** |
| C10 | "Verify with your pharmacist" + `verifiedBy` | ✅ Done | Shown on reminder cards. |
| C11 | Order tracking / delivery steps (1–4) | 🟡 Partial | `delivery_step` in schema; advanced manually in demo. |

### 1.2 Pharmacist Interface

Contract reference: [`docs/pharmacist-api-spec.md`](./docs/pharmacist-api-spec.md). All UI workflows (4-tab bottom bar: `Orders` w/ `Orders` | `Prescription review`, `Inventory`, `Sales`, `Profile`) and local domain tests (`pharmacist.test.ts`) are complete under [`apps/web/src/features/pharmacist/`](./apps/web/src/features/pharmacist/); items remain 🟡 Partial only where live Supabase/Storage/Realtime/PostGIS/SMS backend wiring (`1.5`) is pending.

| # | Feature | Status | Current state / gap |
| :---- | :---- | :---- | :---- |
| P1 | **Picture-to-Stock** capture + editable fields | 🟡 Partial | `AddStockModal` complete: camera capture (`capture="environment"`), live thumbnail, `Demo Preset`, `<15s` timer toast, Generic/Brand, Dosage Form, Packaging Unit, Rx/OTC, Low Alert, FEFO expiry & Batch/Lot #. **Needs Supabase Storage upload + server OCR (`1.5`).** |
| P2 | Publish to stock | ✅ Done | Hybrid-cart `InventoryPanel` with unique `STK-XXXX` IDs, live search, `-`/`+` quantity steppers, and PNDF `DemandGuideModal` (20 ranked medicines + 1-tap restock pre-fill). Needs `POST /api/stock` (`1.5`). |
| P3 | Attach to patient reminder queue | ✅ Done | Creates/updates reminder with dosage + attribution + 1-tap dosage preset chips. |
| P4 | Stock ping response — Confirm / Pass to next | 🟡 Partial | Segmented `OrdersPanel` (`Pre-Orders` \| `Stock Requests`) with embedded `SearchFilterBar` (`Latest`/`Oldest` + status filters), `CUST-XXXX` IDs, per-customer chat modal, Confirm/Pass actions. Needs real push notification & PostGIS handoff (`1.5`). |
| P5 | Avg ping reply metric | 🟡 Partial | Removed from header KPI strip per UI redesign; `createdAt` timestamps seeded locally. Needs server timestamps (`responded_at - created_at`) for the <5 min KPI (`1.5`). |
| P6 | *Reseta* pre-screen + verification log | 🟡 Partial | Collapsible `PrescriptionsPanel` with `Oldest`/`Latest` search+filter, tap-to-zoom `PrescriptionPreviewModal`, verify + 3-reason Flag/Reject (incl. PDEA S-2 / FDA Adv. 2019-154), per-customer chat. Needs signed Storage image + live `audit_logs` write (`1.5`). |
| P7 | SMS fallback for pings | 🟡 Partial | Interactive header `SMS Ready` ↔ `SMS Fallback Active` toggle + pending request fallback badge implemented locally. Needs real SMS gateway webhook (`1.5`). |
| P8 | RA 10173 access / audit logging | 🟡 Partial | `audit.ts` middleware + `audit_logs` table exist; **not yet proven end-to-end** (needs live DB). |

### 1.3 Driver / Rider Interface

| # | Feature | Status | Current state / gap |
| :---- | :---- | :---- | :---- |
| D1 | Delivery queue (pickup/drop-off tickets) | 🟡 Partial | Seeded tickets + generated on verify. Local only. |
| D2 | Accept ticket → activate run | ✅ Done | `acceptQueueTicket` / `activateQueueTicket` wired. |
| D3 | Delivery status updates (steps 1–4) | 🟡 Partial | Local; not tied to a server order record. |
| D4 | Driver-to-Customer chat | 🟡 Partial | Same transport gap as C8. |
| D5 | Pickup PIN verification | ✅ Done | PR #7: matching PIN is required at step 3; driver can request it in chat. Five failed attempts trigger a 30-second UI lockout. This is local demo behavior, not server enforcement. |

### 1.4 Platform / PWA Infrastructure

| # | Item | Status | Current state / gap |
| :---- | :---- | :---- | :---- |
| I1 | PWA manifest + icons + install button | ✅ Done | `vite-plugin-pwa`, icons, install hook working. |
| I2 | Service worker / offline asset caching | ✅ Done | Workbox precache + font runtime caching. |
| I3 | Online/offline indicator | ✅ Done | `useOnlineStatus` + banner. |
| I4 | Role-separated shell (3-up grid + switcher) | ✅ Done | `App.tsx`. |
| I5 | Design tokens / M3 theming | ✅ Done | `index.css` tokens throughout. |
| I6 | Demo state persistence + Reset Demo | ✅ Done | localStorage v1 + reset. |
| I7 | `npm run lint` (tsc) across workspaces | ✅ Done | Script defined; **verify after install** (workspace deps: zod, hono). |
| I8 | Run instructions in `apps/web/readme.md` | ✅ Done | Linux steps exist; Windows "to be filled" — root `README.md` now covers both. |

### 1.5 Backend & Data

| # | Item | Status | Current state / gap |
| :---- | :---- | :---- | :---- |
| B1 | Monorepo + workspace wiring | ✅ Done | Root `package.json` workspaces, `apps/`, `packages/`. |
| B2 | Shared zod contract | ✅ Done | `packages/shared/src/schemas.ts` — 8 core records + route payloads. |
| B3 | Supabase SQL schema + RLS | ✅ Done | `0001_init.sql` defines 9 tables and RLS; not applied to a live project. |
| B4 | Hono API scaffold (health/stock/orders) | ✅ Done | Auth, role-gate, zod validate, audit wired. |
| B5 | Auth (JWT → role) in API | 🟡 Partial | `requireAuth` implemented; needs live Supabase to prove. |
| B6 | Audit logging (RA 10173) | 🟡 Partial | Middleware + table; needs live DB to prove. |
| B7 | Live Supabase project + `.env` | 🔴 Missing | SQL-now/cloud-later. Provision + apply migration. |
| B8 | Replace web store actions with API calls | 🟡 Partial | Store **split into `domain/*` pure modules** ✅; bodies still localStorage — swap to API per vertical. Keep `useMedisina()` surface. |
| B9 | Supabase Storage (reseta + stock photos) | 🔴 Missing | Images never leave the device. |
| B10 | Realtime channels (chat + pings) | 🔴 Missing | Chats single-browser only. |
| B11 | PostGIS nearest-*botica* queries | 🔴 Missing | Distances hardcoded in demo. |
| B12 | Web Push notifications | 🔴 Missing | No push subscription. |
| B13 | SMS fallback gateway | 🔴 Missing | Not started. |
| B14 | Offline alarm scheduling | 🔴 Missing | Reminders never fire. |
| B15 | Cloud hosting (Singapore) + domain | 🔴 Missing | Local dev only. |
| B16 | API request/SQL contract parity | ✅ Done | Stock publish resolves `med_name` → `medicines` UUID (lookup-or-create); order creation generates `order_number` + supplies `pharmacy_id`. Contract-first (`CreateOrderRequest` + `pharmacy_id`). Not yet verified against a live DB. |

---

## 2. Phase 2 — Barangay Hospitals & Local Bulk Restocking (Post-Track A)

| # | Feature | Status | Note |
| :---- | :---- | :---- | :---- |
| 2.1 | Anti-venom / anti-rabies availability at barangay hospitals | ⚪ N/A | Not started. |
| 2.2 | B2B bulk-order workflow (clinics → local pharmacists) | ⚪ N/A | Not started. |
| 2.3 | Hospital/institutional portal tier | ⚪ N/A | Business model tier not built. |

*Gate to enter Phase 2:* Phase 1 demo + audit liquidation passed (Month 6 Go/No-Go).

---

## 3. Phase 3 — Bigger / Tertiary Hospitals (Post-Track A)

| # | Feature | Status | Note |
| :---- | :---- | :---- | :---- |
| 3.1 | Multi-ward stock coordination | ⚪ N/A | Not started. |
| 3.2 | Discharge-to-reminder handoffs | ⚪ N/A | Not started. |
| 3.3 | Institutional supply tracking | ⚪ N/A | Not started. |

---

## 4. Phase 4 — Outside Bukidnon Expansion (Post-Track A)

| # | Feature | Status | Note |
| :---- | :---- | :---- | :---- |
| 4.1 | Multi-region tenanting | ⚪ N/A | Not started. |
| 4.2 | Localized LGU / health-office directories | ⚪ N/A | Not started. |
| 4.3 | Standardized compliance reporting | ⚪ N/A | Not started. |

---

## 5. Engineering Health (cross-cutting)

| # | Item | Status | Note |
| :---- | :---- | :---- | :---- |
| E1 | Cross-agent entry and context routing | ✅ Done | Root `AGENTS.md` → `CONTEXT.md`; Claude, Gemini, and Copilot point to the same source. |
| E2 | `docs/architecture.md` + diagrams | ✅ Done | Mermaid + request lifecycle. |
| E3 | `docs/glossary.md` | ✅ Done | Domain terms. |
| E4 | ADRs 0001–0004 | ✅ Done | thin-api, monorepo, supabase, model-agnostic agent context map. |
| E5 | `docs/workflows/` (run, add-a-feature) | ✅ Done | How-to guides. |
| E6 | Split giant files | 🟡 Partial | **Store ✅** decomposed into `types`/`seedData`/`domain/{stock,orders,reminders,chat}`. **Pharmacist ✅** modularized into `apps/web/src/features/pharmacist/` (orchestrator, panels, modals, utils, constants, types). **Customer/Driver ⏳** still over target — split into subcomponents and verify visually in browser. |
| E7 | Unit tests (shared schema + API) | 🔴 Missing | No test runner configured yet. |
| E8 | `npm run lint` green after workspace install | 🟡 Partial | Run `npm install` then `npm run lint`; fix any zod/hono type drift. |
| E9 | Windows run instructions | 🟡 Partial | Root `README.md` covers it; `apps/web/readme.md` still "to be filled". |
| E10 | ICM system map | ✅ Done | `docs/system-map/` catalogs code boundaries, current API flows, and first-order change impact; cards record inspected workspace state. |

---

## 6. Non-Code Workstreams (Track A operations)

| Workstream | Status | Note |
| :---- | :---- | :---- |
| FDA / e-Rx / RA 10173 compliance review | 🔴 Missing | Month 1 gate. Code hooks exist; formal review not documented. |
| PRC / LTO credential verification | 🔴 Missing | Not started. |
| Sign 5–8 *boticas* (Maramag + Valencia) | 🔴 Missing | Month 1 gate: 5 signed. |
| Figma flows / usability testing (80%+) | 🟡 Partial | HTML mocks in `apps/web/design/`; no formal test. |
| <15s Picture-to-Stock validation | 🟡 Partial | Flow exists as UI; timing not measured. |
| 30-day Maramag pilot | 🔴 Missing | Month 5. |
| Live demo + COA liquidation packet | 🔴 Missing | Month 6. |
| Business registration / DPO setup | 🔴 Missing | Tranche M1. |

---

## 7. Suggested Next Up (priority order)

1. **Install & verify gates** — `npm install` at root, then `npm run lint` + `npm run build`; fix any workspace type drift (I7/E8).
2. **Provision Supabase + apply `0001_init.sql`** — unblocks B5, B6, P8 (B7).
3. **Wire one vertical end-to-end** — stock read: DB → `GET /api/stock` → `features/customer`, replacing the localStorage read. Document the pattern in `docs/workflows/add-a-feature.md`.
4. **Swap store actions to API calls** — store is already domain-split; replace each `domain/*` body's localStorage write with an API call, keeping `useMedisina()` stable (B8). Do one vertical first as the pattern.
5. **Photo storage** — actually save *reseta* + Picture-to-Stock images to Supabase Storage (B9, C5, P1).
6. **Realtime chats + pings** — Supabase Realtime so pharmacist/driver/customer talk across devices (B10, C7, C8).
7. **Notifications** — Web Push first, SMS fallback; make reminders actually fire offline (B12, B13, B14).
8. **Prove audit end-to-end** — verify `audit_logs` rows on every write (B6/P8).
9. **Add tests** — shared schema + API route validation (E7).
10. **Split the 3 giant role components** into subcomponents — verify visually in browser; lint/build won't catch JSX regressions (E6).
11. **Compliance + first 5 *botica* signatures** — unblocks the Month 1 gate regardless of code.

---

*When you complete or change any item, update its status here and keep the §0 snapshot accurate. Structural decisions → `docs/adr/`.*
