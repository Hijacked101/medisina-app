---
type: process
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: unversioned-workspace
implementation: contributor workflow documented in docs/workflows/add-a-feature.md
consumes:
  - ../objects/shared-contract.md
  - ../objects/api.md
  - ../objects/supabase-data.md
produces:
  - ../objects/web-pwa.md
---

# Feature Change

A feature change moves from shared contract and data constraints through the API and role UI, then ends with verification and status updates.

## Input → Movement → Output

Input: a product requirement and the impact cards from `../effects/CONTEXT.md`. Movement: define the shared shape, add a migration if persistence changes, implement the API boundary, then implement the owning web feature. Output: a focused change with checks run and the tracker/ADR updated where needed.

## Why this shape

The order preserves one contract and one server write path. It prevents a UI-only change from being mistaken for an end-to-end backend feature.

## Steps

1. Read the relevant object/process cards and confirm current status in `Project Tracker.md`.
2. Update `packages/shared/src/schemas.ts` first when the API payload or shared domain shape changes (`docs/workflows/add-a-feature.md:5-6`).
3. Add a new SQL migration for persisted changes; enable and review RLS (`docs/workflows/add-a-feature.md:8-10`).
4. Add API validation, authentication, authorization, business logic, and audit behavior (`docs/workflows/add-a-feature.md:11-18`).
5. Implement the owning role feature and keep cross-role UI shared through `features/shared/` (`docs/workflows/add-a-feature.md:20-24`).
6. Run the documented type/build gates, smoke the affected surface, then update status and architecture records (`docs/workflows/add-a-feature.md:25-35`).

## If you change this

- **Hits:** shared schemas, relevant migration/API/UI surfaces, `Project Tracker.md`, and an ADR when a system boundary changes.
- **Does not hit:** unrelated role features unless they consume the changed contract.

## Surfaces

| Surface | Role |
|---|---|
| Product owner | Defines outcome and acceptance check |
| Contributor/agent | Follows the workflow and records evidence |
| CI and local commands | Type/build checks; browser smoke check for affected UI |

## See

- Objects: [`shared-contract.md`](../objects/shared-contract.md), [`api.md`](../objects/api.md), [`web-pwa.md`](../objects/web-pwa.md), [`supabase-data.md`](../objects/supabase-data.md)
- Source: [`docs/workflows/add-a-feature.md`](../../workflows/add-a-feature.md)
