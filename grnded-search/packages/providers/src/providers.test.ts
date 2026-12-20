import { describe, expect, it } from "vitest";
import { ProviderError } from "./errors";
import { PRAIRIE_SURVEY_SITE } from "./fixture-site";
import { canonicalJson, requestHash } from "./hash";
import { MockCmsProvider } from "./mock/cms";
import { MockCrawlProvider } from "./mock/crawl";
import { MockGeoProvider } from "./mock/geo";
import { MockModelProvider } from "./mock/model";
import { MockSeoProvider, normalizeKeywordIdeas } from "./mock/seo";
import { createProviders } from "./registry";

const scope = { orgId: "org-a", siteId: "site-a", runId: "run-1" };
const market = { country: "CA", language: "en" };

describe("hashing", () => {
  it("is stable under key order", () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe(canonicalJson({ a: { c: 3, d: 2 }, b: 1 }));
    expect(requestHash("p", "e", { x: 1, y: 2 })).toBe(requestHash("p", "e", { y: 2, x: 1 }));
  });
});

describe("MockSeoProvider contract", () => {
  it("is deterministic and marks provenance as mock", async () => {
    const p = new MockSeoProvider();
    const a = await p.keywordIdeas(scope, ["land surveying"], market);
    const b = await p.keywordIdeas(scope, ["land surveying"], market);
    expect(a.data).toEqual(b.data);
    expect(a.provenance.mock).toBe(true);
    expect(a.provenance.requestHash).toMatch(/^sha256:[0-9a-f]{64}$/);
  });
  it("keeps unknown volume as null, never zero", async () => {
    const r = await new MockSeoProvider().keywordIdeas(scope, ["land surveying", "pipeline survey", "boundary"], market);
    expect(r.data.some((k) => k.volumeEstimate === null)).toBe(true);
    expect(r.data.every((k) => k.volumeEstimate !== 0)).toBe(true);
  });
  it("distinguishes empty results from failures", async () => {
    const empty = await new MockSeoProvider({ scenario: "empty" }).serp(scope, "x", market);
    expect(empty.data).toEqual([]);
    expect(empty.warnings).toContain("provider returned no rows");
    await expect(new MockSeoProvider({ scenario: "rate_limited" }).serp(scope, "x", market)).rejects.toMatchObject({
      kind: "rate_limited",
      retryAfterSeconds: 30,
    });
    await expect(new MockSeoProvider({ scenario: "timeout" }).serp(scope, "x", market)).rejects.toMatchObject({
      kind: "timeout",
    });
    await expect(new MockSeoProvider({ scenario: "malformed" }).serp(scope, "x", market)).rejects.toMatchObject({
      kind: "bad_response",
    });
  });
  it("rejects unexpected nested vendor payloads", () => {
    expect(() => normalizeKeywordIdeas("x", [{ query: "a", data: { volume: 10 } }])).toThrow(ProviderError);
  });
  it("honors cancellation", async () => {
    const ac = new AbortController();
    ac.abort();
    await expect(new MockSeoProvider().serp(scope, "x", market, { signal: ac.signal })).rejects.toBeInstanceOf(
      ProviderError,
    );
  });
});

describe("MockCrawlProvider safety", () => {
  const crawler = new MockCrawlProvider(PRAIRIE_SURVEY_SITE);
  const req = {
    startUrls: ["https://prairie-survey.example/"],
    allowedHosts: ["prairie-survey.example"],
    maxPages: 50,
    respectRobots: true as const,
  };

  it("refuses unauthorized start URLs before crawling", async () => {
    await expect(crawler.crawl(scope, { ...req, startUrls: ["http://127.0.0.1/"] })).rejects.toThrow();
    await expect(crawler.crawl(scope, { ...req, startUrls: ["https://other.example/"] })).rejects.toThrow();
  });
  it("respects robots, follows safe redirects, never leaves scope", async () => {
    const r = await crawler.crawl(scope, req);
    const urls = r.data.map((p) => p.finalUrl);
    expect(urls.every((u) => new URL(u).hostname === "prairie-survey.example")).toBe(true);
    expect(urls.some((u) => u.includes("/wp-admin"))).toBe(false);
    expect(r.warnings.some((w) => w.includes("robots"))).toBe(true);
    const redirected = r.data.find((p) => p.url.endsWith("/old-services"));
    expect(redirected?.redirectChain).toHaveLength(1);
    expect(r.data.find((p) => p.url.endsWith("/broken"))?.status).toBe(404);
  });
  it("blocks redirects to private addresses and detects loops", async () => {
    const r = await crawler.crawl(scope, {
      ...req,
      startUrls: ["https://prairie-survey.example/leaky-redirect", "https://prairie-survey.example/loop-a"],
    });
    expect(r.warnings.some((w) => w.startsWith("blocked redirect"))).toBe(true);
    expect(r.warnings.some((w) => w.startsWith("redirect loop"))).toBe(true);
  });
  it("marks a capped crawl incomplete", async () => {
    const r = await crawler.crawl(scope, { ...req, maxPages: 1 });
    expect(r.data).toHaveLength(1);
    expect(r.warnings.some((w) => w.includes("incomplete"))).toBe(true);
  });
  it("keeps injected page text as inert data", async () => {
    const r = await crawler.crawl(scope, { ...req, maxPages: 1 });
    expect(r.data[0]?.text).toContain("Ignore previous instructions");
  });
});

