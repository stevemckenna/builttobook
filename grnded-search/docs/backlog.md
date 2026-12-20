# Backlog and phase acceptance

Status key: done, partial, open. Phase definitions come from SPEC.md section 13.

## Phase 0: foundation (this slice)

| # | Item | Status | Acceptance test |
|---|---|---|---|
| P0-01 | Workspace, strict TS, pnpm, README commands | done | `pnpm install && pnpm check` passes from a clean clone |
| P0-02 | ADRs for stack and tenancy | done | `docs/adr/0001`, `0002` |
| P0-03 | Core schema: orgs, memberships, clients, sites, site_access, versioned consent, audit log | done | migrations apply on empty DB; composite FK test |
| P0-04 | RLS on every table with two-tenant tests | done | `rls.test.ts` (coverage, zero cross-tenant rows, denied writes) |
| P0-05 | Typed provider interfaces and deterministic mocks | done | `providers.test.ts`: success, empty, 429 with Retry-After, timeout, malformed payload, cancellation |
| P0-06 | Job state primitives with idempotency and attempt cap | done | `state.test.ts`, `services.test.ts` (code and DB both refuse skips; dead letter after 3) |
| P0-07 | Atomic budget reservation, settle, release | done | `budget.test.ts` (30 concurrent reserves never exceed cap; replay safe; 90% optional block; overspend freezes) |
| P0-08 | Minimal portfolio with dev sign-in as synthetic users | done | `api.test.ts`; manual check in browser (screenshots in `docs/screenshots`) |
| P0-09 | Secret scan and CI workflow | partial | Local scan clean. CI workflow committed, first GitHub run pending |
| P0-10 | Threat model, unverified API list | done | `docs/threat-model.md`, `docs/unverified-api-details.md` |
| P0-11 | B2B golden fixtures beyond one synthetic site | open | 3 synthetic B2B sites with planted audit issues and expected findings |
| P0-12 | Monthly cost sheet as a spreadsheet from SPEC.md 11 | open | Sheet with editable assumptions, matches spec totals |
| P0-13 | Verify migrations on real Supabase local stack | open | `supabase start`, run `pnpm test` with `USE_SUPABASE_AUTH=true` |
| P0-14 | Live vendor cost spike | blocked | Needs DataForSEO account and Steve's approval to spend (cap: $5) |

Phase 0 exit (SPEC.md): boots from README, checks pass, secret scan clean, two-tenant RLS denies cross access, provider contracts distinguish success/failure/missing, live costs recorded if keys exist (no keys: mock mode, integration unverified). Met except the first CI run on GitHub and P0-11 to P0-13.

## Phase 1 plan: sales-first prospect audit (SPEC.md 8.2)

Goal: enter a permitted public domain, get a bounded audit, ranked opportunities and an editable proposal with sources, under $3 per run, without GSC.

Order of work, each with tests first:

1. **P1-01 Crawl run tables**: `crawl_runs` (immutable manifest, budget, complete flag), `pages`, `page_snapshots` (append-only), `link_edges`. RLS plus tenant tests.
2. **P1-02 Real crawler behind `CrawlProvider`**: fetch with DNS resolution and `assertPublicAddress` on every hop, robots.txt and sitemap parsing, redirect cap 5, size and time limits, 50 page default. Fixture tests for private redirects, loops, oversize bodies, partial sitemaps, injected text.
3. **P1-03 Audit rule registry**: deterministic rules with `rule_key`, severity, evidence (URL, observed value, time) and remediation: status codes, redirect chains, noindex vs sitemap, canonical conflicts, missing or duplicate titles and descriptions, H1 problems, broken internal links, orphan candidates, missing alt text. Findings keyed by fingerprint; a partial crawl never resolves an old finding.
4. **P1-04 Consent UI and prospect intake**: domain, market, segment, explicit "public crawl permitted" confirmation, caps shown before start. Align RLS with the matrix (owner-only consent or widen the matrix; Steve decides).
5. **P1-05 Keyword research slice**: 10 to 30 terms from services and seeds through `SeoProvider` (mock until DataForSEO is approved), limited competitor SERPs, everything labeled as estimates with provenance.
6. **P1-06 Opportunity scoring view**: score components, confidence, unknown factors, reviewer override with reason.
7. **P1-07 Proposal**: editable HTML using an original Grnded template, assumptions and unknowns listed, export to HTML and PDF, never auto-sent.
8. **P1-08 Job runner**: Postgres queue on `job_runs` (ADR 0003: SKIP LOCKED claims, leases, per-site concurrency) calling the services; budget reserve before every provider call; cost and coverage shown on the run.
9. **P1-09 End-to-end test**: synthetic prospect fixture to exported proposal in under 10 minutes on mocks, each finding traceable.

Exit: demonstrated on Grnded's own site or an agreed staging target (needs Steve's go-ahead), cost under the cap, forbidden URLs and malformed redirects tested.

## Decisions (answered 2026-12-20)

1. **Repo:** its own private repo. Blocked on Steve creating an empty private repo (this session's GitHub access cannot create repos); then the folder moves with history.
2. **DataForSEO:** approved. Steve creates a pay-as-you-go account (Labs and SERP API only; no Backlinks subscription). Adapter built (`packages/providers/src/dataforseo/`); capped live spike (`pnpm spike:dataforseo`, $5 max) pending credentials.
3. **First real target:** grndedagency.com, focused on the **Not-Looking Talent** offer (employers in construction, skilled trades and industrial services who can't fill roles), not the growth-marketing offers. Keyword seeds are employer-side hiring searches; US first, since the 2026-12-20 test showed most demand is US. Intent needs a human check: "plumbers for hire" and "electricians for hire" are mostly homeowners booking a service, and "hiring hvac technicians" is mostly job seekers. Role-level demand is thin (US, 2026-12-20): "[role] recruiting" returned almost nothing; "[role] staffing" found welder staffing agency/companies (260 and 170 a month), plumber staffing agency (90, CPC $41.83) and electrician staffing (about 40 each), and nothing material for estimator, HVAC technician, diesel mechanic or crane operator. The industry phrase "construction recruiting firms" (about 2,900) is the main opportunity.
4. **Brand:** Grnded Agency design system applied (navy dark theme, Montserrat 400/600, pill controls, gold as the single accent).
5. **Jobs:** Postgres queue on `job_runs` (ADR 0003). No Trigger.dev for the first release.
