---
type: object
cluster: data
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: unversioned-workspace
entity: supabase/migrations/0001_init.sql
implementation: Initial SQL schema and RLS policies exist; a live Supabase project has not been provisioned.
---

# Supabase Data

`supabase/migrations/0001_init.sql` defines the initial PostgreSQL/PostGIS tables, constraints, indexes, and RLS policies.

## Why this shape

SQL is the persistence source of truth for relational constraints and RLS. The API is the intended write boundary; the shared Zod schema is maintained separately.

## Shape

- The migration defines users, pharmacies, medicines, inventory, pings, orders, chats, medication schedules, and audit logs (`supabase/migrations/0001_init.sql:16-116`).
- RLS is enabled on these tables and policies are declared at `supabase/migrations/0001_init.sql:118-140`.
- No live Supabase project is configured, per `Project Tracker.md` B7.
- The API client uses the service-role key (`apps/api/src/lib/supabase.ts:5-15`); service-role calls bypass RLS. Do not claim these policies enforce authorization for API service-role writes.

## Connected to

- **owns:** relational tables, constraints, indexes, and database RLS policies.
- **owned-by:** product records and privacy constraints in the concept note and architecture ADRs.
- **joins:** `shared-contract.md` through manually mirrored columns; `api.md` through server-side queries.
- **looks-like-but-is-not:** checked-in SQL is not an applied migration, live database, or proof that production access controls work.

## If you change this

- **Hits:** API reads/writes, shared record/request shapes, RLS review, and tracker provisioning status.
- **Does not hit:** generated TypeScript types; the repo has no SQL-to-Zod generator.

## Surfaces

| Surface | Role |
|---|---|
| `apps/api` | Intended server-side persistence caller |
| Supabase project | Not provisioned in this workspace |
| Web PWA | Currently local demo state; no direct database access |

## See

- Source: [`supabase/migrations/0001_init.sql`](../../../supabase/migrations/0001_init.sql), [`apps/api/src/lib/supabase.ts`](../../../apps/api/src/lib/supabase.ts)
- Decision: [`docs/adr/0003-supabase.md`](../../adr/0003-supabase.md)
