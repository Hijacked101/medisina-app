# Workflow — Run the app

The app has two modes ([ADR-0009](../adr/0009-demo-and-live-modes.md)). **Demo mode** needs nothing. **Live mode** adds real sign-in against a Supabase project.

## Prerequisites
- Node 20.6+ (npm workspaces; the API dev script uses `tsx --env-file`)
- Demo mode: no cloud services
- Live mode: a Supabase project

## Demo mode
```bash
npm install            # repo root — links all workspaces
npm run dev:web        # → http://localhost:3000
npm run dev:api        # optional, separate terminal → :8787
```
- **Web:** you should see the demo role chooser (Customer / Pharmacist / Driver). It uses local state; no backend is needed.
- **API:** `curl http://localhost:8787/api/health` → `{"status":"ok","supabase":"not_configured",...}`.

## Live mode (local web + local API + Supabase)
1. **Create a Supabase project** (Singapore region for production).
2. **Apply the migrations in order**: `0001_init.sql`, `0002_auth_link.sql`, `0003_api_routes.sql`, `0004_requested_role.sql` (SQL editor or `supabase db push`). Later files alter earlier tables, so the order matters.
3. **API env** — `cp apps/api/.env.example apps/api/.env` and fill `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API). Optionally set `PORT` and `LOG_LEVEL`. The key bypasses RLS: keep it server-side only.
4. **Web env** — create `apps/web/.env` from `apps/web/.env.example` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Use the **anon** key only; every `VITE_` value ends up in the browser. Leave `VITE_API_URL` empty locally: Vite proxies `/api` to `localhost:8787` (`apps/web/vite.config.ts`). Set `VITE_AUTH_PER_TAB=true` to test several roles side by side (each tab keeps its own login).
5. **Supabase Auth settings** (dashboard → Authentication): for local testing turn off "Confirm email" (the default mail sender is heavily rate-limited), or create users with "Auto Confirm User". Set the Site URL and add `http://localhost:3000` to the Redirect URLs, otherwise confirmation links will not return to the app.
6. **Run both**: `npm run dev:api` and `npm run dev:web`. Restart each after changing its env file: Vite and the API only read env at startup.

## Test accounts
- **Customer:** register in the app (Account type: Customer), or create a user in the dashboard.
- **Botica:** insert one verified botica (columns from `0001_init.sql`):
  ```sql
  insert into pharmacies (name, address, location, fda_lto_number, pharmacist_prc_id, is_verified)
  values ('Test Botica', 'Sayre Hwy, Maramag', st_point(125.0069, 7.7616)::geography, 'LTO-TEST-001', 'PRC-TEST-001', true);
  ```
- **Pharmacist / driver:** register choosing that Account type. The account starts as a customer with a pending request ([ADR-0006](../adr/0006-role-requests-approved-by-staff.md)). Approve it in the SQL editor:
  ```sql
  update users
     set role = requested_role, requested_role = null,
         pharmacy_id = (select id from pharmacies where name = 'Test Botica')  -- pharmacist only; omit for a driver
   where email = 'their@email.com';
  ```
  Sign out and in again (or reload) to pick up the new role.

## Verify
- `curl http://localhost:8787/api/health` → `"supabase":"configured"`. That only proves the env vars are set.
- Sign in through the app. The tab title shows `<Role> | Medisina`, and the API log shows `GET /api/me 200`.
- From the browser console on `localhost:3000`, to call any route with your session:
  ```js
  const { api } = await import('/src/lib/api.ts');
  await api('/pharmacies/me');          // a pharmacist's botica
  ```
- A live login currently shows the authenticated profile and a not-connected message. The role screens and local demo records stay hidden until each area is wired (`Project Tracker.md` B8).

## Logging
Set `LOG_LEVEL` in `apps/api/.env` to `error`, `warn`, `info` (default), `verbose` or `debug`. What each level adds is documented in `apps/api/src/lib/logger.ts` and `apps/api/.env.example` ([ADR-0008](../adr/0008-request-logging-and-log-level.md)). `debug` logs request and response bodies, which can contain personal data: local use only. Every response carries an `x-request-id` header that matches the `[id]` on its log lines.

## Troubleshooting
| Symptom | Likely cause |
| :-- | :-- |
| `/api/health` says `not_configured` with a `.env` present | The API was started without `--env-file` (run `npm run dev:api`, not `tsx` directly), or the file is not at `apps/api/.env` |
| Web stays in demo mode | `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` missing, or Vite was not restarted |
| "Can't reach the Medisina server" | API not running, or `PORT` differs from the proxy target in `vite.config.ts` |
| `401 Invalid token` | Web and API point at different Supabase projects, or Supabase is unreachable (check the API log for a `network failure` line) |
| `403 NO_PHARMACY` on pharmacist routes | The account has no `pharmacy_id`, or its botica has `is_verified = false` |
| `404 NO_PROFILE` | The `users` row is missing: migration `0002` was not applied before the account was created |
| `500 DB_ERROR` with a column or relation error | A migration was not applied (see step 2) |
| Another tab switched role after you signed in | One browser profile shares one session; use `VITE_AUTH_PER_TAB=true` or separate profiles |

## Deploying (Vercel)
- **API project:** set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and optionally `LOG_LEVEL`.
- **Web project:** set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_API_URL` to the API's origin.
- Env changes apply only to new deployments: redeploy after changing them. Add the web origin to the Supabase Redirect URLs.

## Gates before you finish
```bash
npm run lint     # tsc across workspaces
npm run build    # web production build
```
Smoke-test all three role PWAs (Patient / Pharmacist / Rider) after structural changes, in demo mode and, when you touched auth, in live mode.
