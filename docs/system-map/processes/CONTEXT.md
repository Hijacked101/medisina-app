# Processes — Real Flows

This shelf describes code paths that are registered or repository workflows that contributors actually follow. A route's existence is not evidence of a complete UI-to-database flow.

## Cards

- [`feature-change.md`](./feature-change.md) — the documented contract → data → API → web → verify sequence.
- [`sign-in-and-role.md`](./sign-in-and-role.md) — Supabase sign-in and register, `/api/me`, role gating, and pharmacist/driver role requests; connected in code, not run against a live project.
- [`stock-publish.md`](./stock-publish.md) — API stock read, publish, adjust, and ping/respond routes; no PWA caller and no live-database check yet.
- [`order-create-verify.md`](./order-create-verify.md) — API order lifecycle (create, verify, rider accept, delivery steps with PIN); no PWA caller and no live-database check yet.

Update a process card when route ownership, sequencing, input/output, or its check changes. Do not add cards for planned flows with no source path.
