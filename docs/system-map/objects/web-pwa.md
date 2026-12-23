---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
entity: apps/web/src
implementation: Role-specific local demo PWAs on localStorage with same-origin BroadcastChannel snapshots. Live mode adds real sign-in, registration, and role from /api/me, but hides local demo records and role screens until they call the API.
---

# Web PWA

The customer, pharmacist, and driver interfaces are separate feature slices composed by the React PWA shell in `apps/web`.

## Why this shape

Role slices keep workflows distinct while a shared shell handles sign-in, mobile presentation, and common PWA behavior. One build has two modes ([ADR-0009](../../adr/0009-demo-and-live-modes.md)): demo (role chooser with local sample data) and live (Supabase sign-in with no role workspace until API integration).

## Shape

- `src/App.tsx` wraps the app in `AuthProvider`. The local store and role PWAs mount only in demo mode. Live mode shows login, loading/error states, or the authenticated profile with a not-connected message. Admin accounts get a "no admin workspace" screen. The tab title is `<Role> | Medisina`.
- `src/auth/AuthProvider.tsx` owns the session: it subscribes to Supabase auth events, loads the profile from `GET /api/me`, and exposes `signIn`, `signUp`, `signOut`, `retry` (`apps/web/src/auth/AuthProvider.tsx:48-126`). The profile type is a local copy of the `/api/me` response (`:8`).
- `src/features/shared/DemoLogin.tsx` is the login screen for both modes. Demo mode shows the role chips with public placeholders. Live mode shows email/password sign-in and a register view with an Account type dropdown; pharmacist and driver are requests, not roles ([ADR-0006](../../adr/0006-role-requests-approved-by-staff.md)) (`apps/web/src/features/shared/DemoLogin.tsx:13-31`, `:119`).
- `src/lib/supabase.ts` creates the browser client when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set (`isLive`), with an optional per-tab session (`apps/web/src/lib/supabase.ts:16-21`). `src/lib/api.ts` is the API client that attaches the session token (`apps/web/src/lib/api.ts:23`). In local dev Vite proxies `/api` to the API (`apps/web/vite.config.ts:117`).
- Role UI lives in `src/features/{customer,pharmacist,driver,shared}/`.
- Customer navigation is Home, Medicines, Reminders, Chats, Profile. Pharmacist navigation is Orders, Inventory, Sales, Profile. Driver navigation is Queue, Active trip, Chats, Profile.
- The customer active-delivery strip follows the selected order, with compact order selectors for its status/PIN and an icon action to open that order's driver chat. This is local demo state, not server synchronization.
- `src/store/medisinaStore.tsx` persists demo state in `localStorage` and starts a same-origin sync transport. `App.tsx` mounts this provider only when Supabase is not configured.
- `src/store/sync/` validates and broadcasts full state snapshots between same-origin tabs. This is a best-effort local convenience, not server synchronization or a conflict-safe shared store.
- `src/store/domain/orders.ts` requires pharmacist verification before dispatch progression and a matching delivery PIN at completion; `src/store/domain/orders.test.ts` checks these behaviors.
- PR [#7](https://github.com/Sandig-Tech/medisina-app/pull/7) is included in the base history (`42850b6`). The driver asks for a PIN through local chat, applies a 30-second request cooldown, and applies a 30-second UI lockout after five failed attempts. Attempt and cooldown timers live in React state, so reload clears them. They are not security controls.
- The `pickupPin` comparison is local client-side demo logic. There is no server-side driver authorization or delivery verification route.
- Customer orders, profile, reminders, chats, inventory, and receipts remain local demo data. Prescription selection stores a filename only; reminders do not schedule alarms.
- Driver route controls open directions from demo addresses; the app does not share device location.
- The PWA/service-worker setup is in `apps/web/vite.config.ts:6,13-18`.
- The only web API call is `GET /api/me` from `AuthProvider`. The store has no `fetch`/API adapter, so live mode does not show a role workspace or local records; do not infer data connectivity from the existing Hono routes.

## Connected to

- **owns:** role presentation, client-side demo state and same-origin tab sync, install/offline UI.
- **owned-by:** product requirements in `Medisina concept note.md` and shared payload shapes in `packages/shared`.
- **joins:** `api.md` for `/api/me` today and for each area once it is integrated; Supabase Auth for sessions.
- **looks-like-but-is-not:** demo role selection is not authentication. Live sign-in does not imply live role data; role screens remain hidden until they call the API.

## If you change this

- **Hits:** role navigation, sign-in and role gating, local sync, verification/PIN flow, PWA behavior, and the UI/sandbox tracker docs.
- **Does not hit:** server persistence or authorization unless an API call path is added and verified.

## Surfaces

| Surface | Role |
|---|---|
| Customer / pharmacist / driver | Demo mode reads and updates local state; live mode shows no role screen until API integration |
| Same-origin browser tabs | Share best-effort local snapshots through BroadcastChannel |
| Separate devices / browser profiles | No shared state |
| `apps/api` | Called for `/api/me` after sign-in; not called by the store |
| Supabase Auth | Browser signs in and registers directly (anon key) |
| Service worker | Caches the PWA shell; reminder scheduling is not implemented |

## See

- Source: [`apps/web/src/App.tsx`](../../../apps/web/src/App.tsx), [`apps/web/src/auth/AuthProvider.tsx`](../../../apps/web/src/auth/AuthProvider.tsx), [`apps/web/src/features/shared/DemoLogin.tsx`](../../../apps/web/src/features/shared/DemoLogin.tsx), [`apps/web/src/lib/`](../../../apps/web/src/lib/), [`apps/web/src/features/driver/DriverPWA.tsx`](../../../apps/web/src/features/driver/DriverPWA.tsx), [`apps/web/src/features/driver/constants.ts`](../../../apps/web/src/features/driver/constants.ts), [`apps/web/src/store/domain/orders.ts`](../../../apps/web/src/store/domain/orders.ts), [`apps/web/src/store/medisinaStore.tsx`](../../../apps/web/src/store/medisinaStore.tsx), [`apps/web/vite.config.ts`](../../../apps/web/vite.config.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md)
- Planned UI: [`uiplan.md`](../../../uiplan.md), [`sandbox-demo.md`](../../sandbox-demo.md)
