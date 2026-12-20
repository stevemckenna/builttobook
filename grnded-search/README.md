# Grnded Search Intelligence (internal)

Internal, multi-client B2B SEO and GEO delivery workspace for Grnded Agency. Original design built from [docs/SPEC.md](docs/SPEC.md). Phase 0 (foundation) is in place: tenancy, RLS, providers as mocks, jobs and budgets, a minimal portfolio. Nothing calls a real provider, crawls a real site, publishes or sends anything.

## Requirements

- Node 22+, pnpm 10 (`corepack enable`)
- Postgres 16 for tests. Either `scripts/local-pg.sh start` (plain Postgres on port 54329, no Docker) or the Supabase CLI local stack.

## Commands

```bash
pnpm install
scripts/local-pg.sh start          # throwaway Postgres on :54329
pnpm check                         # typecheck + lint + secret scan + all tests
pnpm test                          # tests only (recreates grnded_test each run)

# run the app locally with synthetic data
cp .env.example apps/web/.env.local   # then set DEV_SESSION_SECRET (openssl rand -hex 32)
pnpm db:reset                      # recreate grnded_dev, migrate, seed two synthetic tenants
pnpm dev                           # http://localhost:3000, pick a synthetic user
```

`pnpm db:reset` refuses any database not named `grnded_dev*`/`grnded_test*` or not on localhost.

## Layout

```text
apps/web               Next.js app: dev sign-in, portfolio, /api/v1/sites
packages/domain        pure rules: URL safety, state machines, scoring, budgets, permissions, schemas
packages/providers     provider interfaces, deterministic mocks, fail-closed registry
packages/db            SQL migrations, RLS, budget functions, services, synthetic fixtures
docs/                  SPEC, ADRs, backlog, threat model, unverified API list
scripts/               local Postgres helper, secret scan
```

## What the tests prove today

- Tenant A cannot read, write or reference tenant B through the database, the service layer, the worker path or the HTTP API, even when both track the same domain.
- Editors, client reviewers, suspended members and anonymous users see only what the matrix allows.
- Budgets never over-reserve under 30 concurrent requests; replays are deduplicated; overspend freezes the budget.
- Jobs cannot skip states (checked in TypeScript and again by a database trigger) and dead-letter after 3 attempts.
- Crawl inputs and redirects to private, loopback, metadata or out-of-scope hosts are refused.
- Mock providers distinguish success, empty, rate limited, timeout and malformed responses, and label their output as mock.

See [docs/backlog.md](docs/backlog.md) for the Phase 1 plan and the decisions still needed.
