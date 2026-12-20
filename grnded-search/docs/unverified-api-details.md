# Unverified API and platform details

Nothing below has been tested against a live service. Each item must be checked against current official documentation (and a tiny authorized paid spike where relevant) before the dependent code ships. Until then the code uses mocks.

| Area | What to verify | Blocks |
|---|---|---|
| Supabase | Migrations apply cleanly on `supabase start` (our shim only imitates `auth.uid()` and roles); whether the app may `SET ROLE authenticated` over the chosen pooler mode, or must use supabase-js with the user JWT | Phase 1 sign-off |
| Supabase Auth | MFA enrollment for owners, session handling in Next 16 server components | Any real user |
| DataForSEO | **Live-verified 2026-12-20** (spike on grndedagency.com, $0.036 total): Basic auth via proxy works; `location_name: "Canada"` accepted and resolves to `location_code` 2124; envelope and Labs item paths (`keyword_info.search_volume`, `.cpc`, `keyword_properties.keyword_difficulty`, `search_intent_info.main_intent`) match the adapter; observed costs: keyword_ideas (50 items) $0.018, competitors_domain $0.012, SERP organic live (depth 10, `resolve_goto_urls`) $0.002. SERP gotcha: without `resolve_goto_urls` every organic `url` is a `google.com/goto` redirect and `domain` is google.com; the adapter now resolves them and falls back to the breadcrumb origin. Keyword research now defaults to `keyword_suggestions` (one task per seed, about $0.013 each, stays on the seed phrase); `keyword_ideas` drifted to job-seeker terms for employer hiring seeds. SERP with `resolve_goto_urls` took up to 91 s, so the client timeout is 120 s. Still open: competitors_domain returned 0 rows for grndedagency.com (too few ranking keywords, confirm with `ranked_keywords`); rate limits; insufficient-funds code; data rights for caching and client reports | Phase 1 keyword research quality |
| Firecrawl or own crawler | Whether Firecrawl honors our allowlist and robots requirements; otherwise build a fetch-based crawler with DNS pinning | Real crawl adapter |
| Anthropic API | Pinned model id and price at build time; structured output approach; token caps | Real model adapter |
| Google Search Console / GA4 | OAuth scopes (read-only), property verification flow, quotas, data freshness | Phase 2 |
| WordPress REST | Application password scope, draft create and update, slug collision behavior, which SEO plugin meta fields are writable | Phase 2 |
| GEO sampling | Which API surfaces return citations, how model versions are reported, cost per sample | Phase 3 |
| Craft Anything | Not installed. Optional only, never pointed at Adaptify | n/a |
