# Unverified API and platform details

Nothing below has been tested against a live service. Each item must be checked against current official documentation (and a tiny authorized paid spike where relevant) before the dependent code ships. Until then the code uses mocks.

| Area | What to verify | Blocks |
|---|---|---|
| Supabase | Migrations apply cleanly on `supabase start` (our shim only imitates `auth.uid()` and roles); whether the app may `SET ROLE authenticated` over the chosen pooler mode, or must use supabase-js with the user JWT | Phase 1 sign-off |
| Supabase Auth | MFA enrollment for owners, session handling in Next 16 server components | Any real user |
| DataForSEO | Adapter built from docs.dataforseo.com/v3 (read 2026-12-20): Basic auth, `/v3/dataforseo_labs/google/keyword_ideas/live`, `/competitors_domain/live`, `/v3/serp/google/organic/live/regular`, envelope `status_code`/`cost`/`tasks[].result[].items[]`. Still to confirm on one live response: item field paths, Canada `location_name` acceptance (location codes not guessed), exact Labs per-task price (docs: from $0.012/task + $0.00012/item), SERP Live price ($0.002 per 10 results), rate limit (docs say both 2,000 and 10,000/min), insufficient-funds code, data rights for caching and client reports | Real SEO use beyond the spike |
| Firecrawl or own crawler | Whether Firecrawl honors our allowlist and robots requirements; otherwise build a fetch-based crawler with DNS pinning | Real crawl adapter |
| Anthropic API | Pinned model id and price at build time; structured output approach; token caps | Real model adapter |
| Google Search Console / GA4 | OAuth scopes (read-only), property verification flow, quotas, data freshness | Phase 2 |
| WordPress REST | Application password scope, draft create and update, slug collision behavior, which SEO plugin meta fields are writable | Phase 2 |
| GEO sampling | Which API surfaces return citations, how model versions are reported, cost per sample | Phase 3 |
| Craft Anything | Not installed. Optional only, never pointed at Adaptify | n/a |
