# Three-role sandbox demo foundation

This document tracks the internal groundwork for a later demo in which one teammate acts as a customer, one as a pharmacist, and one as a driver. The current app supports a local same-browser walkthrough only; it does not support separate-device synchronization or production-ready authorization.

## Current state

The app has a temporary role chooser and separate customer, pharmacist, and driver workspaces. Synthetic demo state persists in `localStorage`; validated snapshots are broadcast to tabs on the same browser origin using `BroadcastChannel`. This is best-effort local convenience and simultaneous edits can conflict. Separate devices and browser profiles do not share order, inventory, chat, or delivery updates. Local checkout, pharmacist verification, driver transition gating, and the PR #7 delivery PIN UI are implemented. PIN checking and the five-attempt/30-second lockout live on the client and are not security enforcement.

`apps/api` has auth, stock, order, ping, chat, reminder, and pharmacy routes. The web signs users in through Supabase when configured (live mode) and calls `/api/me`, but the web store does not call the other routes. The checked-in Supabase schema has order and chat tables, but no live Supabase project is configured. The app does not yet have a complete role-authenticated, realtime demo path.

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
8. The pharmacist and customer can exchange order-scoped chat messages. The driver and customer use a separate order-scoped channel.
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
- [ ] The web app has a replaceable state boundary that does not make `localStorage` the cross-device sync source.
- [ ] Order and chat updates reach other participants on separate sessions. The interface indicates stale or disconnected state.
- [ ] The full three-person flow passes on separate devices or browser profiles.
- [ ] The reset procedure restores the initial scenario without affecting another run.

## Completion evidence

The sandbox is ready when one customer order moves through pharmacist review and driver delivery across three separate sessions, each role sees only its permitted actions and data, messages stay attached to the correct order, and a scoped reset returns the scenario to its known initial state. Save a screenshot for each role and record the environment, commit, and reset command with the verification notes.

Track the UI and demo work in [`uiplan.md`](../uiplan.md). Use [`docs/system-map/effects/CONTEXT.md`](./system-map/effects/CONTEXT.md) to choose the affected code cards before implementation.
