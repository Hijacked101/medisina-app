---
type: object
cluster: data
universe: live
review: inspected
reviewed-on: 2026-12-21
revision: 0b35b0f+uncommitted
entity: supabase/migrations
implementation: Four migrations exist (0001-0004). Provisioning a live Supabase project is not confirmed in this workspace; the trigger logic in 0002/0004 was tested in an in-process Postgres, the rest is untested SQL.
---

# Supabase Data

`supabase/migrations/` defines the PostgreSQL/PostGIS tables, constraints, indexes, auth trigger, and RLS policies. Apply them in order.

## Why this shape

SQL is the persistence source of truth for relational constraints and RLS. The API is the write boundary and uses the service-role key, which bypasses RLS, so ownership is enforced in the API ([ADR-0007](../../adr/0007-api-ownership-and-order-rules.md)). The shared Zod schema is maintained separately.

## Shape

- `0001_init.sql` defines users, pharmacies, medicines, inventory, pings, orders, chats, medication schedules, and audit logs (`supabase/migrations/0001_init.sql:16-116`). RLS is enabled on all of them with select-only policies (`:118-140`). There is no insert or update policy on `users`, so a browser client cannot change its own role.
- `0002_auth_link.sql` makes `medicines.dosage_strength` and `form` nullable and adds the `handle_new_user` trigger, which creates a `users` row when a Supabase Auth user is created (`supabase/migrations/0002_auth_link.sql`).
- `0003_api_routes.sql` adds what the routes need: `users.pharmacy_id`, generated `pharmacies.lat`/`lng`, `pharmacies.sms_fallback_active`, `stock_pings.user_id`, order columns (`inventory_id`, `quantity`, `senior_discount`, `reject_reason`, `pin_attempts`, `pin_locked_until`), reminder `status`/`snoozed_until`, indexes, and an own-pings select policy (`supabase/migrations/0003_api_routes.sql:7-49`). The generated `lat`/`lng` expressions are untested; if Postgres rejects them, replace with a view or plain columns.
- `0004_requested_role.sql` adds `users.requested_role` (only `pharmacist` or `driver`) and replaces the trigger so signup metadata can only request those roles (`supabase/migrations/0004_requested_role.sql:13-29`). The approval SQL is in its header ([ADR-0006](../../adr/0006-role-requests-approved-by-staff.md)).
- The API client uses the service-role key (`apps/api/src/lib/supabase.ts:68`); service-role calls bypass RLS. Do not claim these policies enforce authorization for API writes.
- Realtime would need RLS policies for the other participants of a row (for example, pharmacists reading their botica's orders). Those policies do not exist.

## Connected to

- **owns:** relational tables, constraints, indexes, the auth-link trigger, and database RLS policies.
- **owned-by:** product records and privacy constraints in the concept note and architecture ADRs.
- **joins:** `shared-contract.md` through manually mirrored columns; `api.md` through server-side queries.
- **looks-like-but-is-not:** checked-in SQL is not an applied migration, live database, or proof that production access controls work.

## If you change this

- **Hits:** API reads/writes, shared record/request shapes, RLS review, the trigger, and tracker provisioning status. Add a new numbered migration; never edit an applied one.
- **Does not hit:** generated TypeScript types; the repo has no SQL-to-Zod generator.

## Surfaces

| Surface | Role |
|---|---|
| `apps/api` | Server-side persistence caller |
| Supabase Auth | Creates `auth.users`; the trigger mirrors each into `public.users` |
| Supabase project | Not confirmed provisioned in this workspace |
| Web PWA | Signs in through Supabase Auth; no direct table access |

## See

- Source: [`supabase/migrations/`](../../../supabase/migrations/), [`apps/api/src/lib/supabase.ts`](../../../apps/api/src/lib/supabase.ts)
- Decisions: [`ADR-0003`](../../adr/0003-supabase.md), [`ADR-0006`](../../adr/0006-role-requests-approved-by-staff.md), [`ADR-0007`](../../adr/0007-api-ownership-and-order-rules.md)
