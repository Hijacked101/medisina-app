# ADR-0006: Pharmacist and driver sign-up is a request that staff approve

- **Status:** Proposed — implemented in code; pending team review
- **Date:** 2026-12-21

## Context
The register screen has an Account type dropdown (Customer, Pharmacist, Driver). A pharmacist can verify prescriptions and see a botica's orders, so letting the signup form set the role directly would let anyone register as one.

## Decision
- Self-signup always creates a `customer`. The dropdown choice is saved as `users.requested_role` (`supabase/migrations/0004_requested_role.sql`). The signup trigger accepts only `pharmacist` or `driver`. Anything else in the signup metadata (such as `admin` or a `role` field) is ignored, and a check constraint blocks other values.
- RLS has no insert or update policy on `users`, so a browser client cannot change its own `role`. Only the trigger or an operator with SQL access can.
- Staff approve a request in the SQL editor (the snippet is at the top of `0004_requested_role.sql`): copy `requested_role` into `role`, clear it, and set `pharmacy_id` for a pharmacist.
- Until approved, the account works as a customer and the app shows a "pending approval" banner.

## Why
The role gates real capabilities, and FDA Advisory 2019-154 puts the licensing check (FDA LTO, PRC ID) outside any self-service form. A request keeps registration open for patients without opening a privilege escalation.

## Consequences
- Approval is manual SQL until an admin screen exists.
- The form does not yet collect a PRC ID, LTO number, or botica name, so the approver verifies those outside the app.
- A pharmacist also needs a verified `pharmacies` row linked through `users.pharmacy_id` (see [ADR-0005](./0005-supabase-auth-server-decides-role.md)).
