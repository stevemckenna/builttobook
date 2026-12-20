import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { createProviders } from "../src/registry";

/**
 * Capped live check of the DataForSEO adapter against Grnded Agency's own site.
 * Spends real money. Runs only through `pnpm spike:dataforseo` with:
 *   ENABLE_REAL_PROVIDER_CALLS=true SEO_PROVIDER=dataforseo
 *   REAL_PROVIDER_SPEND_CAP_USD=<= 5  SPIKE_CONFIRM=grndedagency.com
 *   and either DATAFORSEO_LOGIN + DATAFORSEO_PASSWORD, or DATAFORSEO_AUTH_VIA_PROXY=true
 *   (a cloud environment whose proxy injects the saved credential; the values
 *   sent from here are placeholders the proxy replaces). Node's fetch only uses
 *   that proxy with NODE_USE_ENV_PROXY=1, which `pnpm spike:dataforseo` sets.
 * Output goes to spike-output/ (gitignored). Raw vendor rows are not committed.
 */
const TARGET = "grndedagency.com";
/**
 * Not-Looking Talent offer (grndedagency.com/services/not-looking-talent/):
 * employers in construction, skilled trades and industrial services who cannot
 * fill roles. Seeds are employer-side hiring searches, not job-seeker searches.
 * US first: the 2026-12-20 test showed most demand is US; Canada is far smaller.
 */
const MARKET = { country: (process.env.SPIKE_COUNTRY ?? "US").toUpperCase(), language: "en" };
const SEEDS = [
  "construction recruiting",
  "skilled trades recruiting",
  "hire electricians",
  "hire plumbers",
  "hiring hvac technicians",
  "hire welders",
  "cost to hire construction workers",
  "how to find skilled workers",
  "construction labor shortage",
  "passive candidates",
];
const SERP_QUERY = "construction recruiting firms";

it("DataForSEO live spike for grndedagency.com", async () => {
  const e = process.env;
  if (e.SPIKE_CONFIRM !== TARGET) throw new Error(`set SPIKE_CONFIRM=${TARGET} to spend money on this spike`);
  const cap = Number(e.REAL_PROVIDER_SPEND_CAP_USD);
  if (!(cap > 0 && cap <= 5)) throw new Error("REAL_PROVIDER_SPEND_CAP_USD must be > 0 and <= 5 for this spike");
  const viaProxy = e.DATAFORSEO_AUTH_VIA_PROXY === "true";
  const { seo } = createProviders({
    ...e,
    DATAFORSEO_LOGIN: viaProxy ? "proxy-injected" : e.DATAFORSEO_LOGIN,
    DATAFORSEO_PASSWORD: viaProxy ? "proxy-injected" : e.DATAFORSEO_PASSWORD,
  });
  expect(seo.name).toBe("dataforseo");
  const scope = { orgId: "spike", siteId: "grnded", runId: `spike-${Date.now()}` };

  const report: Record<string, unknown> = { target: TARGET, market: MARKET, capUsd: cap, ranAt: new Date().toISOString(), steps: [] };
  const steps = report.steps as unknown[];
  let total = 0;
  const step = async (name: string, fn: () => Promise<{ data: unknown[]; provenance: { actualUsd?: number }; warnings: string[] }>) => {
    try {
      const r = await fn();
      total += r.provenance.actualUsd ?? 0;
      steps.push({ name, ok: true, rows: r.data.length, actualUsd: r.provenance.actualUsd, warnings: r.warnings, sample: r.data.slice(0, 15) });
    } catch (err) {
      const x = err as { kind?: string; message?: string };
      steps.push({ name, ok: false, kind: x.kind, message: x.message });
    }
  };

  await step("competitors", () => seo.competitors(scope, TARGET, MARKET));
  await step("keyword_ideas", () => seo.keywordIdeas(scope, SEEDS, MARKET));
  await step("serp", () => seo.serp(scope, SERP_QUERY, MARKET));
  report.totalActualUsd = total;

  const dir = fileURLToPath(new URL("../../../spike-output/", import.meta.url));
  mkdirSync(dir, { recursive: true });
  const file = `${dir}dataforseo-${new Date().toISOString().slice(0, 10)}.json`;
  writeFileSync(file, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ file, totalActualUsd: total, steps: steps.map((s) => ({ ...(s as object), sample: undefined })) }, null, 2));
  expect(total).toBeLessThanOrEqual(cap);
});
