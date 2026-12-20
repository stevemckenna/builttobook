import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";
import { createProviders } from "../src/registry";

// One SERP call (~$0.002). Same opt-in rules as dataforseo.spike.ts.
it("SERP only", async () => {
  if (process.env.SPIKE_CONFIRM !== "grndedagency.com") throw new Error("set SPIKE_CONFIRM");
  const { seo } = createProviders({ ...process.env, DATAFORSEO_LOGIN: "proxy-injected", DATAFORSEO_PASSWORD: "proxy-injected" });
  const r = await seo.serp({ orgId: "spike", siteId: "grnded", runId: "serp" }, process.env.SPIKE_QUERY ?? "construction recruiting firms", {
    country: (process.env.SPIKE_COUNTRY ?? "US").toUpperCase(),
    language: "en",
  });
  writeFileSync(fileURLToPath(new URL("../../../spike-output/serp-only.json", import.meta.url)), JSON.stringify({ usd: r.provenance.actualUsd, warnings: r.warnings, rows: r.data.map((x) => [x.position, x.domain]) }));
  expect(r.data.length).toBeGreaterThan(0);
});
