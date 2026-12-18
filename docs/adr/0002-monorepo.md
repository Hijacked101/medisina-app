# ADR-0002: Monorepo with apps/ and packages/

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
The project began as a single folder (`Medisina-App`) holding the web app, with plans for a backend, shared types, and extensive documentation. Keeping everything flat would force ad-hoc import paths and duplicate contracts.

## Decision
Restructure into an npm-workspaces monorepo:

```
apps/web      — React PWA
apps/api      — Hono API
packages/shared — zod schemas (the contract)
packages/config — shared tsconfig
docs/         — architecture, glossary, ADRs, workflows
supabase/     — SQL migrations
```

## Why
- **Intent-named folders** let a fresh agent locate code by purpose, not by framework guesswork.
- **`packages/shared`** makes the client⇄API contract a first-class artifact — one edit, every caller flagged by TypeScript.
- **Workspace scripts** (`npm run lint`, `npm run dev:web|api`) give uniform gates for agents to self-verify.
- **Docs and migrations live beside the code** they describe, so context doesn't drift from implementation.

## Consequences
- One-time migration: `Medisina-App/` → `apps/web/`, import paths updated.
- Requires `npm install` at the root to link workspaces.
- Future packages (e.g. `packages/ui`, `packages/config`) can be added without re-shaping the repo.
