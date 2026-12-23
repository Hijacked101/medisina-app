---
type: object
cluster: runtime
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
entity: apps/web/src
implementation: Role-specific PWA on localStorage demo data with same-origin BroadcastChannel snapshots. Live mode (Supabase env vars set) adds real sign-in, register, and role from /api/me; no other web-to-API calls. Not exercised in a browser against a live project.
---

# Web PWA

The customer, pharmacist, and driver interfaces are separate feature slices composed by the React PWA shell in `apps/web`.

## Why this shape

Role slices keep workflows distinct while a shared shell handles sign-in, mobile presentation, and common PWA behavior. One build has two modes ([ADR-0009](../../adr/0009-demo-and-live-modes.md)): demo (role chooser) and live (Supabase sign-in). The data store is still a local demo boundary in both, not a backend adapter.

## Shape

- `src/App.tsx` wraps the app in `AuthProvider`, then shows the login screen, a loading or error screen, or one role workspace. In live mode the role comes from the server profile; in demo mode from the chooser (`apps/web/src/App.tsx:36-37`). Admin accounts get a "no admin workspace" screen (`:63`); pharmacists with an unlinked or unverified botica, and customers with a pending role request, see a banner (`:75-86`). The tab title is `<Role> | Medisina` (`:42`).
- `src/auth/AuthProvider.tsx` owns the session: it subscribes to Supabase auth events, loads the profile from `GET /api/me`, and exposes `signIn`, `signUp`, `signOut`, `retry` (`apps/web/src/auth/AuthProvider.tsx:48-126`). The profile type is a local copy of the `/api/me` response (`:8`).
- `src/features/shared/DemoLogin.tsx` is the login screen for both modes. Demo mode shows the role chips with public placeholders. Live mode shows email/password sign-in and a register view with an Account type dropdown; pharmacist and driver are requests, not roles ([ADR-0006](../../adr/0006-role-requests-approved-by-staff.md)) (`apps/web/src/features/shared/DemoLogin.tsx:13-31`, `:119`).
- `src/lib/supabase.ts` creates the browser client when `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set (`isLive`), with an optional per-tab session (`apps/web/src/lib/supabase.ts:16-21`). `src/lib/api.ts` is the API client that attaches the session token (`apps/web/src/lib/api.ts:23`). In local dev Vite proxies `/api` to the API (`apps/web/vite.config.ts:117`).
- Role UI lives in `src/features/{customer,pharmacist,driver,shared}/`.
- Customer navigation is Home, Medicines, Reminders, Chats, Profile. Pharmacist navigation is Orders, Inventory, Sales, Profile. Driver navigation is Queue, Active trip, Chats, Profile.
- The customer active-delivery strip follows the selected order, with compact order selectors for its status/PIN and an icon action to open that order's driver chat. This is local demo state, not server synchronization.
- `src/store/medisinaStore.tsx` persists demo state in `localStorage` and starts a same-origin sync transport.
- `src/store/sync/` validates and broadcasts full state snapshots between same-origin tabs. This is a best-effort local convenience, not server synchronization or a conflict-safe shared store.
- `src/store/domain/orders.ts` requires pharmacist verification before dispatch progression and a matching delivery PIN at completion; `src/store/domain/orders.test.ts` checks these behaviors.
- PR [#7](https://github.com/Sandig-Tech/medisina-app/pull/7) is included in the base history (`42850b6`). The driver asks for a PIN through local chat, applies a 30-second request cooldown, and applies a 30-second UI lockout after five failed attempts. Attempt and cooldown timers live in React state, so reload clears them. They are not security controls.
- The `pickupPin` comparison is local client-side demo logic. There is no server-side driver authorization or delivery verification route.
- Customer orders, profile, reminders, chats, inventory, and receipts remain local demo data. Prescription selection stores a filename only; reminders do not schedule alarms.
- Driver route controls open directions from demo addresses; the app does not share device location.
- The PWA/service-worker setup is in `apps/web/vite.config.ts:6,13-18`.
- The only API call is `GET /api/me` from `AuthProvider`. The store has no `fetch`/API adapter, so a live login still shows local demo data; do not infer data connectivity from the existing Hono routes.

## Connected to

- **owns:** role presentation, client-side demo state and same-origin tab sync, install/offline UI.
- **owned-by:** product requirements in `Medisina concept note.md` and shared payload shapes in `packages/shared`.
- **joins:** `api.md` for `/api/me` today and for each area once it is integrated; Supabase Auth for sessions.
- **looks-like-but-is-not:** demo role selection is not authentication. In live mode the sign-in is real but the screens still show local demo data; role views are not separate deployed apps.

## If you change this

- **Hits:** role navigation, sign-in and role gating, local sync, verification/PIN flow, PWA behavior, and the UI/sandbox tracker docs.
- **Does not hit:** server persistence or authorization unless an API call path is added and verified.

## Surfaces

| Surface | Role |
|---|---|
| Customer / pharmacist / driver | Reads and updates local demo state; the customer view identifies actions that do not reach services |
| Same-origin browser tabs | Share best-effort local snapshots through BroadcastChannel |
| Separate devices / browser profiles | No shared state |
| `apps/api` | Called for `/api/me` after sign-in; not called by the store |
| Supabase Auth | Browser signs in and registers directly (anon key) |
| Service worker | Caches the PWA shell; reminder scheduling is not implemented |

## See

- Source: [`apps/web/src/App.tsx`](../../../apps/web/src/App.tsx), [`apps/web/src/auth/AuthProvider.tsx`](../../../apps/web/src/auth/AuthProvider.tsx), [`apps/web/src/features/shared/DemoLogin.tsx`](../../../apps/web/src/features/shared/DemoLogin.tsx), [`apps/web/src/lib/`](../../../apps/web/src/lib/), [`apps/web/src/features/driver/DriverPWA.tsx`](../../../apps/web/src/features/driver/DriverPWA.tsx), [`apps/web/src/features/driver/constants.ts`](../../../apps/web/src/features/driver/constants.ts), [`apps/web/src/store/domain/orders.ts`](../../../apps/web/src/store/domain/orders.ts), [`apps/web/src/store/medisinaStore.tsx`](../../../apps/web/src/store/medisinaStore.tsx), [`apps/web/vite.config.ts`](../../../apps/web/vite.config.ts)
- Status: [`Project Tracker.md`](../../../Project%20Tracker.md)
- Planned UI: [`uiplan.md`](../../../uiplan.md), [`sandbox-demo.md`](../../sandbox-demo.md)
