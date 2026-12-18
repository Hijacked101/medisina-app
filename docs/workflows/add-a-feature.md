# Workflow — Add a feature

Follow this order so the contract stays consistent and a fresh agent can trace the change end-to-end.

Before editing, use [`docs/system-map/effects/CONTEXT.md`](../system-map/effects/CONTEXT.md) to choose the relevant code cards. Read only those cards and their cited source paths; they distinguish implemented flows from target architecture.

## 1. Contract first (`packages/shared/src/schemas.ts`)
Define or extend the zod schema for the record and/or request payload. Export the inferred type.

## 2. Data (`supabase/migrations/`)
If it needs storage, add/extend a table in a **new** migration file (`0002_*.sql`). Never edit an applied migration. Enable RLS + policy.

## 3. API (`apps/api/src/routes/`)
Add a route that:
1. `requireAuth` (all) + `requireRole(...)` if role-gated
2. `safeParse` the body with the shared schema → 400 on failure
3. acts via `requireSupabase()`
4. `c.set('auditRecordId', row.id)` before returning

Copy `routes/stock.ts` as the reference pattern.

## 4. Web (`apps/web/src/features/<role>/`)
- Put UI in the owning feature folder. Don't cross-import between features — shared bits go in `features/shared/`.
- Fetch through the API (auth header from Supabase session). Keep the `useMedisina()` surface stable while the store migrates off localStorage.
- Use Tailwind M3 tokens only; Material Symbols for icons.

## 5. Verify
```bash
npm run lint && npm run build
```
Smoke the affected role PWA.

## 6. Record status
- Update the feature's row in `Project Tracker.md`.
- If the change made a structural decision, add `docs/adr/00XX-*.md`.
- If it changed system shape, update `docs/architecture.md`.
