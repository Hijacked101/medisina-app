# Workflow — Run the app

## Prerequisites
- Node 20+ (npm workspaces)
- No cloud services required for local dev

## Steps
```bash
# 1. Install (from repo root — links all workspaces)
npm install

# 2. Web PWA → http://localhost:3000
npm run dev:web

# 3. API (separate terminal) → :8787
npm run dev:api
```

## Verify
- **Web:** open the URL; you should see the 3-up Patient/Pharmacist/Rider demo. Uses demo/local state — no backend needed.
- **API:** `curl http://localhost:8787/api/health` →
  `{"status":"ok","supabase":"not_configured",...}` when no backend is wired.

## Wiring a live backend (staging)
1. Create a Supabase project.
2. Apply `supabase/migrations/0001_init.sql` (SQL editor or `supabase db push`).
3. `cp apps/api/.env.example apps/api/.env` and fill `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.
4. Restart the API; `/health` should report `supabase: configured`.

## Gates before you finish
```bash
npm run lint     # tsc across workspaces
npm run build    # web production build
```
Smoke-test all three role PWAs (Patient / Pharmacist / Rider) after structural changes.
