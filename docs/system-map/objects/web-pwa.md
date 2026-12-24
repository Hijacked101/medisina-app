---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-23
revision: 0010-backend-store
entity: apps/web/src
implementation: Customer, pharmacist, and driver PWAs load and mutate business data through the Hono API after authenticated sign-in. No client seed, localStorage store, BroadcastChannel transport, or reset-data action remains. Live Supabase behavior is not verified against a provisioned project.
---

# Web PWA

The customer, pharmacist, and driver interfaces are separate feature slices inside one React PWA. The client keeps fetched data in memory for rendering and sends mutations to the API. It does not persist a second copy.

## Shape

- `src/App.tsx` wraps the app in `AuthProvider` and `MedisinaProvider`. Without Supabase configuration it shows setup instructions and does not open a role workspace.
- `src/auth/AuthProvider.tsx` owns Supabase sessions and loads the server profile from `GET /api/me`. The API supplies the active role and pharmacy.
- `src/lib/api.ts` attaches the session token to API calls, supports cancellation for stale search requests, uploads image files, and resolves private storage paths to signed URLs.
- `src/store/medisinaStore.tsx` loads stock, pings, orders, and reminders through the API. Actions call API routes and update in-memory state. `refresh()` reloads lists without reloading `/me`.
- `src/store/mappers.ts` converts database rows to display types and maps order or ping IDs to chat thread keys and query parameters.
- `src/features/shared/SignedImage.tsx` resolves private image paths through the API.
- `src/store/fixtures.ts` contains synthetic records only for unit tests. Production UI state and a new database start empty.
- Customer and pharmacist stock searches call `GET /api/stock?q=...` after a debounce. The API scopes pharmacist results to the linked verified botica. Drivers do not request stock.
- Driver active runs are selected independently from the shared queue and can be withdrawn with a reason before pickup. Customer order status and order chat follow the selected order; both still use server-backed order data.
- Driver and customer order chats are separated by order. The driver can use quick replies and return from chat to the active run.
- The API is unavailable or not configured: lists stay empty and each role workspace shows an error with Retry. Offline mutations fail visibly and are not queued.
- The app has no `localStorage` business-data persistence or `BroadcastChannel` sync. Tabs and devices see changes after refresh.
- Customer, pharmacist, and driver role screens live in `src/features/{customer,pharmacist,driver}/`. Shared UI lives in `src/features/shared/`.

## Connected to

- **owns:** role presentation, in-memory API response state, request status, install and offline UI.
- **owned-by:** roles from `GET /api/me`, records from the API, and payloads from `packages/shared`.
- **joins:** [`api.md`](./api.md), [`supabase-data.md`](./supabase-data.md), and [ADR-0010](../../adr/0010-api-single-store.md).
- **looks-like-but-is-not:** a setup screen is not a role session, and in-memory render state is not a second persistent store.

## Surfaces

| Surface | Role |
|---|---|
| Customer, pharmacist, and driver PWAs | Read and write through authenticated API routes |
| Missing Supabase configuration | Shows setup instructions and no role workspace |
| Separate tabs and devices | Share persisted state through the API and see updates after refresh |
| Service worker | Caches the PWA shell; it does not queue writes or schedule reminders |

## If you change this

Follow contract, migration, API, web, and verification order. Update the owning map cards, workflow, API references, and tracker. Keep the `useMedisina()` interface stable where practical.

## See

- Source: [`apps/web/src/App.tsx`](../../../apps/web/src/App.tsx), [`apps/web/src/auth/AuthProvider.tsx`](../../../apps/web/src/auth/AuthProvider.tsx), [`apps/web/src/store/medisinaStore.tsx`](../../../apps/web/src/store/medisinaStore.tsx), [`apps/web/src/store/mappers.ts`](../../../apps/web/src/store/mappers.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md)
- Data boundary: [ADR-0010](../../adr/0010-api-single-store.md)
