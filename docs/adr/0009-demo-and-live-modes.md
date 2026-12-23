# ADR-0009: One web build with demo and live modes

- **Status:** Proposed — implemented in code; pending team review
- **Date:** 2026-12-21

## Context
The web app was built on local demo state and is still being moved onto the API one area at a time (`Project Tracker.md` B8). The team still needs the offline demo and a way to test real sign-in.

## Decision
- The mode is chosen by configuration, not a build flag. If `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are both set, the app is in **live mode** (Supabase sign-in, role from `/api/me`). Otherwise it is in **demo mode** (the role chooser with public placeholder credentials). See `apps/web/src/lib/supabase.ts` (`isLive`).
- The login screen component keeps its original name (`DemoLogin`) and serves both modes.
- The local demo store mounts only in demo mode. Live mode shows the authenticated profile and a not-connected message until that role's screens call the API.
- In local development Vite proxies `/api` to the API, so the browser calls it same-origin and CORS is not involved. In production, `VITE_API_URL` is the API's origin.

## Why
It keeps the offline demo working for presentations and lets the team test real auth without a second build or branch.

## Consequences
- **A live login does not mean live data.** Until each area is wired, live mode shows no role workspace or demo records. Only sign-in, `/api/me`, and role gating are active.
- Demo records remain in the browser's localStorage for demo mode, but live mode does not load, write, or sync them.
- Two code paths to maintain. Remove demo mode once every area is live.
- Env changes need a Vite restart (and a new deployment on Vercel).
