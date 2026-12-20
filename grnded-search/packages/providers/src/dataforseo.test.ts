import { describe, expect, it } from "vitest";
import { ProviderError } from "./errors";
import { DataForSeoClient, type FetchLike, SpendGuard, throwForCode } from "./dataforseo/client";
import { DataForSeoProvider, locationParams } from "./dataforseo/seo";

const scope = { orgId: "o", siteId: "s", runId: "r" };
const CA = { country: "CA", language: "en" };
const LOGIN = "fixture-login";
const PASSWORD = ["fixture", "credential", "not", "real"].join("-"); // synthetic test value

type Call = { url: string; headers: Record<string, string>; body: unknown };

function fakeFetch(respond: (call: Call) => { status?: number; body: unknown }) {
  const calls: Call[] = [];
  const f: FetchLike = async (url, init) => {
    const call = { url, headers: init.headers, body: JSON.parse(init.body) };
    calls.push(call);
    const r = respond(call);
    return { status: r.status ?? 200, json: async () => r.body };
  };
  return { f, calls };
}

const envelope = (items: unknown[], cost = 0.0125, code = 20000) => ({
  status_code: 20000,
  status_message: "Ok.",
  cost,
  tasks: [{ id: "t1", status_code: code, status_message: code === 20000 ? "Ok." : "error", cost, result: [{ items }] }],
});

function provider(respond: Parameters<typeof fakeFetch>[0], capUsd = 1, strategy: "suggestions" | "ideas" = "suggestions") {
  const { f, calls } = fakeFetch(respond);
  const guard = new SpendGuard(capUsd * 1_000_000);
  const client = new DataForSeoClient({ login: LOGIN, password: PASSWORD, guard, fetch: f });
  return { p: new DataForSeoProvider(client, { now: () => new Date("2026-12-20T00:00:00Z"), keywordStrategy: strategy }), calls, guard };
}

