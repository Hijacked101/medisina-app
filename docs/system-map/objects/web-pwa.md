---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: unversioned-workspace
entity: apps/web/src
implementation: PWA UI with demo/localStorage state; API calls are not wired into the store.
---

# Web PWA

The customer, pharmacist, and driver interfaces are separate feature slices composed by the React PWA shell in `apps/web`.

## Why this shape

Role slices keep workflows distinct while a shared shell handles desktop/mobile presentation and common PWA behavior. The current store is a local demo boundary, not a backend adapter.

## Shape

- `src/App.tsx` composes customer, pharmacist, driver, and shared UI and selects the mobile role view (`apps/web/src/App.tsx:2-7,82-98`).
- Role UI lives in `src/features/{customer,pharmacist,driver,shared}/`.
- `src/store/medisinaStore.tsx` persists the demo state to `localStorage` (`apps/web/src/store/medisinaStore.tsx:25-48`).
- `src/features/customer/CustomerPWA.tsx` displays demo-only notices; customer orders, pings, and chats stay local, reminder controls do not schedule alarms, and the prescription picker reads only a filename (`apps/web/src/features/customer/CustomerPWA.tsx:85-100,188-196,469-476,725-743`).
- The PWA/service-worker setup is in `apps/web/vite.config.ts:6,13-18`.
- The web store currently has no `fetch`/API adapter; do not infer API connectivity from the existing Hono routes.

## Connected to

- **owns:** role presentation, client-side demo state, install/offline UI.
- **owned-by:** product requirements in `Medisina concept note.md` and shared payload shapes in `packages/shared`.
- **joins:** `api.md` only when a web-to-API integration is implemented.
- **looks-like-but-is-not:** the three role views are not separate deployed applications or authenticated accounts today.

## If you change this

- **Hits:** role separation, mobile role switching, PWA install/offline behavior, and any matching tracker row.
- **Does not hit:** server persistence or authorization unless an API call path is added and verified.

## Surfaces

| Surface | Role |
|---|---|
| Customer / pharmacist / driver | Reads and updates local demo state; the customer view identifies actions that do not reach services |
| `apps/api` | Not called by the current store |
| Service worker | Caches the PWA shell; reminder scheduling is not implemented |

## See

- Source: [`apps/web/src/App.tsx`](../../../apps/web/src/App.tsx), [`apps/web/src/store/medisinaStore.tsx`](../../../apps/web/src/store/medisinaStore.tsx), [`apps/web/vite.config.ts`](../../../apps/web/vite.config.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md)
