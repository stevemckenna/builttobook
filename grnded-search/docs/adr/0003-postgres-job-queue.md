# ADR 0003: Postgres-backed job queue for the first release

Status: accepted. Date: 2026-12-20. Decided by: Steve ("whatever you suggest"), on this recommendation.

## Context

Phase 1 needs durable background jobs: crawls, keyword research, scoring. SPEC.md suggested Trigger.dev. Phase 0 already keeps job state in Postgres: `job_runs` with a guard trigger that enforces the state machine, an attempt cap of 3, dead-lettering and idempotency keys, plus atomic budget reservation (`app.reserve_budget`).

## Decision

Use a Postgres queue on the existing `job_runs` table. No Trigger.dev for the first release.

- Workers claim the next due job with `SELECT ... FOR UPDATE SKIP LOCKED`. A per-site concurrency limit is checked in the same transaction.
- A claim takes a lease (`locked_until`). A worker that dies just lets the lease expire. The guard trigger already counts attempts and dead-letters after 3.
- Every paid provider call reserves budget first and settles with the vendor-reported cost (ADR 0002, rule 4; `usage_ledger`).
- The worker is a plain Node process. It runs locally beside `next dev`, and later as one small always-on service (exact host decided at deploy time).

## Why

- One fewer vendor, account and set of secrets while there is a single operator.
- Job state, budget and audit sit in the same transaction, so a crash cannot leave a charge with no ledger row.
- RLS and tenancy tests already cover this table. A second system would need its own isolation story.
- Volumes are tiny (a few sites, tens of jobs a day). SKIP LOCKED copes far beyond that.

## Costs and triggers to revisit

- We write lease expiry, scheduling (cron-like refreshes) and a small worker loop ourselves.
- No hosted run dashboard. The workspace shows job status from `job_runs`.
- Revisit Trigger.dev (or similar) if any of these happen: jobs over 15 minutes become common, more than about 5,000 jobs a day, a need for fan-out workflows with many steps, or a second operator who needs run tooling.

The service layer calls jobs through one interface (`enqueue`, `claim`, `complete`, `fail`), so swapping the runner later does not touch domain code.
