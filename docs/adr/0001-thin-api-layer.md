# ADR-0001: Thin API layer instead of direct Supabase from the client

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
The original concept note specified a Supabase/PostgreSQL backend called directly from the client. Business rules (FDA compliance, Rx verification, pricing/discounts, audit logging) would then live scattered across Postgres RLS policies and client code.

## Decision
Introduce a thin **Hono** API (`apps/api`) between the PWAs and Supabase. All writes pass through it. The client keeps read-model access but never performs mutations or business logic itself.

## Why
- **Single choke point** for validation (zod), authorization (JWT → role), and RA 10173 audit logging.
- **Business rules are testable TypeScript**, not RLS policy strings that are hard to read or evolve.
- **Contract-first:** `packages/shared` zod schemas give compile-time agreement between web and api — a fresh agent sees the exact boundary.
- **Swap-able data layer:** Supabase can be re-pointed or replaced behind the API without touching components.

## Consequences
- One more process to run in dev (`npm run dev:api`).
- Slightly higher latency than direct queries (acceptable for provincial mobile use; the heavy wins are correctness and auditability).
- RLS remains enabled as defence-in-depth, but is no longer the primary enforcement layer.
