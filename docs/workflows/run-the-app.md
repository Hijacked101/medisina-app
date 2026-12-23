# Run the app

The role chooser is temporary sign-in scaffolding ([ADR-0009](../adr/0009-demo-and-live-modes.md)). Business data always comes from the API. Without a configured backend, lists remain empty and the app shows an error.

## Prerequisites

- Node.js 20.6 or later.
- A Supabase project for live use.
- A separate development Supabase project for seeded records.

## Start without a backend

From the repository root, install dependencies and start the web app:

```powershell
npm.cmd install
npm.cmd run dev:web
```

Open `http://localhost:3000` and choose a role. The chooser does not create a user or authenticate API requests. Lists stay empty and each role workspace reports that the backend is not configured. The client has no sample data.

To start the API in a second terminal, run `npm.cmd run dev:api`. Check `http://localhost:8787/api/health`. The response reports `supabase: not_configured` until the API environment is set.

## Connect a development Supabase project

1. Create a development project in Supabase.
2. Apply `0001_init.sql` through `0005_backend_storage.sql` in order. Use the SQL editor or `supabase db push`.
3. Run `supabase/seed.sql` in this development project. The script replaces its named records and creates three test accounts with password `medisina-dev-123`, boticas, stock, orders, pings, reminders, and a chat thread. Never run this script against production data.
4. Copy `apps/api/.env.example` to `apps/api/.env`. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` from Supabase Project Settings. Keep the service-role key on the server. Set `ALLOWED_ORIGINS` to a comma-separated list of browser origins. For local Vite proxy use, leave it empty.
5. Copy `apps/web/.env.example` to `apps/web/.env`. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Use only the anon key in the web app. Leave `VITE_API_URL` empty locally because Vite proxies `/api` to `localhost:8787`.
6. In Supabase Authentication settings, add `http://localhost:3000` to Redirect URLs. For local tests, turn off email confirmation or enable auto-confirm for test accounts.
7. Start the API and web app in separate terminals. Restart both after changing environment files.

Use these seeded accounts to exercise each role:

| Role | Email | Password |
|---|---|---|
| Customer | `customer@medisina.dev` | `medisina-dev-123` |
| Pharmacist | `pharmacist@medisina.dev` | `medisina-dev-123` |
| Driver | `driver@medisina.dev` | `medisina-dev-123` |

The seed script approves the pharmacist and driver accounts for its development botica. For accounts created through registration, staff must approve pharmacist or driver requests by updating `users.role` ([ADR-0006](../adr/0006-role-requests-approved-by-staff.md)).

## Deploy to Vercel

Create two Vercel projects from the repository. Set the root directory for each project:

| Project | Root directory | Framework | Environment variables |
|---|---|---|---|
| API | `apps/api` | Hono, detected from the default export in `src/index.ts` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ALLOWED_ORIGINS`, `LOG_LEVEL` |
| Web | `apps/web` | Vite | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL` |

Hono's Vercel guide supports zero-configuration setup when `src/index.ts` exports the Hono app as the default export. `apps/api/src/index.ts` already does this, so no API `vercel.json` is required. In the API project settings, enable **Include source files outside of the Root Directory** so the build can read the root npm workspace and `packages/shared` ([Vercel monorepo docs](https://vercel.com/docs/monorepos/monorepo-faq#are-shared-packages-supported)). Set `VITE_API_URL` to the API project's origin, without a trailing `/api`. Set `ALLOWED_ORIGINS` to the web project's full origin, such as `https://medisina-web.vercel.app`.

Apply migrations `0001` through `0005` to the production Supabase project. Do not run `supabase/seed.sql` in production. Add the web origin to Supabase Authentication Redirect URLs. Redeploy after changing Vercel environment values. See the [Hono Vercel deployment guide](https://hono.dev/docs/getting-started/vercel).

Vercel and live Supabase behavior have not been verified in this workspace because no Supabase project is provisioned.

## Verify the setup

- Open `http://localhost:8787/api/health`; a configured API reports `supabase: configured`. This checks environment presence, not database connectivity.
- Sign in through the web app. Confirm that the API logs `GET /api/me` with status `200`.
- Confirm that seeded lists load from the development API. Chat messages load when you open a thread.
- In the browser console, call an authenticated route with the API client:

```js
const { api } = await import('/src/lib/api.ts');
await api('/pharmacies/me');
```

## Logging

Set `LOG_LEVEL` in `apps/api/.env` to `error`, `warn`, `info`, `verbose`, or `debug`. `debug` logs request and response bodies, which can contain personal data. Use it only for local development. Every response includes an `x-request-id` header that matches the API log entry.

## Troubleshoot

| Symptom | Likely cause |
|---|---|
| `/api/health` reports `not_configured` | The API did not load `apps/api/.env`, or a required Supabase value is empty. Start it with `npm run dev:api`. |
| Web stays at the role chooser | `VITE_SUPABASE_URL` or `VITE_SUPABASE_ANON_KEY` is missing, or Vite needs a restart. |
| "Backend not configured" | The API environment has no Supabase URL or service-role key. |
| "Can't reach the Medisina server" | The API is not running, or its port differs from the Vite proxy target. |
| Browser reports a CORS error after deployment | Add the exact web origin to the API's `ALLOWED_ORIGINS`. |
| `401 Invalid token` | Web and API use different Supabase projects, or the project is unreachable. |
| `403 NO_PHARMACY` | The account has no `pharmacy_id`, or its botica is not verified. |
| `404 NO_PROFILE` | Migration `0002_auth_link.sql` was not applied before the account was created. |
| `500 DB_ERROR` names a missing column or relation | Apply the missing migration. |

## Run the project gates

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd test --workspace=@medisina/web
```
