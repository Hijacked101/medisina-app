# ADR-0009: One web build with live sign-in and a role chooser

- **Status:** Accepted, amended by [ADR-0010](0010-api-single-store.md)
- **Date:** 2026-12-21

## Context
The app needs real Supabase sign-in when credentials are configured. Developers also need to open each role workspace when no project is available. The role chooser must not imply that demo identities or business data exist.

## Decision
- The mode is chosen by configuration, not a build flag. If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set, the app enables Supabase sign-in and gets the role from `/api/me`. Otherwise, it shows a role chooser for navigation. The chooser does not authenticate or provide sample records. API-backed lists stay empty and show a backend configuration error. See `apps/web/src/lib/supabase.ts` (`isLive`).
- The login screen component keeps its original name (`DemoLogin`) and serves both modes.
- In local development Vite proxies `/api` to the API, so the browser calls it same-origin and CORS is not involved. In production, `VITE_API_URL` is the API's origin.

## Why
One build supports both local role navigation and real sign-in without a second build or branch.

## Consequences
- The role chooser cannot create orders or other records. Business data always uses the API ([ADR-0010](0010-api-single-store.md)).
- Live mode needs a configured API and Supabase project. The role chooser can open without them, but lists remain empty and requests show an error.
- Env changes need a Vite restart (and a new deployment on Vercel).