describe("DataForSEO adapter", () => {
  it("sends Basic auth and one keyword_suggestions task per unique seed", async () => {
    const { p, calls } = provider(() => ({ body: envelope([]) }));
    await p.keywordIdeas(scope, ["Construction Recruiting", "construction recruiting", "hire electricians"], CA);
    expect(calls).toHaveLength(2);
    expect(calls[0]!.url).toBe("https://api.dataforseo.com/v3/dataforseo_labs/google/keyword_suggestions/live");
    expect(calls[0]!.headers.Authorization).toBe(`Basic ${Buffer.from(`${LOGIN}:${PASSWORD}`).toString("base64")}`);
    expect(calls[0]!.body).toEqual([
      { keyword: "construction recruiting", location_name: "Canada", language_code: "en", limit: 25, order_by: ["keyword_info.search_volume,desc"] },
    ]);
  });

  it("merges seeds, dedupes and sorts by volume with unknown volumes last", async () => {
    const { p } = provider((c) => {
      const seed = (c.body as { keyword: string }[])[0]!.keyword;
      return {
        body: envelope(
          seed === "a"
            ? [{ keyword: "a one", keyword_info: { search_volume: 10 } }, { keyword: "shared", keyword_info: { search_volume: 500 } }]
            : [{ keyword: "Shared", keyword_info: { search_volume: 500 } }, { keyword: "b unknown", keyword_info: { search_volume: null } }],
          0.013,
        ),
      };
    });
    const r = await p.keywordIdeas(scope, ["a", "b"], CA);
    expect(r.data.map((k) => k.query)).toEqual(["shared", "a one", "b unknown"]);
    expect(r.provenance.actualUsd).toBeCloseTo(0.026);
    expect(r.provenance.endpoint).toBe("labs.keyword_suggestions");
  });

  it("caps the number of paid seed tasks per call", async () => {
    const { p, calls } = provider(() => ({ body: envelope([]) }));
    await expect(p.keywordIdeas(scope, Array.from({ length: 11 }, (_, i) => `seed ${i}`), CA)).rejects.toMatchObject({ kind: "not_enabled" });
    expect(calls).toHaveLength(0);
  });

  it("maps keyword items and keeps unknowns as null, never zero", async () => {
    const { p } = provider(
      () => ({
      body: envelope([
        {
          keyword: "fractional cmo calgary",
          keyword_info: { search_volume: 90, cpc: 6.5 },
          keyword_properties: { keyword_difficulty: 12 },
          search_intent_info: { main_intent: "commercial" },
        },
        { keyword: "growth officer", keyword_info: { search_volume: null, cpc: null }, keyword_properties: null, search_intent_info: null },
        { nope: true },
      ]),
      }),
      1,
      "ideas",
    );
    const r = await p.keywordIdeas(scope, ["fractional cmo"], CA);
    expect(r.data).toEqual([
      { query: "fractional cmo calgary", normalizedQuery: "fractional cmo calgary", volumeEstimate: 90, cpcUsd: 6.5, difficulty: 12, intent: "commercial" },
      { query: "growth officer", normalizedQuery: "growth officer", volumeEstimate: null, cpcUsd: null, difficulty: null, intent: null },
    ]);
    expect(r.warnings).toContain("1 item(s) failed validation and were dropped");
    expect(r.provenance).toMatchObject({ provider: "dataforseo", mock: false, actualUsd: 0.0125, endpoint: "labs.keyword_ideas" });
  });

  it("maps organic SERP rows only", async () => {
    const { p } = provider(() => ({
      body: envelope([
        { type: "ai_overview", rank_group: 1, rank_absolute: 1 },
        { type: "organic", rank_group: 1, rank_absolute: 2, url: "https://a.example/", domain: "a.example", title: "A" },
        { type: "organic", rank_group: 2, rank_absolute: 3, url: "https://b.example/", domain: "b.example" },
      ]),
    }));
    const r = await p.serp(scope, "fractional cmo", CA);
    expect(r.data).toEqual([
      { position: 1, url: "https://a.example/", domain: "a.example", title: "A", type: "organic" },
      { position: 2, url: "https://b.example/", domain: "b.example", title: null, type: "organic" },
    ]);
  });

  it("never reports a Google redirect as the ranking domain", async () => {
    const { p, calls } = provider(() => ({
      body: envelope([
        { type: "organic", rank_group: 1, url: "https://google.com/goto?url=abc", domain: "google.com", title: "A", breadcrumb: "https://www.rival.example › Offerings" },
        { type: "organic", rank_group: 2, url: "https://google.com/goto?url=def", domain: "google.com", title: "B", breadcrumb: null },
        { type: "organic", rank_group: 3, url: "https://other.example/page", domain: "other.example", title: "C" },
      ]),
    }));
    const r = await p.serp(scope, "fractional cmo calgary", CA);
    expect((calls[0]!.body as Record<string, unknown>[])[0]!.resolve_goto_urls).toBe(true);
    expect(r.data.map((x) => [x.position, x.domain, x.url])).toEqual([
      [1, "rival.example", "https://www.rival.example"],
      [3, "other.example", "https://other.example/page"],
    ]);
    expect(r.warnings.join(" ")).toMatch(/breadcrumb/);
    expect(r.warnings.join(" ")).toMatch(/position 2: unresolved/);
  });

  it("drops the target itself from competitors", async () => {
    const { p } = provider(() => ({ body: envelope([{ domain: "grndedagency.com", intersections: 99 }, { domain: "rival.example", intersections: 7 }]) }));
    const r = await p.competitors(scope, "grndedagency.com", CA);
    expect(r.data.map((c) => [c.domain, c.overlapKeywords])).toEqual([["rival.example", 7]]);
  });

  it("refuses a call that would breach the spend cap, before any request", async () => {
    // keyword_suggestions estimate for one seed is about $0.018, above a $0.01 cap.
    const { p, calls } = provider(() => ({ body: envelope([]) }), 0.01);
    await expect(p.keywordIdeas(scope, ["x"], CA)).rejects.toMatchObject({ kind: "not_enabled" });
    expect(calls).toHaveLength(0);
  });

  it("records actual vendor cost against the cap", async () => {
    const { p, guard } = provider(() => ({ body: envelope([], 0.02) }), 0.041);
    await p.serp(scope, "a", CA);
    expect(guard.spent).toBe(20_000);
    await p.serp(scope, "b", CA);
    await expect(p.serp(scope, "c", CA)).rejects.toMatchObject({ kind: "not_enabled" });
  });

  it("maps vendor error codes to normalized kinds", () => {
    const kind = (c: number) => {
      try {
        throwForCode(c);
        return "ok";
      } catch (e) {
        return (e as ProviderError).kind;
      }
    };
    expect([20000, 40100, 40200, 40201, 40202, 40501, 50000].map(kind)).toEqual([
      "ok", "auth", "not_enabled", "not_enabled", "rate_limited", "bad_response", "unavailable",
    ]);
  });

  it("treats task-level errors and malformed envelopes as failures", async () => {
    const bad = provider(() => ({ body: envelope([], 0, 40501) }));
    await expect(bad.p.serp(scope, "a", CA)).rejects.toMatchObject({ kind: "bad_response" });
    const junk = provider(() => ({ body: "<html>" }));
    await expect(junk.p.serp(scope, "a", CA)).rejects.toMatchObject({ kind: "bad_response" });
    const http401 = provider(() => ({ status: 401, body: {} }));
    await expect(http401.p.serp(scope, "a", CA)).rejects.toMatchObject({ kind: "auth" });
  });

  it("never puts the password in an error message", async () => {
    const { p } = provider(() => ({ body: envelope([], 0, 40100) }));
    const err = (await p.serp(scope, "a", CA).then(() => new Error("expected failure"), (e: unknown) => e)) as Error;
    expect(String(err.message)).not.toContain(PASSWORD);
  });

  it("does not guess location codes", () => {
    expect(locationParams({ country: "CA", language: "en", locationCode: 1234 })).toEqual({ location_code: 1234, language_code: "en" });
    expect(() => locationParams({ country: "NZ", language: "en" })).toThrow(ProviderError);
  });

  it("does not offer backlinks", async () => {
    const { p, calls } = provider(() => ({ body: envelope([]) }));
    await expect(p.backlinks(scope, "grndedagency.com")).rejects.toMatchObject({ kind: "not_enabled" });
    expect(calls).toHaveLength(0);
  });
});
