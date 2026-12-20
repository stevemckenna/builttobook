import { afterAll, describe, expect, it } from "vitest";
import { withService, withUser } from "./client";
import { FX } from "./fixtures";
import { testPool } from "./test-helpers";

const pool = testPool();
afterAll(() => pool.end());

const asUser = <T>(user: string, sql: string, params: unknown[] = []) =>
  withUser(pool, user, async (c) => (await c.query<T & Record<string, unknown>>(sql, params)).rows);

const TENANT_TABLES = [
  "organizations",
  "memberships",
  "clients",
  "sites",
  "site_access",
  "site_permissions",
  "audit_log",
  "job_runs",
  "budgets",
  "budget_reservations",
  "usage_ledger",
];

describe("RLS is enabled on every tenant table", () => {
  it("has row level security turned on", async () => {
    const r = await withService(pool, (c) =>
      c.query<{ relname: string; relrowsecurity: boolean }>(
        "select relname, relrowsecurity from pg_class where relnamespace = 'public'::regnamespace and relkind = 'r'",
      ),
    );
    for (const t of TENANT_TABLES) {
      expect(r.rows.find((x) => x.relname === t)?.relrowsecurity, t).toBe(true);
    }
    // Any new public table must be added to the list above (and get RLS).
    expect(r.rows.map((x) => x.relname).sort()).toEqual([...TENANT_TABLES].sort());
  });
});

describe("tenant A cannot read tenant B (and vice versa)", () => {
  it("each owner sees only their own org, sites and clients", async () => {
    const orgsA = await asUser<{ id: string }>(FX.users.ownerA, "select id from public.organizations");
    expect(orgsA.map((o) => o.id)).toEqual([FX.orgA]);
    const sitesA = await asUser<{ id: string }>(FX.users.ownerA, "select id from public.sites order by id");
    expect(sitesA.map((s) => s.id)).toEqual([FX.siteA1, FX.siteA2]);
    const sitesB = await asUser<{ id: string }>(FX.users.ownerB, "select id from public.sites");
    expect(sitesB.map((s) => s.id)).toEqual([FX.siteB1]);
  });

  it("a shared-looking domain does not bridge tenants", async () => {
    const rows = await asUser(FX.users.ownerB, "select * from public.sites where verified_domain = 'prairie-survey.example'");
    expect(rows).toHaveLength(1);
    expect(rows[0]!.org_id).toBe(FX.orgB);
  });

  it("direct lookups by another tenant's ids return nothing, across every table", async () => {
    for (const t of TENANT_TABLES) {
      const col = t === "organizations" ? "id" : "org_id";
      const rows = await asUser(FX.users.ownerB, `select 1 from public.${t} where ${col} = $1`, [FX.orgA]);
      expect(rows, t).toHaveLength(0);
    }
  });

  it("tenant B cannot write into tenant A", async () => {
    await expect(
      asUser(
        FX.users.ownerB,
        `insert into public.site_permissions (org_id, site_id, version, allowed_origins, crawl_consent, consent_by, recorded_by, expires_at)
         values ($1, $2, 99, array['evil.example'], true, 'attacker', $3, now() + interval '1 day')`,
        [FX.orgA, FX.siteA1, FX.users.ownerB],
      ),
    ).rejects.toThrow(/row-level security/);
    await expect(
      asUser(FX.users.ownerB, "update public.sites set status = 'paused' where id = $1", [FX.siteA1]),
    ).rejects.toThrow(/permission denied/);
    await expect(asUser(FX.users.ownerB, "delete from public.sites where id = $1", [FX.siteA1])).rejects.toThrow(
      /permission denied/,
    );
  });

  it("tenant B cannot create a site inside tenant A through the RPC", async () => {
    await expect(
      asUser(FX.users.ownerB, "select app.create_site($1, $2, 'x.example', 'en-CA', 'CA', 'America/Edmonton', 't')", [
        FX.orgA,
        FX.clientA1,
      ]),
    ).rejects.toThrow(/NOT_FOUND/);
  });

  it("cannot point a child row at another tenant's parent (composite FK)", async () => {
    await expect(
      withService(pool, (c) =>
        c.query(
          "insert into public.site_access (org_id, site_id, user_id, role) values ($1, $2, $3, 'owner')",
          [FX.orgB, FX.siteA1, FX.users.ownerB],
        ),
      ),
    ).rejects.toThrow(/foreign key/);
  });
});

describe("site-level assignment inside one org", () => {
  it("an editor sees only their assigned site", async () => {
    const rows = await asUser<{ id: string }>(FX.users.editorA, "select id from public.sites");
    expect(rows.map((r) => r.id)).toEqual([FX.siteA1]);
  });
  it("a client reviewer sees only their site and its client", async () => {
    const sites = await asUser<{ id: string }>(FX.users.reviewerA, "select id from public.sites");
    expect(sites.map((r) => r.id)).toEqual([FX.siteA2]);
    const clients = await asUser<{ id: string }>(FX.users.reviewerA, "select id from public.clients");
    expect(clients.map((r) => r.id)).toEqual([FX.clientA2]);
  });
  it("editors and reviewers cannot see money or the audit log", async () => {
    for (const u of [FX.users.editorA, FX.users.reviewerA]) {
      expect(await asUser(u, "select 1 from public.budgets")).toHaveLength(0);
      expect(await asUser(u, "select 1 from public.usage_ledger")).toHaveLength(0);
      expect(await asUser(u, "select 1 from public.audit_log")).toHaveLength(0);
    }
  });
  it("a suspended member sees nothing", async () => {
    expect(await asUser(FX.users.suspendedA, "select 1 from public.sites")).toHaveLength(0);
    expect(await asUser(FX.users.suspendedA, "select 1 from public.organizations")).toHaveLength(0);
  });
  it("anonymous requests see nothing", async () => {
    const rows = await withUser(pool, "00000000-0000-4000-8000-000000000000", async (c) =>
      (await c.query("select 1 from public.sites")).rows,
    );
    expect(rows).toHaveLength(0);
  });
});

describe("append-only records", () => {
  it("consent history and audit log cannot be changed, even by the service role", async () => {
    await expect(
      withService(pool, (c) => c.query("update public.site_permissions set crawl_consent = false")),
    ).rejects.toThrow(/APPEND_ONLY/);
    await withService(pool, (c) =>
      c.query(
        "insert into public.audit_log (org_id, action, resource_type, correlation_id) values ($1, 'test.event', 'test', 'rls-test')",
        [FX.orgA],
      ),
    );
    await expect(withService(pool, (c) => c.query("delete from public.audit_log"))).rejects.toThrow(/APPEND_ONLY/);
    for (const t of ["audit_log", "site_permissions", "usage_ledger"]) {
      await expect(withService(pool, (c) => c.query(`truncate public.${t} cascade`)), t).rejects.toThrow(
        /APPEND_ONLY|permission denied/,
      );
    }
  });
  it("publish consent cannot be granted in this phase", async () => {
    await expect(
      withService(pool, (c) =>
        c.query(
          `insert into public.site_permissions (org_id, site_id, version, allowed_origins, crawl_consent, publish_consent, consent_by, recorded_by, expires_at)
           values ($1, $2, 50, array['prairie-survey.example'], true, true, 'x', $3, now() + interval '1 day')`,
          [FX.orgA, FX.siteA1, FX.users.ownerA],
        ),
      ),
    ).rejects.toThrow(/check constraint/);
  });
});
