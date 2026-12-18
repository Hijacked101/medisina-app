---
type: object
cluster: contracts
universe: live
review: inspected
reviewed-on: 2026-12-18
revision: unversioned-workspace
entity: packages/shared/src/schemas.ts
implementation: Zod request and domain schemas consumed by the API; update web callers as integration is added.
---

# Shared Contract

`packages/shared/src/schemas.ts` is the typed Zod boundary for user roles, domain records, and API request/response shapes.

## Why this shape

A shared schema gives TypeScript one source for validating incoming JSON and describing cross-app data. SQL is maintained separately, so schema-to-database parity still requires an explicit check.

## Shape

- Roles, order states, delivery steps, channels, stock, ping, and reminder enums start at `packages/shared/src/schemas.ts:14-40`.
- Core domain records begin at `packages/shared/src/schemas.ts:44`.
- Request schemas include stock publish, order create/verify, chat, and reminder actions (`packages/shared/src/schemas.ts:137-189`).
- API routes import these schemas; the SQL migration is not generated from them.

## Connected to

- **owns:** shared TypeScript/Zod payload and record shapes.
- **owned-by:** domain and product rules in the concept note and ADRs.
- **joins:** `api.md` for validation; `supabase-data.md` for manually mirrored persistence.
- **looks-like-but-is-not:** a Zod schema alone does not make a web flow call the API or guarantee SQL parity.

## If you change this

- **Hits:** API validation, web types/callers, and corresponding SQL fields when persistence changes.
- **Does not hit:** SQL migrations automatically; update and inspect them separately.

## Surfaces

| Surface | Role |
|---|---|
| `apps/api` | Parses request payloads |
| `apps/web` | Imports shared types as client integration grows |
| Supabase SQL | Manually mirrors persisted entities and constraints |

## See

- Source: [`packages/shared/src/schemas.ts`](../../../packages/shared/src/schemas.ts), [`packages/shared/src/index.ts`](../../../packages/shared/src/index.ts)
- Database counterpart: [`supabase-data.md`](./supabase-data.md)
