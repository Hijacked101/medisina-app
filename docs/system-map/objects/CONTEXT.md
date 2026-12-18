# Objects — Code Areas

One card per major implementation boundary. Cards route to source; they do not duplicate the system design.

## Cards

- [`web-pwa.md`](./web-pwa.md) — role interfaces, PWA shell, and demo/local state.
- [`api.md`](./api.md) — Hono routes, auth, audit, and Supabase server client.
- [`shared-contract.md`](./shared-contract.md) — Zod types shared across apps.
- [`supabase-data.md`](./supabase-data.md) — SQL schema, RLS policies, and live-project boundary.

When a new top-level app or shared package is added, add a card only if it forms a durable change boundary. Do not create cards for every file.