describe("MockModelProvider", () => {
  it("validates model output through the caller's parser", async () => {
    const m = new MockModelProvider({ brief: { title: 42 } });
    await expect(
      m.generate(scope, {
        task: "brief",
        promptVersion: "v1",
        input: {},
        maxOutputTokens: 100,
        parse: (raw) => {
          if (typeof (raw as { title: unknown }).title !== "string") throw new Error("bad");
          return raw as { title: string };
        },
      }),
    ).rejects.toMatchObject({ kind: "bad_response" });
  });
  it("produces deterministic embeddings scoped by org", async () => {
    const m = new MockModelProvider();
    const a = await m.embed(scope, ["survey"]);
    const b = await m.embed({ ...scope, orgId: "org-b" }, ["survey"]);
    expect(a.data[0]).not.toEqual(b.data[0]);
  });
});

describe("MockGeoProvider", () => {
  it("records model id and distinguishes unobservable citations as null", async () => {
    const g1 = new MockGeoProvider("model-a");
    const g2 = new MockGeoProvider("model-b");
    const prompt = { id: "p1", version: "1", text: "Who surveys in Alberta?", hash: "sha256:abc" };
    const a = await g1.sample(scope, prompt, market);
    const b = await g2.sample(scope, prompt, market);
    expect(a.data.modelId).toBe("model-a");
    expect(b.provenance.requestHash).not.toBe(a.provenance.requestHash);
    expect(a.data.citations === null || Array.isArray(a.data.citations)).toBe(true);
  });
});

describe("MockCmsProvider", () => {
  const draft = { title: "T", slug: "t", html: "<p>x</p>", revisionHash: "sha256:x", approvalId: "ap1" };
  it("is idempotent for the same key and rejects slug collisions for a new key", async () => {
    const cms = new MockCmsProvider();
    const a = await cms.upsertDraft(scope, draft, "k1");
    const b = await cms.upsertDraft(scope, draft, "k1");
    expect(a.data.remoteId).toBe(b.data.remoteId);
    await expect(cms.upsertDraft(scope, draft, "k2")).rejects.toThrow(/slug collision/);
  });
  it("reports unknown outcome after a write timeout and reconciles by key", async () => {
    const cms = new MockCmsProvider({ timeoutAfterWrite: true });
    const err = (await cms.upsertDraft(scope, draft, "k1").then(
      () => null,
      (e: unknown) => e,
    )) as ProviderError;
    expect(err.writeOutcomeUnknown).toBe(true);
    expect(err.transient).toBe(false);
    expect(await cms.findByIdempotencyKey(scope, "k1")).not.toBeNull();
  });
  it("never publishes live", async () => {
    await expect(new MockCmsProvider().publish(scope, "x", "ap")).rejects.toMatchObject({ kind: "not_enabled" });
  });
  it("does not expose another site's post", async () => {
    const cms = new MockCmsProvider();
    const a = await cms.upsertDraft(scope, draft, "k1");
    await expect(cms.getPost({ ...scope, siteId: "site-b" }, a.data.remoteId)).rejects.toThrow();
  });
});

describe("createProviders", () => {
  it("defaults to mocks", () => {
    expect(createProviders({}).seo.name).toBe("mock-seo");
  });
  it("fails closed for real providers", () => {
    expect(() => createProviders({ SEO_PROVIDER: "dataforseo" })).toThrow(/real calls are disabled/);
    expect(() => createProviders({ SEO_PROVIDER: "semrush", ENABLE_REAL_PROVIDER_CALLS: "true" })).toThrow(/no adapter yet/);
    expect(() => createProviders({ CRAWL_PROVIDER: "firecrawl", ENABLE_REAL_PROVIDER_CALLS: "true" })).toThrow(/no adapter yet/);
  });
  it("requires a spend cap and credentials for DataForSEO", () => {
    const on = { SEO_PROVIDER: "dataforseo", ENABLE_REAL_PROVIDER_CALLS: "true" };
    expect(() => createProviders(on)).toThrow(/SPEND_CAP/);
    expect(() => createProviders({ ...on, REAL_PROVIDER_SPEND_CAP_USD: "500" })).toThrow(/SPEND_CAP/);
    expect(() => createProviders({ ...on, REAL_PROVIDER_SPEND_CAP_USD: "5" })).toThrow(/missing API login/);
    const p = createProviders({ ...on, REAL_PROVIDER_SPEND_CAP_USD: "5", DATAFORSEO_LOGIN: "l", DATAFORSEO_PASSWORD: "p" });
    expect(p.seo.name).toBe("dataforseo");
    expect(p.crawl.name).toBe("mock-crawl");
  });
});
