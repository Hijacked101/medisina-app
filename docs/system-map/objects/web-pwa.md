---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-19
revision: 57b7826
entity: apps/web/src
implementation: Role-specific PWA demo with localStorage and same-origin BroadcastChannel snapshots; no web-to-API adapter.
---

# Web PWA

The customer, pharmacist, and driver interfaces are separate feature slices composed by the React PWA shell in `apps/web`.

## Why this shape

Role slices keep workflows distinct while a shared shell handles the temporary role chooser, mobile presentation, and common PWA behavior. The current store is a local demo boundary, not a backend adapter.

## Shape

- `src/App.tsx` mounts a temporary demo role chooser, shared shell, and one selected role workspace.
- Role UI lives in `src/features/{customer,pharmacist,driver,shared}/`.
- Customer navigation is Home, Medicines, Reminders, Chats, Profile. Pharmacist navigation is Orders, Inventory, Sales, Profile. Driver navigation is Queue, Active trip, Chats, Profile.
- `src/store/medisinaStore.tsx` persists demo state in `localStorage` and starts a same-origin sync transport.
- `src/store/sync/` validates and broadcasts full state snapshots between same-origin tabs. This is a best-effort local convenience, not server synchronization or a conflict-safe shared store.
- `src/store/domain/orders.ts` requires pharmacist verification before dispatch progression and a matching delivery PIN at completion; `src/store/domain/orders.test.ts` checks these behaviors.
- PR [#7](https://github.com/Sandig-Tech/medisina-app/pull/7) is included in the base history (`42850b6`). The driver asks for a PIN through local chat, applies a 30-second request cooldown, and applies a 30-second UI lockout after five failed attempts. Attempt and cooldown timers live in React state, so reload clears them. They are not security controls.
- The `pickupPin` comparison is local client-side demo logic. There is no server-side driver authorization or delivery verification route.
- Customer orders, profile, reminders, chats, inventory, and receipts remain local demo data. Prescription selection stores a filename only; reminders do not schedule alarms.
- Driver route controls open directions from demo addresses; the app does not share device location.
- The PWA/service-worker setup is in `apps/web/vite.config.ts:6,13-18`.
- The web store currently has no `fetch`/API adapter; do not infer API connectivity from the existing Hono routes.

## Connected to

- **owns:** role presentation, client-side demo state and same-origin tab sync, install/offline UI.
- **owned-by:** product requirements in `Medisina concept note.md` and shared payload shapes in `packages/shared`.
- **joins:** `api.md` only when a web-to-API integration is implemented.
- **looks-like-but-is-not:** demo role selection is not authentication; role views are not separate deployed apps or server-authorized sessions.

## If you change this

- **Hits:** role navigation, local sync, verification/PIN flow, PWA behavior, and the UI/sandbox tracker docs.
- **Does not hit:** server persistence or authorization unless an API call path is added and verified.

## Surfaces

| Surface | Role |
|---|---|
| Customer / pharmacist / driver | Reads and updates local demo state; the customer view identifies actions that do not reach services |
| Same-origin browser tabs | Share best-effort local snapshots through BroadcastChannel |
| Separate devices / browser profiles | No shared state |
| `apps/api` | Not called by the current store |
| Service worker | Caches the PWA shell; reminder scheduling is not implemented |

## See

- Source: [`apps/web/src/App.tsx`](../../../apps/web/src/App.tsx), [`apps/web/src/features/driver/DriverPWA.tsx`](../../../apps/web/src/features/driver/DriverPWA.tsx), [`apps/web/src/features/driver/constants.ts`](../../../apps/web/src/features/driver/constants.ts), [`apps/web/src/store/domain/orders.ts`](../../../apps/web/src/store/domain/orders.ts), [`apps/web/src/store/medisinaStore.tsx`](../../../apps/web/src/store/medisinaStore.tsx), [`apps/web/vite.config.ts`](../../../apps/web/vite.config.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md)
- Planned UI: [`uiplan.md`](../../../uiplan.md), [`sandbox-demo.md`](../../sandbox-demo.md)
