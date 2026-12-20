# Threat model (Phase 0 baseline)

Scope: the internal agency workspace, its database, background workers and provider adapters. Updated each phase.

| Threat | Where it enters | Control in place now | Still to do |
|---|---|---|---|
| Cross-client data leakage | API, pages, workers, future vector search | RLS on every table, composite FKs, explicit site assignment, worker `loadScopedSite`, non-leaking 404s, tests across two synthetic tenants | Scope-first vector retrieval tests (Phase 2); private object storage signed URLs (Phase 1) |
| SSRF through crawl targets or redirects | Prospect audit, crawler | `assertFetchableUrl` (scheme, port, credentials, IP literals, internal names, authorized hosts), `isBlockedAddress` for private, loopback, link-local and metadata ranges including IPv4-mapped IPv6, redirect re-validation and caps in the mock crawler | Real crawler must resolve DNS and check every resolved address on every hop (rebinding), size and time limits |
| Prompt injection in fetched pages or model output | Crawled text, SERP snippets, model responses | Text treated as data; models return structured output validated by a caller-supplied parser; no tool execution by models | Untrusted-content fencing in prompts, injection fixtures in QA gold set (Phase 2) |
| Credential leakage | Env, logs, prompts | No secrets in repo, `.env*` ignored, secret scan in CI, service role only server-side, error responses carry a correlation id not internals | Vault-backed secret refs per connection (Phase 2), gitleaks in CI |
| Unapproved publication or outreach | CMS adapter, email | `ENABLE_LIVE_PUBLISH` and `ENABLE_OUTBOUND_SEND` default false; mock CMS publish always refuses; `publish_consent` constrained false; publish and send are human-only in the matrix | Approval records bound to revision hashes (Phase 2) |
| Duplicate posts or lost client edits | CMS writes | Idempotency key in the CMS contract; unknown write outcome is never retried, it is reconciled | Remote hash compare before update, staging tests (Phase 2) |
| Cost blowout | Provider calls, retries | Atomic org and site budget reservation, 90% block for optional work, freeze on overspend, idempotent settle, attempt cap of 3 with dead letter, no retry of unknown writes | Per-run prospect cap enforcement in the job runner (Phase 1), daily ledger review |
| Fake precision | Reports, scores | Unknown values stay null; scores refuse to compute without fit and intent; mock provenance is flagged `mock: true` | Report wording checks (Phase 3) |
| Session forgery | Dev sign-in | HMAC-signed cookie, constant-time compare, 8 hour expiry, disabled outside `APP_ENV=local` | Replace with Supabase Auth plus MFA before any real user |
| Insider misuse | Owners, contractors | Append-only audit log and consent history | Quarterly access review, audit coverage for every mutation |
