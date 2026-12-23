# Medisina web app

The customer, pharmacist, and driver PWAs live here. Use the monorepo root for setup and commands.

### Windows (PowerShell)

```powershell
npm.cmd install
npm.cmd run dev:web
```

### macOS / Linux

```bash
npm install
npm run dev:web
```

The app runs in **demo mode** by default. Setting `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `apps/web/.env` switches it to **live mode** (real Supabase sign-in and registration, with all lists loaded from the API — demo mode shows empty lists and a "Backend not configured" banner). Copy `.env.example` for the variable list. Vite proxies `/api` to the API on port 8787, so leave `VITE_API_URL` empty locally. Restart `dev:web` after changing env values.

Read the root [`CONTEXT.md`](../../CONTEXT.md) for project routing. See [`docs/workflows/run-the-app.md`](../../docs/workflows/run-the-app.md) for API setup, test accounts, and verification commands.