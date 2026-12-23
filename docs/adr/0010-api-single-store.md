# ADR-0010: The API is the single store for all app data

- **Status:** Accepted — implemented in code
- **Date:** 2026-12-23

## Context
The three role PWAs kept their lists in `localStorage` (`medisina_pwa_state_*`) with a `BroadcastChannel` sync layer and a seeded demo dataset baked into the client. A live login therefore still showed local demo data ([ADR-0009](0009-demo-and-live-modes.md) consequence), two tabs could overwrite each other, and the same domain rules existed in two places (client reducers and API routes). The team decided to delete all preloaded demo seed data and make the backend the only store.

## Decision
- **One store.** The role PWAs read lists and send mutations through the API. The client keeps response data in memory for rendering and optimistic interaction only. It has no `localStorage` business-data persistence, `store/sync/*`, or `resetDemoState`.
- **One row boundary.** Raw API rows never reach a component. `apps/web/src/store/mappers.ts` converts them to display shapes (`mapStockItem`, `mapOrder`, `mapPing`, `mapDriverQueue`, `mapReminder`, `mapMessage`) and owns `threadKey`/`threadQuery`. Mappers are pure and unit-tested (`store/mappers.test.ts`).
- **Threads, not message arrays.** Chat lives in `state.threads` keyed `order:<id>:<channel>` or `ping:<id>`. `loadThread` and `sendThreadMessage` call `/messages`. Stock pings carry an ad-hoc conversation, so chat is not limited to orders.
- **Development data lives in the database.** `supabase/seed.sql` seeds boticas, medicines, orders, pings, reminders and a chat thread (password `medisina-dev-123`). The client ships no sample data and has no "load sample data" button.
- **Failure is visible.** The store exposes `loading` and `error`; each PWA renders a banner with a Retry action. Without Supabase env the API throws `NOT_LIVE` and the banner reads "Backend not configured" — demo mode ([ADR-0009](0009-demo-and-live-modes.md)) keeps its sign-in scaffolding but shows empty lists instead of fake ones.
- **Images are stored, not rendered inline.** `POST /uploads` writes to the private `medisina-uploads` bucket and returns a path; `GET /uploads?path=` exchanges it for a 1-hour signed URL (`SignedImage` component).
- **Deploy the API and web as separate Vercel projects.** The Hono app uses its default export for framework detection. The API build must include workspace files outside `apps/api` so it can resolve `@medisina/shared`. Configure CORS with the deployed web origin and set `VITE_API_URL` to the API origin.
- **Keep seeded data out of production.** `supabase/seed.sql` is for development projects only. The web build has no sample-data action or preloaded business rows.
- **Keep driver and ping behavior server-owned.** Drivers may decline an open ticket through `POST /orders/:id/decline`. The server checks the delivery PIN at step 4. Ping conversations use `ping_id` and the pharmacist channel.

## Why
Single source of truth removes the dual-write divergence, makes multi-device use correct, and lets the API remain the only place where validation, authorization (JWT → role) and audit logging apply ([ADR-0001](0001-thin-api-layer.md)).

## Consequences
- **No offline writes.** With no local queue, an action while offline fails with the error banner instead of queuing. The offline indicator now says changes cannot reach the server.
- Two tabs of the same account converge on their next refresh rather than via `BroadcastChannel`.
- The web app is unusable for data until Supabase env vars and the API are configured; the demo role chooser only exercises navigation.
- Test data moved out of the client: fixtures live in `apps/web/src/store/fixtures.ts` for unit tests, `supabase/seed.sql` for a running stack.
- Cross-tab and cross-device state that used to be instant (e.g. a second tab seeing a new order) now waits for a `refresh()`.
