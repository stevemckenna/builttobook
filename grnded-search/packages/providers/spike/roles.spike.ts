import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { createProviders } from "../src/registry";

/**
 * Employer-side keyword demand per role for the Not-Looking Talent offer.
 * Roles come from grndedagency.com/cost-to-hire-construction-trades-workers/.
 * One keyword_suggestions task per role (~$0.013 each). Seed template via
 * SPIKE_SEED_TEMPLATE (default "{role} staffing"; "{role} recruiting" returned
 * almost nothing on 2026-12-20). Same opt-in rules as
 * dataforseo.spike.ts; set SPIKE_CONFIRM=grndedagency.com.
 */
const ROLES = [
  "construction project manager",
  "construction superintendent",
  "construction estimator",
  "electrician",
  "plumber",
  "hvac technician",
  "millwright",
  "welder",
  "diesel mechanic",
  "crane operator",
];

it("role recruiting demand", async () => {
  if (process.env.SPIKE_CONFIRM !== "grndedagency.com") throw new Error("set SPIKE_CONFIRM");
  const { seo } = createProviders({ ...process.env, DATAFORSEO_LOGIN: "proxy-injected", DATAFORSEO_PASSWORD: "proxy-injected", DATAFORSEO_KEYWORD_LIMIT: "15" });
  const market = { country: (process.env.SPIKE_COUNTRY ?? "US").toUpperCase(), language: "en" };
  const out: Record<string, unknown>[] = [];
  let usd = 0;
  for (const role of ROLES) {
    try {
      const r = await seo.keywordIdeas({ orgId: "spike", siteId: "grnded", runId: "roles" }, [(process.env.SPIKE_SEED_TEMPLATE ?? "{role} staffing").replace("{role}", role)], market);
      usd += r.provenance.actualUsd ?? 0;
      out.push({ role, usd: r.provenance.actualUsd, rows: r.data });
    } catch (e) {
      out.push({ role, error: (e as Error).message });
    }
  }
  const file = fileURLToPath(new URL(`../../../spike-output/roles-${market.country}-${(process.env.SPIKE_SEED_TEMPLATE ?? "{role} staffing").replace(/[^a-z]+/gi, "_")}.json`, import.meta.url));
  writeFileSync(file, JSON.stringify({ market, usd, out }, null, 2));
  expect(usd).toBeLessThanOrEqual(Number(process.env.REAL_PROVIDER_SPEND_CAP_USD));
});
