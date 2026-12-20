# Unverified API and platform details

Nothing below has been tested against a live service. Each item must be checked against current official documentation (and a tiny authorized paid spike where relevant) before the dependent code ships. Until then the code uses mocks.

| Area | What to verify | Blocks |
|---|---|---|
| Supabase | Migrations apply cleanly on `supabase start` (our shim only imitates `auth.uid()` and roles); whether the app may `SET ROLE authenticated` over the chosen pooler mode, or must use supabase-js with the user JWT | Phase 1 sign-off |
| Supabase Auth | MFA enrollment for owners, session handling in Next 16 server components | Any real user |
| Trigger.dev | Current SDK, concurrency keys per site, idempotency keys, cancellation, local dev runner | Phase 1 jobs |
| DataForSEO | Current endpoint names and payloads for keyword ideas, SERP (standard vs live), Labs ranked keywords; pricing per task; Canadian location codes; data rights for caching and client reports | Real SEO adapter |
| Firecrawl or own crawler | Whether Firecrawl honors our allowlist and robots requirements; otherwise build a fetch-based crawler with DNS pinning | Real crawl adapter |
| Anthropic API | Pinned model id and price at build time; structured output approach; token caps | Real model adapter |
| Google Search Console / GA4 | OAuth scopes (read-only), property verification flow, quotas, data freshness | Phase 2 |
| WordPress REST | Application password scope, draft create and update, slug collision behavior, which SEO plugin meta fields are writable | Phase 2 |
| GEO sampling | Which API surfaces return citations, how model versions are reported, cost per sample | Phase 3 |
| Craft Anything | Not installed. Optional only, never pointed at Adaptify | n/a |
