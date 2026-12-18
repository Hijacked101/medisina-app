# Medisina

Web-based healthcare access platform (PWA) for the Sayre Highway corridor in Bukidnon, Philippines — connecting patients, FDA-licensed independent *boticas*, delivery riders, and hospitals.

**Product goal:** reduce fragmented medicine stock visibility ("pharmacy hopping") and post-purchase dosing confusion through real-time stock checks, pre-ordering, Picture-to-Stock inventory entry, role-separated chats, and offline pill reminders.

**Current build:** the web PWA still runs on demo/local state. The Hono API and initial SQL/RLS migration are checked in, but the web store is not connected to a live Supabase project. Use the tracker and system map for as-built status.

## Structure

| Path | What |
| :-- | :-- |
| [`AGENTS.md`](./AGENTS.md) | Entry point for AI agents — read this first |
| [`CONTEXT.md`](./CONTEXT.md) | Cross-agent context router and sources of truth |
| [`Medisina concept note.md`](./Medisina%20concept%20note.md) | Product context hub: goal, scope, roadmap, rules |
| [`Project Tracker.md`](./Project%20Tracker.md) | Live phase/feature status |
| [`docs/system-map/`](./docs/system-map/AGENTS.md) | ICM system map: code areas, real flows, and change impact |
| [`.agents/skills/pstack/`](./.agents/skills/pstack/SKILL.md) | Pstack engineering workflows for supported agents |
| [`docs/`](./docs/) | Architecture, glossary, ADRs, workflows |
| [`apps/web/`](./apps/web/) | React + TS + Vite PWA (customer / pharmacist / driver) |
| [`apps/api/`](./apps/api/) | Hono thin API (auth, validation, audit, business rules) |
| [`packages/shared/`](./packages/shared/) | Zod schemas — the client ⇄ API contract |
| [`supabase/migrations/`](./supabase/migrations/) | SQL schema + RLS |

## Quick start

```bash
npm install          # root, uses workspaces
npm run dev:web      # → http://localhost:3000
npm run dev:api      # → :8787 (boots without Supabase; /health reports state)
npm run lint         # tsc across workspaces — run before finishing
```

The web app runs on demo state out of the box. To wire a live backend, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `apps/api/.env` (see `apps/api/.env.example`) and apply `supabase/migrations/`.

## Docs

- [Architecture](./docs/architecture.md) — system design, diagrams, request lifecycle
- [Glossary](./docs/glossary.md) — domain terms (*botica*, *reseta*, PNDF, …)
- [ADRs](./docs/adr/) — why the system is shaped this way
- [Workflows](./docs/workflows/) — how to run and how to add a feature
- [Agent context](./CONTEXT.md) — task-based reading routes for different AI tools
- [1.2 Pharmacist Interface REST API Specification](./docs/pharmacist-api-spec.md) — language-agnostic REST contract & attributes
