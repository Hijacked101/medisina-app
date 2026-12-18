# Processes — Real Flows

This shelf describes code paths that are registered or repository workflows that contributors actually follow. A route's existence is not evidence of a complete UI-to-database flow.

## Cards

- [`feature-change.md`](./feature-change.md) — the documented contract → data → API → web → verify sequence.
- [`stock-publish.md`](./stock-publish.md) — API stock read, publish, and ping routes; UI wiring and medicine-ID resolution remain incomplete.
- [`order-create-verify.md`](./order-create-verify.md) — API create and pharmacist verify routes; the create payload currently conflicts with required SQL columns.

Update a process card when route ownership, sequencing, input/output, or its check changes. Do not add cards for planned flows with no source path.
