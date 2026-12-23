# Three-role sandbox demo foundation

This document tracks the internal groundwork for a later three-person demo. The current app has separate customer, pharmacist, and driver workspaces. It sends business data through the API, but there is no isolated server-side demo environment yet.

## Current state

The app has a temporary role chooser and separate customer, pharmacist, and driver workspaces. Data comes from the API only ([ADR-0010](./adr/0010-api-single-store.md)): the client keeps no `localStorage` copy and no `BroadcastChannel` tab sync, so two tabs converge on their next refresh. Separate devices and browser profiles share records only through the backend. Checkout uploads the reseta photo, pharmacist verification gates dispatch, and driver delivery uses the PR #7 PIN flow, now enforced by the server at step 4 (five failed attempts trigger a 30-second lockout server-side).

`apps/api` has auth, stock, order, ping, chat, reminder, pharmacy, and upload routes. The web uses these routes for its business data. Supabase sign-in is available when configured, but no live Supabase project is provisioned. The app does not yet have an isolated sandbox, Realtime updates, or a complete three-person demo path.

## Required boundary

The later sandbox should use a dedicated demo deployment and demo data store. It must not connect demo actions to production records.

- Seed one synthetic customer, one pharmacist linked to one pharmacy, and one driver.
- Give the scenario, pharmacy, stock, order, chat thread, and delivery stable IDs. Store a `scenario_id` or equivalent scope on demo records so reset and cleanup target one run.
- Keep the web role screens as clients. Send writes through `apps/api` so authentication, role checks, validation, legal order transitions, and audit behavior stay server-side.
- Use server state as the shared source. Use Supabase Realtime to notify participants to refresh authorized records. If Realtime is not ready, use bounded polling through the API and show the last update time.
- Use seeded, synthetic identities in the isolated demo environment. Role selection may fill the temporary login form with the selected demo account's username and password. Treat a prefilled password as public because the browser receives it. Restrict those accounts to synthetic demo records, and do not grant production access. Never add a real password or production credential to the source or public build configuration.
- Allow reset only for an authorized demo operator. Reset must be idempotent, scoped to one `scenario_id`, and restore the same initial records.

## Shared scenario

The demo should exercise one end-to-end order. It should not rely on unrelated preloaded queue entries.

1. The customer searches for a medicine and sees stock grouped by pharmacy.
2. The customer submits an order with synthetic recipient and delivery details.
3. The selected pharmacist sees that order and reviews the prescription requirement.
4. The pharmacist verifies or rejects the order. Rejection includes a reason visible to the customer.
5. An eligible verified order becomes available to the driver.
6. The driver accepts the order, sees pickup and delivery information, and advances delivery status.
7. The customer and driver see the shared delivery status. The driver confirms handoff with the order PIN.
8. The pharmacist and customer can exchange order-scoped chat messages or open an ad-hoc thread on a stock ping. The driver and customer use a separate order-scoped channel.
9. The customer and pharmacist can inspect a clearly labeled demo receipt after completion.
10. The demo operator resets the scenario and confirms that all three roles return to the initial state.

Use the existing order, stock, chat, and delivery concepts as a starting point. Reconcile the UI demo types with `packages/shared/src/schemas.ts` and `supabase/migrations/` before adding or changing persisted fields. The local UI models and shared API schemas are not currently one-to-one.

## Data and safety rules

- Use invented names, addresses, contact details, prescription images, and medicine education copy.
- Do not use real patient records or uploads in the demo.
- Keep prescription review in the pharmacist role. Do not auto-approve prescription medicines.
- Treat educational content and reminder schedules as user or pharmacist supplied. The app must not infer an individual's treatment schedule.
- Do not process real payments. Label order totals, receipts, and delivery routes as demo data.
- Do not claim that a map, phone call, push notification, or reminder alarm works until the device or service path passes an end-to-end check.
- Keep authorization tests separate for customer, pharmacist, driver, and demo operator. Hiding a tab is not an authorization check.

## Readiness gates

- [ ] 1.5 product and API changes are merged or recorded in the current `Project Tracker.md` before UI work starts.
- [ ] The scenario entities and state transitions match shared schemas and SQL constraints.
- [ ] Demo auth accounts and the data store are provisioned in an isolated environment.
- [ ] API routes enforce role and scenario access. The demo reset route has an explicit operator check.
- [x] The web app has a replaceable state boundary that does not make `localStorage` the cross-device sync source. (Done: the API is the single store — [ADR-0010](./adr/0010-api-single-store.md).)
- [ ] Order and chat updates reach other participants on separate sessions. The interface indicates stale or disconnected state.
- [ ] The full three-person flow passes on separate devices or browser profiles.
- [ ] The reset procedure restores the initial scenario without affecting another run.

## Completion evidence

The sandbox is ready when one customer order moves through pharmacist review and driver delivery across three separate sessions, each role sees only its permitted actions and data, messages stay attached to the correct order, and a scoped reset returns the scenario to its known initial state. Save a screenshot for each role and record the environment, commit, and reset command with the verification notes.

Track the UI and demo work in [`uiplan.md`](../uiplan.md). Use [`docs/system-map/effects/CONTEXT.md`](./system-map/effects/CONTEXT.md) to choose the affected code cards before implementation.
