# Change Impact — Start Here

Use this table to select cards before editing. It records first-order impact only; each card names adjacent areas that do not change automatically.

| If you are changing… | Read these cards and sources |
|---|---|
| Customer/pharmacist/driver UI, mobile layout, offline behavior | [`web-pwa.md`](../objects/web-pwa.md), [`feature-change.md`](../processes/feature-change.md), `apps/web/readme.md` |
| A request payload, role, enum, or shared record | [`shared-contract.md`](../objects/shared-contract.md), then [`api.md`](../objects/api.md) and [`supabase-data.md`](../objects/supabase-data.md) if persisted |
| Stock search, publish, freshness, or ping | [`stock-publish.md`](../processes/stock-publish.md), [`web-pwa.md`](../objects/web-pwa.md), [`shared-contract.md`](../objects/shared-contract.md), [`supabase-data.md`](../objects/supabase-data.md) |
| Pre-order, prescription verification, or dispatch | [`order-create-verify.md`](../processes/order-create-verify.md), [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md), product safety rules in `Medisina concept note.md` |
| Sign-in, registration, roles, or role requests | [`sign-in-and-role.md`](../processes/sign-in-and-role.md), [`web-pwa.md`](../objects/web-pwa.md), [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md), `docs/adr/0005-supabase-auth-server-decides-role.md`, `docs/adr/0006-role-requests-approved-by-staff.md` |
| Authorization, ownership checks, audit, or sensitive data access | [`api.md`](../objects/api.md), [`supabase-data.md`](../objects/supabase-data.md), `docs/adr/0001-thin-api-layer.md`, `docs/adr/0003-supabase.md`, `docs/adr/0007-api-ownership-and-order-rules.md` |
| API logging, `LOG_LEVEL`, or request ids | [`api.md`](../objects/api.md), `apps/api/src/lib/logger.ts`, `docs/adr/0008-request-logging-and-log-level.md` |
| SQL tables, constraints, or RLS | [`supabase-data.md`](../objects/supabase-data.md), [`shared-contract.md`](../objects/shared-contract.md), `docs/adr/0003-supabase.md` |
| A new product requirement or compliance rule | `Medisina concept note.md`, [`feature-change.md`](../processes/feature-change.md), relevant object cards, then `Project Tracker.md` |
| Repo/agent instructions or a new top-level module | This map's [`AGENTS.md`](../AGENTS.md), [`schema.md`](../_meta/schema.md), `docs/adr/0004-agent-context-map.md`, root `AGENTS.md` and provider pointers |

Do not assume adjacent layers are connected just because they share a concept name. The web app signs in through Supabase and calls `/api/me`, but its data store is still local; the other API routes and the SQL are separate until an actual call path and database check prove otherwise.
