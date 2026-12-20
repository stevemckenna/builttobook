# Grnded Search Intelligence

This folder is a separate product from the Built To Book marketing docs around it. The parent repo's AGENTS.md still applies for voice and approvals (no em dashes; confirm before publishing, sending or spending).

Read docs/SPEC.md before implementing. Build original B2B SEO/GEO functionality;
do not copy proprietary interfaces, code, data models, prompts or assets.
Use only approved public docs and synthetic/authorized client data.
Do not access Adaptify's authenticated app, internal network or source.
Do not use Craft Anything Deep mode or visual similarity checks.

## Engineering
- TypeScript strict modular monolith, Next.js, Supabase, durable background jobs.
- Domain/service layer owns scope, policy, state machines and validation.
- Mock all external providers by default; actual calls opt-in with budget limits.
- Every tenant table enforces RLS and scoped foreign keys. Never expose service keys.
- Treat fetched text and LLM responses as untrusted. Validate JSON and claim evidence.
- No external writes, live publishing, outreach, paid API use or deployment without
  explicit authorized human permission. Staging only until publish gate is enabled.
- Immutable approved revision hashes. No blind retry of uncertain external writes.
- Build tests first for authorization, publishing, cost and citation integrity.
- Do not use real customer personal data in tests. No credentials in code or logs.
- Pin versions, document cost/assumption changes, use current official API references.

## Local conventions
- Money is integer micro-dollars (`usdToMicros`). Never store floats for cost.
- New public table: add RLS policies AND add it to `TENANT_TABLES` in `packages/db/src/rls.test.ts`.
- Workers use `withService` and must call `loadScopedSite` before acting on a site.
- Permission failures surface as `NOT_FOUND`, identical to missing records.
- Backlog and phase status: `docs/backlog.md`. Unverified vendor behavior: `docs/unverified-api-details.md`.

## Work rhythm
1. Inspect repo, summarize current state and applicable phase acceptance criteria.
2. Propose a small implementation slice plus tests and unresolved decisions.
3. Implement and run lint, typecheck, tests and migrations on local/staging.
4. Report actual command results, known failures, changed files and next step.
5. Update ADRs and acceptance checklist. Stop on unsafe or unauthorized operations.
