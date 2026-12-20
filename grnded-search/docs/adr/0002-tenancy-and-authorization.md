# ADR 0002: Tenant isolation and authorization

Status: accepted (Phase 0). Date: 2026-12-20.

## Rules

1. Every tenant row carries `org_id`. Site-level rows carry `site_id` and reference `sites (org_id, id)`, so a child can never point at another tenant's parent. `site_access` also references `memberships (org_id, user_id)`.
2. RLS is on for every public table. Default deny. Browser-facing role (`authenticated`) gets `SELECT` everywhere, `INSERT` only on `site_permissions` (with a `WITH CHECK`), and one RPC, `app.create_site`, that authorizes from `auth.uid()` and assigns the creator.
3. Site visibility requires an active membership AND an explicit `site_access` row, owners included. Access is never implied by role alone.
4. Money (budgets, reservations, ledger) is visible to owners and strategists only; the audit log to owners only.
5. Uniqueness that could leak tenancy (site domain) is per org, never global.
6. Permission failures return `NOT_FOUND` with the same message as a genuinely missing record.
7. The service role bypasses RLS. Workers load by `(org_id, site_id)` and check the requesting human's membership, assignment, role and grants with the shared permission matrix before acting.
8. Consent (`site_permissions`), audit log and usage ledger are append-only, enforced by triggers that even the service role cannot bypass. `publish_consent` is constrained to false until the publish phase.

## Authorization matrix (SPEC.md section 12)

Implemented in `packages/domain/src/permissions.ts`. Anything not listed is denied.

| Action | Owner | Strategist | Editor | Client reviewer | Viewer |
|---|---|---|---|---|---|
| Read site metrics | assigned | assigned | assigned | assigned | assigned |
| Create site | yes | yes | no | no | no |
| Manage consent | yes | no | no | no | no |
| Start crawl | yes | yes | no | no | no |
| Edit strategy | yes | yes | if granted | no | no |
| Create or revise content | yes | yes | yes | comment only | no |
| Approve brief | yes | yes | if granted | no | no |
| Create CMS draft | yes | yes | if granted | no | no |
| Publish live | yes, human only | no | if granted, human only | no | no |
| Credentials, users, budget | yes | no | no | no | no |
| Send outbound | yes, human only | no | no | no | no |

Note: consent recording through the API is currently allowed for owners and strategists by RLS (`site_permissions_insert`) while the matrix reserves `site.manage_consent` for owners. Tighten one or the other when the consent UI is built (backlog item P1-04).

## Tests that prove it

- `packages/db/src/rls.test.ts`: every table has RLS; tenant B sees zero rows of tenant A across all tables; same domain in both tenants does not bridge; cross-tenant insert, update, delete and RPC are refused; composite FK blocks cross-tenant children; editors, reviewers, suspended and anonymous users see only what they should; append-only triggers hold.
- `packages/db/src/services.test.ts`: API service layer and worker scoping refuse mismatched org/site, foreign requesters, insufficient roles, human-only actions under automation, suspended members.
- `apps/web/lib/api.test.ts`: HTTP handlers return 401 without a session, only the caller's tenant on list, identical 404 for foreign and missing sites, 404 for garbage ids, and reject forged or expired session tokens.
