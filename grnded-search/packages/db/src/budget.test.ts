import { usdToMicros } from "@grnded/domain";
import { afterAll, describe, expect, it } from "vitest";
import { withService, withUser } from "./client";
import { FX } from "./fixtures";
import { releaseReservation, reserveBudget, settleReservation } from "./services/worker";
import { testPool } from "./test-helpers";

const pool = testPool();
afterAll(() => pool.end());

let periodSeq = 0;
/** Each test gets its own month so tests do not depend on order. Org $250, site $50 by default. */
async function freshPeriod(org: string, site: string, orgUsd = 250, siteUsd = 50): Promise<string> {
  const period = `2040-${String(++periodSeq).padStart(2, "0")}`;
  await withService(pool, (c) =>
    c.query(
      "insert into public.budgets (org_id, site_id, period, max_micros) values ($1, null, $3, $4), ($1, $2, $3, $5)",
      [org, site, period, usdToMicros(orgUsd), usdToMicros(siteUsd)],
    ),
  );
  return period;
}

async function budget(siteId: string | null, org: string = FX.orgA, period: string = FX.period) {
  const r = await withService(pool, (c) =>
    c.query<{ reserved_micros: string; spent_micros: string; state: string }>(
      "select reserved_micros, spent_micros, state from public.budgets where org_id = $1 and site_id is not distinct from $2 and period = $3",
      [org, siteId, period],
    ),
  );
  const row = r.rows[0]!;
  return { reserved: Number(row.reserved_micros), spent: Number(row.spent_micros), state: row.state };
}

describe("budget reservation", () => {
  it("is atomic under concurrency: never over-reserves the $50 site cap", async () => {
    const period = await freshPeriod(FX.orgA, FX.siteA2);
    // 30 concurrent requests of $3 against a $50 site budget: exactly 16 fit.
    const attempts = await Promise.allSettled(
      Array.from({ length: 30 }, (_, i) =>
        reserveBudget(pool, { orgId: FX.orgA, siteId: FX.siteA2, period, amountMicros: usdToMicros(3), key: `conc:${period}:${i}` }),
      ),
    );
    expect(attempts.filter((a) => a.status === "fulfilled")).toHaveLength(16);
    for (const a of attempts) {
      if (a.status === "rejected") expect((a.reason as { code: string }).code).toBe("BUDGET_EXCEEDED");
    }
    expect((await budget(FX.siteA2, FX.orgA, period)).reserved).toBe(usdToMicros(48));
    expect((await budget(null, FX.orgA, period)).reserved).toBe(usdToMicros(48)); // org moved by the same amount
  });

  it("the org cap also binds when site budgets have room", async () => {
    const period = await freshPeriod(FX.orgA, FX.siteA1, 5, 50);
    await expect(
      reserveBudget(pool, { orgId: FX.orgA, siteId: FX.siteA1, period, amountMicros: usdToMicros(6), key: `orgcap:${period}` }),
    ).rejects.toMatchObject({ code: "BUDGET_EXCEEDED" });
  });

  it("replays with the same key return the same reservation and do not double count", async () => {
    const period = await freshPeriod(FX.orgA, FX.siteA1);
    const r = { orgId: FX.orgA, siteId: FX.siteA1, period, amountMicros: 1_000_000, key: `replay:${period}` };
    expect(await reserveBudget(pool, r)).toBe(await reserveBudget(pool, r));
    expect((await budget(FX.siteA1, FX.orgA, period)).reserved).toBe(1_000_000);
  });

  it("settles actual cost, releases the unused reserve, and is idempotent", async () => {
    const period = await freshPeriod(FX.orgA, FX.siteA1);
    const id = await reserveBudget(pool, { orgId: FX.orgA, siteId: FX.siteA1, period, amountMicros: 3_000_000, key: `settle:${period}` });
    await settleReservation(pool, id, 1_250_000);
    await settleReservation(pool, id, 1_250_000); // replay
    const after = await budget(FX.siteA1, FX.orgA, period);
    expect(after.reserved).toBe(0);
    expect(after.spent).toBe(1_250_000);
  });

  it("release returns the whole reservation", async () => {
    const period = await freshPeriod(FX.orgA, FX.siteA1);
    const id = await reserveBudget(pool, { orgId: FX.orgA, siteId: FX.siteA1, period, amountMicros: 2_000_000, key: `release:${period}` });
    await releaseReservation(pool, id);
    expect((await budget(FX.siteA1, FX.orgA, period)).reserved).toBe(0);
  });

  it("blocks optional work at 90% of the site budget but allows required work", async () => {
    const period = await freshPeriod(FX.orgA, FX.siteA1);
    const base = { orgId: FX.orgA, siteId: FX.siteA1, period, amountMicros: usdToMicros(45) };
    await expect(reserveBudget(pool, { ...base, key: `opt:${period}`, optional: true })).rejects.toMatchObject({
      code: "BUDGET_EXCEEDED",
    });
    await expect(reserveBudget(pool, { ...base, key: `req:${period}` })).resolves.toBeTypeOf("string");
  });

  it("records an overspend honestly and freezes the budget", async () => {
    const period = await freshPeriod(FX.orgB, FX.siteB1);
    const id = await reserveBudget(pool, { orgId: FX.orgB, siteId: FX.siteB1, period, amountMicros: usdToMicros(1), key: `over:${period}` });
    await settleReservation(pool, id, usdToMicros(60)); // provider billed far more than estimated
    const b = await budget(FX.siteB1, FX.orgB, period);
    expect(b.spent).toBe(usdToMicros(60));
    expect(b.state).toBe("frozen");
    await expect(
      reserveBudget(pool, { orgId: FX.orgB, siteId: FX.siteB1, period, amountMicros: 1, key: `over2:${period}` }),
    ).rejects.toMatchObject({ code: "BUDGET_EXCEEDED" });
  });

  it("refuses work when no organization budget exists for the period", async () => {
    await expect(
      reserveBudget(pool, { orgId: FX.orgA, siteId: FX.siteA1, period: "2099-01", amountMicros: 1, key: "nobudget:1" }),
    ).rejects.toMatchObject({ code: "BUDGET_EXCEEDED" });
  });

  it("end users cannot call the reservation functions", async () => {
    await expect(
      withUser(pool, FX.users.ownerA, (c) =>
        c.query("select app.reserve_budget($1, $2, $3, 1, 'user:1')", [FX.orgA, FX.siteA1, FX.period]),
      ),
    ).rejects.toThrow(/permission denied/);
  });
});
