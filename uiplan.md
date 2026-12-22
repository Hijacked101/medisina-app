# Medisina UI plan and tracker

This plan turns the `Ui check` references into a mobile-first interface for customers, pharmacists, and drivers. It keeps the current product flows, separates each role's navigation, and prepares a later three-person sandbox demo.

The screenshots are stored in [`docs/ui-reference/`](./docs/ui-reference/README.md). Image 6 is the temporary role login reference. Image 7 is the customer home reference. The other screenshots are secondary layout inspiration.

## Current implementation

The web app now presents a temporary demo role chooser, then one role-specific mobile-first PWA shell. It has customer Home, Medicines, Reminders, Chats, and Profile; pharmacist Orders, Inventory, Sales, and Profile; driver Queue, Active trip, Chats, and Profile. Checkout saves locally, pharmacist prescription review remains the gate to dispatch, and driver delivery retains the PIN flow merged in PR [#7](https://github.com/Sandig-Tech/medisina-app/pull/7). The driver asks for the PIN through local chat, has a 30-second request cooldown, and is locked out for 30 seconds after five failed attempts. These timers live in UI memory and reset on reload. PIN checking is local demo logic, not server authorization. Profile/order information and local reminder entries are editable in the demo.

The store persists in `localStorage` and exchanges validated snapshots between tabs on the same browser origin using `BroadcastChannel`. This supports a same-browser role walkthrough. It does not provide conflict-safe multi-device state, authentication, authorization, server persistence, or remote delivery. Demo login values are public placeholders and do not authenticate; when the Supabase env vars are set, the same screen signs in and registers for real ([ADR-0009](./docs/adr/0009-demo-and-live-modes.md)), though the data behind it is still local. Prescription selection stores a filename only. Map actions open route directions from demo addresses; no device location is shared. Reminder entries do not schedule alarms or notifications. Chats, receipts, orders, and payments are not sent to external services.

## UI direction

- Use image 6 as the temporary entry screen. Show three role choices for Customer, Pharmacist, and Driver. Choosing a role fills the username and password fields for that role's seeded sandbox account.
- Keep sandbox sign-in visibly marked as demo access. Treat any prefilled password as public because the browser receives it. Use only synthetic accounts in the isolated demo environment, with no production access or real records. Never put a real password or production credential in the app bundle.
- Use image 7 as a layout reference for the customer home, not as a product copy. Keep the medicine search and local pharmacy discovery prominent.
- Use one shared visual system based on the current Material 3 tokens. Use calm surfaces, clear headings, consistent cards, readable medicine details, and one primary action per screen.
- Keep navigation role-specific. Do not show one role's tabs to another role.
- Design for narrow phones first. Preserve 44-pixel minimum touch targets, visible focus, clear loading and empty states, and readable text at 320 CSS pixels.
- Use local image placeholders for offers and medicine education until reviewed content and licensed assets are ready.

## Role navigation and scope

### Customer

Bottom navigation: Home, Medicines, Reminders, Chats, Profile.

- **Home** shows a location summary, medicine search, current order, local pharmacy promotion placeholder, and medicine education placeholder.
- **Medicines** groups results by pharmacy. Search matches a generic or brand name across stores and shows each store's price, stock freshness, distance, and prescription requirement.
- **Reminders** lets the customer add a medicine and a schedule. The customer or pharmacist supplies the schedule. The app must not invent a treatment time. Notification permission and actual reminder scheduling are separate implementation requirements.
- **Chats** uses a familiar message list with separate pharmacist and driver conversations. A call action appears only when a real, consented contact path exists.
- **Profile** holds demographic details, optional profile photo, settings, logout, and an Orders area for recent, completed, and cancelled orders.
- **Checkout** is a focused flow launched from Medicines. It confirms the selected pharmacy, item, quantity, prescription needs, recipient, delivery details, and payment method before order submission.

### Pharmacist

Bottom navigation: Orders, Inventory, Sales, Profile. Keep chat inside the related order so the pharmacist can answer in context.

- **Orders** shows new, awaiting prescription review, accepted, and completed work. Keep prescription review inside this workflow and preserve the pharmacist-only verification step.
- **Inventory** supports search, stock counts, availability, price, expiry, and stock entry.
- **Sales** shows completed transactions and a customer receipt view. Receipts in the sandbox are demonstrative and must not be presented as tax receipts.
- **Profile** holds pharmacy and account details, settings, and logout.

### Driver

Bottom navigation: Queue, Active trip, Chats, Profile.

- **Queue** shows available deliveries with pickup, destination, medicine summary, order state, and actions to accept or decline.
- **Active trip** shows the customer and pharmacy handoff details, delivery progress, and a map area. Use a map link or a labeled route placeholder until a map provider and location permissions are configured.
- **Chats** shows customer conversations attached to active deliveries.
- **Profile** holds driver details, completed delivery history, settings, and logout.
- Show delivery confirmation and its PIN status as proof of handoff. The PIN request message, 30-second request cooldown, and five-attempt/30-second temporary lockout are client-side demo behavior. Move the checks to an authenticated API before a real deployment. Keep financial receipts in the customer and pharmacist flows.

## Delivery sequence

The local role UI and domain flow are implemented; the isolated multi-device service work remains the next demo phase.

1. [x] **Local demo foundation.** Synthetic records, a shared browser state, role-specific actions, and reset affordance are in place. State sync is same-origin tabs only.
2. [ ] **Sandbox data boundary.** Provision an isolated demo environment, seeded accounts, API writes, and server-backed cross-device state.
3. [x] **Temporary role login.** Image 6-inspired demo-only role selector with public synthetic values and clear no-auth wording.
4. [x] **Shared visual system.** Shared role shell and navigation use current design tokens and common controls.
5. [x] **Customer navigation and home.** Five tabs, local content placeholders, and pharmacy-grouped medicine search.
6. [x] **Customer order flow.** Checkout review creates a local order and preserves prescription review status.
7. [x] **Pharmacist workflow.** Orders, prescription review, inventory, sales, and demo receipts.
8. [x] **Driver workflow.** Eligible queue, accept/decline, active trip, route link, chat, and PIN-gated delivery.
9. [x] **Local customer support UI.** Order history, local chat/profile, and user-entered reminder schedules; device notifications remain unimplemented.
10. [ ] **Separate-session verification.** Run customer→pharmacist→driver on three separate sessions/devices after API/auth/sandbox readiness.

## Acceptance checks

- [x] A reviewer can choose each local demo role without production authentication.
- [x] The customer can compare one medicine across multiple pharmacy offers.
- [x] Checkout creates a local order visible in pharmacist order/review views.
- [x] Driver delivery state requires pharmacist verification and an accepted ticket.
- [x] Delivery completion requires the order PIN.
- [x] Role navigation keeps each workspace's tabs separate.
- [ ] Cross-device status and order-scoped chats synchronize between authorized participants.
- [ ] Reset restores the same scoped scenario without affecting another environment.
- [x] The login and role shell fit a 390-pixel viewport with no horizontal overflow; keyboard/accessibility review remains open.
- [x] Unfinished service integrations are labeled as demo/local or unavailable.

## Status tracker

| Work item | Status | Evidence or next step |
|---|---|---|
| Save and index UI references | Done | `docs/ui-reference/1.png` through `8.png` |
| Record current UI and sandbox constraints | Done | Current baseline above and [`docs/sandbox-demo.md`](./docs/sandbox-demo.md) |
| Define local demo boundary | Done | Synthetic browser state, role chooser, same-origin tab sync; server isolation remains open |
| Temporary role login | Done | `DemoLogin.tsx`; public placeholder values, no authentication in demo mode. Live mode (Supabase env vars) adds real sign-in and register on the same screen |
| Customer UI | Done | Home, pharmacy search, local checkout, reminders, chats, profile and order history |
| Pharmacist UI | Done | Orders, prescription verification, inventory, sales receipt and profile |
| Driver UI | Done | PR #7 PIN check, ask-for-PIN local chat message, 30-second request cooldown, five-attempt/30-second UI lockout, queue and active trip; server enforcement remains planned |
| Build, types, behavior tests, browser walkthrough | Done | Workspace lint, build, four domain tests, same-origin pharmacist→customer tab update, and phone-width check; captures in `output/playwright/` |
| Three-role multi-device sandbox | Planned | Isolated API-backed state/auth, separate-session sync, scoped reset, end-to-end run |

## Source paths

- App shell and role switching: [`apps/web/src/App.tsx`](./apps/web/src/App.tsx)
- Customer PWA: [`apps/web/src/features/customer/CustomerPWA.tsx`](./apps/web/src/features/customer/CustomerPWA.tsx)
- Pharmacist PWA: [`apps/web/src/features/pharmacist/PharmacistPWA.tsx`](./apps/web/src/features/pharmacist/PharmacistPWA.tsx)
- Driver PWA: [`apps/web/src/features/driver/DriverPWA.tsx`](./apps/web/src/features/driver/DriverPWA.tsx)
- Shared demo state: [`apps/web/src/store/medisinaStore.tsx`](./apps/web/src/store/medisinaStore.tsx)
- Change impact routing: [`docs/system-map/effects/CONTEXT.md`](./docs/system-map/effects/CONTEXT.md)
- UI change workflow: [`docs/workflows/add-a-feature.md`](./docs/workflows/add-a-feature.md)
