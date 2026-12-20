# ADR 0001: Stack, boundaries and Phase 0 deviations

Status: accepted (Phase 0). Date: 2026-12-20.

## Decision

Modular monolith in one pnpm workspace, TypeScript strict throughout:

| Layer | Choice | Where |
|---|---|---|
| Web app and JSON API | Next.js 16 App Router, React 19 | `apps/web` |
| Domain rules (pure, no I/O) | Zod 4 schemas, state machines, scoring, budget policy, permission matrix, URL safety | `packages/domain` |
| Data | Postgres with RLS, SQL migrations, typed service layer | `packages/db` |
| Providers | Grnded-owned interfaces, deterministic mocks, fail-closed registry | `packages/providers` |
| Tests | Vitest (unit, DB integration, API handler tests) | `**/*.test.ts` |
| CI | GitHub Actions with a Postgres 16 service | `.github/workflows/grnded-search.yml` |

Target hosting stays as SPEC.md recommends: Supabase (Postgres, Auth, Storage, pgvector), Trigger.dev for durable jobs, Vercel for the web app. Nothing is deployed.

## Why

- One deployable keeps tenancy, policy and state transitions in one place, which matters more than scale at 1 to 10 sites.
- Policy lives in two layers on purpose: pure TypeScript (fast tests, shared by UI, API and worker) and SQL (RLS, composite FKs, transition trigger, atomic budget function) so a bug in one layer is caught by the other.
- Money is integer micro-dollars everywhere to keep reservations exact under concurrency.

## Deviations from SPEC.md in Phase 0 (and why)

1. **No Supabase CLI or Docker in the build sandbox.** Tests run on plain Postgres 16 plus `packages/db/local/supabase-shim.sql`, which recreates only the pieces our SQL depends on (`anon`, `authenticated`, `service_role` roles, `auth.users`, `auth.uid()` from `request.jwt.claims`). The migrations themselves are Supabase-compatible. Verify on `supabase start` before Phase 1 sign-off (listed in `unverified-api-details.md`).
2. **Server-side DB access uses `SET LOCAL ROLE authenticated` plus JWT claims** in a transaction (`withUser`), the same mechanism PostgREST uses. With Supabase this needs a direct or session-pooled connection that is allowed to `SET ROLE`. Alternative if that is not acceptable: call through supabase-js with the user's JWT. Decide when wiring Supabase Auth.
3. **Local dev sign-in only.** A signed cookie lets a developer act as a synthetic fixture user. It is refused unless `APP_ENV=local` and a 32+ character `DEV_SESSION_SECRET` are set. Supabase Auth with MFA for privileged users replaces it before any real user touches the app.
4. **No Trigger.dev yet.** Job state, idempotency, attempt caps and dead-lettering live in Postgres (`job_runs` plus a guard trigger), so the orchestrator only has to call services. Trigger.dev wiring is Phase 1.
5. **Grnded brand tokens are placeholders** (CSS variables in `apps/web/app/globals.css`). Original layout, no reference to any vendor UI.
6. **pgvector not installed** in the sandbox; not needed until knowledge retrieval (Phase 2).

## Consequences

- Any new public table must be added to the RLS coverage test (`packages/db/src/rls.test.ts`), which fails if a table exists without being listed.
- Workers use the service role and must call `loadScopedSite()` before acting; it rejects org/site mismatches, suspended members, unassigned users, roles without the action, and human-only actions when automated.
- Real providers cannot be selected until an adapter exists and `ENABLE_REAL_PROVIDER_CALLS=true`; today every non-mock selection throws `not_enabled`.
