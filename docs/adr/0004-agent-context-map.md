# ADR-0004: Model-agnostic ICM context map

**Status:** Accepted
**Date:** 2026-12-18

## Context

The project already has a useful monorepo boundary (`apps/web`, `apps/api`, `packages/shared`, and `supabase`), but agent guidance, product context, target architecture, current status, and execution workflow were spread across several root and `docs/` files. The root `AGENTS.md` also carried both routing and detailed rules. That made agents load too much context and made it easy to mistake planned integrations for working paths.

The repository needs to remain understandable when a contributor changes model or coding tool. ICM's System Map fits an editable codebase: small catalogs route into object cards, real process cards, and a change-impact index. The application itself is not a sequential content pipeline, so code folders should not be renamed as numbered stages.

## Decision

- Keep the current application, API, shared-contract, and database paths.
- Make `AGENTS.md` the canonical short entry and `CONTEXT.md` the model-agnostic task/source router.
- Add thin Claude, Gemini, and GitHub Copilot pointers to the same canonical entry.
- Add `docs/system-map/` as an index of current code areas, implemented or partial flows, and first-order change impact. Cards link to code and existing docs; they do not copy full specifications.
- Keep product intent in `Medisina concept note.md`, feature status in `Project Tracker.md`, target architecture in `docs/architecture.md`, and design rationale in ADRs.
- Use `pstack:poteto-mode` when the host supports the project skill; plain Markdown workflows remain usable in any agent that can read repository files.

## Why

This preserves existing boundaries and external paths while making context load selective. It records both the implemented path and the gaps so an agent does not infer live behavior from the target diagram. Vendor-specific files remain one-line pointers, avoiding competing instruction copies.

## Consequences

- New top-level modules and changed cross-layer flows need a map card or an update to an existing card.
- Map cards must cite source paths and distinguish current code from target design; source code wins when they diverge.
- The workspace root currently has no Git revision. Cards record the inspected workspace date and explicitly do not claim commit-level verification until the root is versioned.
- This decision changes agent documentation and routing only; it does not change runtime code or the domain architecture.
