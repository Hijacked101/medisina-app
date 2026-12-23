---
type: object
cluster: data
universe: live
review: inspected
reviewed-on: 2026-12-23
revision: 0010-backend-store
entity: supabase/migrations
implementation: Five migrations define app tables, role setup, API fields, driver declines, ping chat threads, and the private uploads bucket. The live project has not been provisioned or verified in this workspace.
---

# Supabase data

`supabase/migrations/` defines PostgreSQL and PostGIS tables, constraints, indexes, auth triggers, RLS policies, and private Storage. The API uses the service-role key for all business data. The web app does not access tables or Storage directly.

## Shape

- `0001_init.sql` defines users, pharmacies, medicines, inventory, pings, orders, chat messages, medication schedules, and audit logs.
- `0002_auth_link.sql` adds the user profile trigger for Supabase Auth.
- `0003_api_routes.sql` adds fields required by API routes, including pharmacy links, order delivery state, and reminder state.
- `0004_requested_role.sql` stores pharmacist and driver role requests for staff approval.
- `0005_backend_storage.sql` adds declined-driver IDs, a `ping_id` parent for ad-hoc chat threads, profile fields, and the private `medisina-uploads` bucket.
- `supabase/seed.sql` provides development records. It must only run against a development project. The client ships no sample data.
- `supabase/seed.sql` can be rerun to recreate its stable development records. Do not use it against production data.
- RLS is defense in depth. The service-role key bypasses RLS, so API handlers enforce ownership.
- Checked-in SQL is not an applied migration. The live database, Storage permissions, and API access checks remain unverified until a project is provisioned.

## Connected to

- **owns:** persisted records, constraints, auth profile creation, RLS, and private object storage.
- **owned-by:** product and privacy rules in the concept note and API authorization logic.
- **joins:** [`shared-contract.md`](./shared-contract.md) and [`api.md`](./api.md).
- **looks-like-but-is-not:** seed records do not enter the app unless an operator applies `supabase/seed.sql` to a development project.

## If you change this

Add a numbered migration. Update `packages/shared`, API routes, API specs, system-map cards, and the tracker. Do not edit an applied migration. Review object access and signed URL ownership when changing Storage.

## See

- Source: [`supabase/migrations/`](../../../supabase/migrations/), [`supabase/seed.sql`](../../../supabase/seed.sql), [`apps/api/src/lib/supabase.ts`](../../../apps/api/src/lib/supabase.ts)
- Decisions: [ADR-0003](../../adr/0003-supabase.md), [ADR-0010](../../adr/0010-api-single-store.md)
