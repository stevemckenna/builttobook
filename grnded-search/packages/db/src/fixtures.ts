import type pg from "pg";

/**
 * Two synthetic tenants (SPEC.md section 14). All names and domains are fictional.
 * Both orgs deliberately track a site with the SAME domain to prove that a
 * shared-looking domain never bridges tenants.
 */
export const FX = {
  orgA: "a0000000-0000-4000-8000-000000000001",
  orgB: "b0000000-0000-4000-8000-000000000001",
  users: {
    ownerA: "a0000000-0000-4000-8000-0000000000a1",
    strategistA: "a0000000-0000-4000-8000-0000000000a2",
    editorA: "a0000000-0000-4000-8000-0000000000a3",
    reviewerA: "a0000000-0000-4000-8000-0000000000a4",
    suspendedA: "a0000000-0000-4000-8000-0000000000a5",
    ownerB: "b0000000-0000-4000-8000-0000000000b1",
  },
  clientA1: "a0000000-0000-4000-8000-0000000000c1",
  clientA2: "a0000000-0000-4000-8000-0000000000c2",
  clientB1: "b0000000-0000-4000-8000-0000000000c1",
  siteA1: "a0000000-0000-4000-8000-0000000000d1",
  siteA2: "a0000000-0000-4000-8000-0000000000d2",
  siteB1: "b0000000-0000-4000-8000-0000000000d1",
  period: "2026-12",
} as const;

export const FIXTURE_USERS: { id: string; email: string; label: string }[] = [
  { id: FX.users.ownerA, email: "owner-a@fixture.invalid", label: "Org A owner" },
  { id: FX.users.strategistA, email: "strategist-a@fixture.invalid", label: "Org A strategist" },
  { id: FX.users.editorA, email: "editor-a@fixture.invalid", label: "Org A editor (Site A1 only)" },
  { id: FX.users.reviewerA, email: "reviewer-a@fixture.invalid", label: "Org A client reviewer (Site A2 only)" },
  { id: FX.users.suspendedA, email: "suspended-a@fixture.invalid", label: "Org A suspended member" },
  { id: FX.users.ownerB, email: "owner-b@fixture.invalid", label: "Org B owner" },
];

/** Seed as the table owner (bypasses RLS). Idempotent. */
export async function seedFixtures(c: pg.ClientBase): Promise<void> {
  const q = (sql: string, params: unknown[] = []) => c.query(sql, params);
  for (const u of FIXTURE_USERS) {
    await q("insert into auth.users (id, email) values ($1, $2) on conflict (id) do nothing", [u.id, u.email]);
  }
  await q(
    `insert into public.organizations (id, name, slug) values
       ($1, 'Synthetic Agency A', 'synthetic-a'), ($2, 'Synthetic Agency B', 'synthetic-b')
     on conflict (id) do nothing`,
    [FX.orgA, FX.orgB],
  );
  const members: [string, string, string, string][] = [
    [FX.orgA, FX.users.ownerA, "owner", "active"],
    [FX.orgA, FX.users.strategistA, "strategist", "active"],
    [FX.orgA, FX.users.editorA, "editor", "active"],
    [FX.orgA, FX.users.reviewerA, "client_reviewer", "active"],
    [FX.orgA, FX.users.suspendedA, "editor", "suspended"],
    [FX.orgB, FX.users.ownerB, "owner", "active"],
  ];
  for (const [org, user, role, status] of members) {
    await q(
      `insert into public.memberships (org_id, user_id, role, status) values ($1, $2, $3, $4)
       on conflict (org_id, user_id) do nothing`,
      [org, user, role, status],
    );
  }
  await q(
    `insert into public.clients (id, org_id, name, industry, status) values
       ($1, $4, 'Prairie Survey Services (fictional)', 'commercial land surveying', 'active'),
       ($2, $4, 'Northline Industrial Supply (fictional)', 'industrial distribution', 'prospect'),
       ($3, $5, 'Prairie Survey Services (fictional, Org B copy)', 'commercial land surveying', 'active')
     on conflict (id) do nothing`,
    [FX.clientA1, FX.clientA2, FX.clientB1, FX.orgA, FX.orgB],
  );
  await q(
    `insert into public.sites (id, org_id, client_id, verified_domain, locale, country, timezone) values
       ($1, $4, $5, 'prairie-survey.example', 'en-CA', 'CA', 'America/Edmonton'),
       ($2, $4, $6, 'northline-industrial.example', 'en-CA', 'CA', 'America/Edmonton'),
       ($3, $7, $8, 'prairie-survey.example', 'en-CA', 'CA', 'America/Regina')
     on conflict (id) do nothing`,
    [FX.siteA1, FX.siteA2, FX.siteB1, FX.orgA, FX.clientA1, FX.clientA2, FX.orgB, FX.clientB1],
  );
  const access: [string, string, string, string, string[]][] = [
    [FX.orgA, FX.siteA1, FX.users.ownerA, "owner", []],
    [FX.orgA, FX.siteA2, FX.users.ownerA, "owner", []],
    [FX.orgA, FX.siteA1, FX.users.strategistA, "strategist", []],
    [FX.orgA, FX.siteA2, FX.users.strategistA, "strategist", []],
    [FX.orgA, FX.siteA1, FX.users.editorA, "editor", []],
    [FX.orgA, FX.siteA2, FX.users.reviewerA, "client_reviewer", []],
    [FX.orgA, FX.siteA1, FX.users.suspendedA, "editor", []],
    [FX.orgB, FX.siteB1, FX.users.ownerB, "owner", []],
  ];
  for (const [org, site, user, role, grants] of access) {
    await q(
      `insert into public.site_access (org_id, site_id, user_id, role, grants) values ($1, $2, $3, $4, $5)
       on conflict (org_id, site_id, user_id) do nothing`,
      [org, site, user, role, grants],
    );
  }
  await q(
    `insert into public.site_permissions
       (org_id, site_id, version, allowed_origins, crawl_consent, consent_by, recorded_by, expires_at)
     select * from (values
       ($1::uuid, $2::uuid, 1, array['prairie-survey.example'], true, 'Fixture consent (synthetic)', $3::uuid, '2027-12-31T00:00:00Z'::timestamptz),
       ($4::uuid, $5::uuid, 1, array['prairie-survey.example'], true, 'Fixture consent (synthetic)', $6::uuid, '2027-12-31T00:00:00Z'::timestamptz)
     ) v
     where not exists (select 1 from public.site_permissions)`,
    [FX.orgA, FX.siteA1, FX.users.ownerA, FX.orgB, FX.siteB1, FX.users.ownerB],
  );
  // Pilot budgets: org $250, site $50 (SPEC.md 11.3), stored in micro-dollars.
  await q(
    `insert into public.budgets (org_id, site_id, period, max_micros) values
       ($1, null, $5, 250000000), ($1, $2, $5, 50000000), ($1, $3, $5, 50000000),
       ($4, null, $5, 250000000), ($4, $6, $5, 50000000)
     on conflict do nothing`,
    [FX.orgA, FX.siteA1, FX.siteA2, FX.orgB, FX.period, FX.siteB1],
  );
}
