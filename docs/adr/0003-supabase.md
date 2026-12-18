# ADR-0003: Supabase (Postgres + RLS) as the managed data platform

- **Status:** Accepted
- **Date:** 2026-12-18

## Context
Phase 1 needs auth, a relational store with geospatial queries (nearest *botica*), file storage for *reseta*/inventory photos, realtime chat, and push — on a grant budget with a small team.

## Decision
Use **Supabase** for Postgres (+ PostGIS), Auth, Storage, Realtime, and RLS. The Hono API uses the service-role client; the browser uses anon-key + RLS for any direct reads. Schema is versioned in `supabase/migrations/`.

## Why
- **One managed platform** covers every Phase-1 data need without assembling separate vendors.
- **PostGIS** directly serves the nearest-*botica* requirement.
- **RLS** provides defence-in-depth behind the API (RA 10173).
- **SQL-first, cloud-later:** migrations are written and reviewable now; a cloud project is provisioned only when credentials exist.

## Consequences
- Requires `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY` for live routes; API degrades gracefully (health reports `not_configured`) until then.
- Vendor coupling is contained behind `apps/api/src/lib/supabase.ts`.
- Realtime/Push wiring is a later milestone — tracked in `Project Tracker.md`.
