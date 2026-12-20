import { DomainError } from "@grnded/domain";
import { afterAll, describe, expect, it } from "vitest";
import { withService } from "./client";
import { FX } from "./fixtures";
import { createSite, getSite, listSites, recordCrawlConsent } from "./services/sites";
import { enqueueJob, loadScopedSite, transitionJob } from "./services/worker";
import { testPool } from "./test-helpers";

const pool = testPool();
afterAll(() => pool.end());

describe("site service (API layer)", () => {
  it("lists only the caller's sites", async () => {
    expect((await listSites(pool, FX.users.ownerB)).map((s) => s.id)).toEqual([FX.siteB1]);
    expect((await listSites(pool, FX.users.editorA)).map((s) => s.id)).toEqual([FX.siteA1]);
  });

  it("returns the same NOT_FOUND for missing and for other-tenant sites", async () => {
    const other = await getSite(pool, FX.users.ownerB, FX.siteA1).catch((e) => e);
    const missing = await getSite(pool, FX.users.ownerB, "c0000000-0000-4000-8000-000000000000").catch((e) => e);
    expect(other).toBeInstanceOf(DomainError);
    expect(other.code).toBe("NOT_FOUND");
    expect(missing.code).toBe("NOT_FOUND");
    expect(other.message).toBe(missing.message);
  });

  it("lets a strategist create a site and assigns them to it, with an audit entry", async () => {
    const id = await createSite(pool, FX.users.strategistA, FX.orgA, {
      clientId: FX.clientA2,
      domain: "northline-parts.example",
      country: "CA",
      locale: "en-CA",
      timezone: "America/Edmonton",
    });
    const site = await getSite(pool, FX.users.strategistA, id);
    expect(site.domain).toBe("northline-parts.example");
    expect(site.crawlConsent).toBe(false); // no crawl until opt-in
    const audit = await withService(pool, (c) =>
      c.query("select action from public.audit_log where resource_id = $1", [id]),
    );
    expect(audit.rows[0]?.action).toBe("site.create");
  });

  it("refuses site creation by editors and by other tenants", async () => {
    const input = {
      clientId: FX.clientA1,
      domain: "nope.example",
      country: "CA",
      locale: "en-CA",
      timezone: "America/Edmonton",
    };
    await expect(createSite(pool, FX.users.editorA, FX.orgA, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(createSite(pool, FX.users.ownerB, FX.orgA, input)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("records consent as a new version; editors cannot", async () => {
    const v = await recordCrawlConsent(pool, FX.users.ownerA, {
      siteId: FX.siteA2,
      allowedOrigins: ["northline-industrial.example"],
      crawlConsent: true,
      publishConsent: false,
      consentBy: "Synthetic client contact",
      expiresAt: "2027-06-30T00:00:00Z",
    });
    expect(v).toBe(1);
    await expect(
      recordCrawlConsent(pool, FX.users.editorA, {
        siteId: FX.siteA1,
        allowedOrigins: ["prairie-survey.example"],
        crawlConsent: true,
        publishConsent: false,
        consentBy: "Editor",
        expiresAt: "2027-06-30T00:00:00Z",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("worker scoping (service role must authorize itself)", () => {
  it("loads a site for an authorized requester with its consented crawl scope", async () => {
    const site = await withService(pool, (c) =>
      loadScopedSite(c, { orgId: FX.orgA, siteId: FX.siteA1, actorUserId: FX.users.strategistA, action: "crawl.start" }),
    );
    expect(site.allowedHosts).toEqual(["prairie-survey.example"]);
  });

  it("refuses a job that pairs tenant A's org with tenant B's site", async () => {
    await expect(
      withService(pool, (c) =>
        loadScopedSite(c, { orgId: FX.orgA, siteId: FX.siteB1, actorUserId: FX.users.ownerA, action: "crawl.start" }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses a job requested by a user from another tenant", async () => {
    await expect(
      withService(pool, (c) =>
        loadScopedSite(c, { orgId: FX.orgA, siteId: FX.siteA1, actorUserId: FX.users.ownerB, action: "crawl.start" }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses actions the requester's role does not allow, and human-only actions for automation", async () => {
    await expect(
      withService(pool, (c) =>
        loadScopedSite(c, { orgId: FX.orgA, siteId: FX.siteA1, actorUserId: FX.users.editorA, action: "crawl.start" }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(
      withService(pool, (c) =>
        loadScopedSite(c, { orgId: FX.orgA, siteId: FX.siteA1, actorUserId: FX.users.ownerA, action: "cms.publish_live" }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses suspended members", async () => {
    await expect(
      withService(pool, (c) =>
        loadScopedSite(c, {
          orgId: FX.orgA,
          siteId: FX.siteA1,
          actorUserId: FX.users.suspendedA,
          action: "site.read_metrics",
        }),
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("jobs", () => {
  it("enqueue is idempotent per logical key", async () => {
    const a = await enqueueJob(pool, { orgId: FX.orgA, siteId: FX.siteA1, kind: "crawl.prospect", idempotencyKey: "crawl:a1:1" });
    const b = await enqueueJob(pool, { orgId: FX.orgA, siteId: FX.siteA1, kind: "crawl.prospect", idempotencyKey: "crawl:a1:1" });
    expect(a.id).toBe(b.id);
  });

  it("the same key in another tenant is a different job", async () => {
    const a = await enqueueJob(pool, { orgId: FX.orgA, siteId: FX.siteA1, kind: "crawl.prospect", idempotencyKey: "shared:key:1" });
    const b = await enqueueJob(pool, { orgId: FX.orgB, siteId: FX.siteB1, kind: "crawl.prospect", idempotencyKey: "shared:key:1" });
    expect(a.id).not.toBe(b.id);
  });

  it("enforces transitions in both code and database, and dead-letters after 3 attempts", async () => {
    const j = await enqueueJob(pool, { orgId: FX.orgA, siteId: FX.siteA1, kind: "crawl.prospect", idempotencyKey: "retry:test:1" });
    await expect(transitionJob(pool, FX.orgA, j.id, "succeeded")).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    // bypass the code check to prove the DB trigger also refuses
    await expect(
      withService(pool, (c) => c.query("update public.job_runs set state = 'succeeded' where id = $1", [j.id])),
    ).rejects.toThrow(/INVALID_TRANSITION/);
    await transitionJob(pool, FX.orgA, j.id, "running");
    await transitionJob(pool, FX.orgA, j.id, "queued"); // attempt 2
    await transitionJob(pool, FX.orgA, j.id, "running");
    const third = await transitionJob(pool, FX.orgA, j.id, "queued"); // attempt 3
    expect(third.attempt).toBe(3);
    await transitionJob(pool, FX.orgA, j.id, "running");
    await expect(transitionJob(pool, FX.orgA, j.id, "queued")).rejects.toMatchObject({ code: "INVALID_TRANSITION" });
    const failed = await transitionJob(pool, FX.orgA, j.id, "failed", "PROVIDER_UNAVAILABLE");
    expect(failed.state).toBe("failed");
  });

  it("a job id from another tenant is not found", async () => {
    const j = await enqueueJob(pool, { orgId: FX.orgB, siteId: FX.siteB1, kind: "crawl.prospect", idempotencyKey: "b:only:1" });
    await expect(transitionJob(pool, FX.orgA, j.id, "running")).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});
