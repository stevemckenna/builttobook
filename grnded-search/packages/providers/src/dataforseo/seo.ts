import { type Market, marketKey } from "@grnded/domain";
import { z } from "zod";
import { ProviderError } from "../errors";
import { requestHash } from "../hash";
import { normalizeKeywordIdeas, normalizeQuery } from "../mock/seo";
import type { Backlink, CallOptions, Competitor, KeywordIdea, Result, SeoProvider, SerpResult, SiteScope } from "../types";
import { DATAFORSEO_PROVIDER, DataForSeoClient } from "./client";

/**
 * Pre-call cost estimates in USD, used only to refuse calls that could breach
 * the spend cap. Deliberately high: the actual charge comes from the response.
 * Labs: "$0.012 per task + $0.00012 per item" (dataforseo.com/pricing, 2026-12-20).
 * SERP Live: $0.002 per 10 results.
 */
export const ESTIMATES = {
  labsTask: 0.012,
  labsPerItem: 0.00012,
  serpLivePer10: 0.002,
} as const;

/**
 * Country names for location_name when a Market has no verified location_code.
 * Location codes are not guessed: Canada's code was not confirmed from the docs.
 */
const COUNTRY_NAMES: Record<string, string> = { CA: "Canada", US: "United States", GB: "United Kingdom", AU: "Australia" };

export function locationParams(market: Market): Record<string, string | number> {
  const language_code = market.language.slice(0, 2);
  if (market.locationCode) return { location_code: market.locationCode, language_code };
  const name = COUNTRY_NAMES[market.country];
  if (!name) throw new ProviderError("not_enabled", DATAFORSEO_PROVIDER, `no location mapping for ${market.country}; set locationCode`);
  return { location_name: name, language_code };
}

const num = z.number().nullable().optional();
const Intent = z.enum(["informational", "commercial", "transactional", "navigational"]);

const LabsKeywordItem = z.object({
  keyword: z.string().min(1),
  keyword_info: z.object({ search_volume: num, cpc: num }).nullable().optional(),
  keyword_properties: z.object({ keyword_difficulty: num }).nullable().optional(),
  search_intent_info: z.object({ main_intent: z.string().nullable().optional() }).nullable().optional(),
});
const LabsResult = z.object({ items: z.array(z.unknown()).nullable().optional() });

const SerpItem = z.object({
  type: z.string(),
  rank_group: z.number().int().positive().optional(),
  rank_absolute: z.number().int().positive().optional(),
  url: z.string().nullable().optional(),
  domain: z.string().nullable().optional(),
  title: z.string().nullable().optional(),
  breadcrumb: z.string().nullable().optional(),
});

const CompetitorItem = z.object({
  domain: z.string().min(1),
  intersections: z.number().int().nonnegative().nullable().optional(),
});

/** Items that fail validation are dropped and counted, never coerced to zero. */
function parseItems<T>(schema: z.ZodType<T>, result: unknown[], warnings: string[]): T[] {
  const first = LabsResult.safeParse(result[0] ?? { items: [] });
  if (!first.success) throw new ProviderError("bad_response", DATAFORSEO_PROVIDER, "result block failed validation");
  const out: T[] = [];
  let dropped = 0;
  for (const raw of first.data.items ?? []) {
    const p = schema.safeParse(raw);
    if (p.success) out.push(p.data);
    else dropped++;
  }
  if (dropped) warnings.push(`${dropped} item(s) failed validation and were dropped`);
  return out;
}

export function mapKeywordItem(i: z.infer<typeof LabsKeywordItem>): KeywordIdea {
  const vol = i.keyword_info?.search_volume;
  const cpc = i.keyword_info?.cpc;
  const kd = i.keyword_properties?.keyword_difficulty;
  const intent = Intent.safeParse(i.search_intent_info?.main_intent);
  return {
    query: i.keyword,
    normalizedQuery: normalizeQuery(i.keyword),
    volumeEstimate: typeof vol === "number" && vol >= 0 ? Math.round(vol) : null,
    cpcUsd: typeof cpc === "number" && cpc >= 0 ? cpc : null,
    difficulty: typeof kd === "number" && kd >= 0 && kd <= 100 ? kd : null,
    intent: intent.success ? intent.data : null,
  };
}

/**
 * Live responses (2026-12-20) gave Google redirect links (`google.com/goto?...`)
 * with `domain: "google.com"`; the real site was only in `breadcrumb`. We ask for
 * resolved URLs and, if a redirect still comes back, take the origin from the
 * breadcrumb so the domain is never reported as google.com.
 */
export function mapSerpItem(i: z.infer<typeof SerpItem>, warnings: string[]): SerpResult | null {
  if (i.type !== "organic" || !i.rank_group || !i.url) return null;
  let url = i.url;
  let domain = i.domain ?? null;
  let host: string | null = null;
  try {
    host = new URL(url).hostname;
  } catch {
    return null;
  }
  const isRedirect = /(^|\.)google\.[a-z.]+$/.test(host) && new URL(url).pathname.startsWith("/goto");
  if (isRedirect) {
    const origin = i.breadcrumb?.match(/^https?:\/\/[^\s/›]+/)?.[0];
    if (!origin) {
      warnings.push(`position ${i.rank_group}: unresolved Google redirect dropped`);
      return null;
    }
    url = origin;
    domain = new URL(origin).hostname;
    warnings.push(`position ${i.rank_group}: URL is the site origin from the breadcrumb, not the exact page`);
  }
  if (!domain || /(^|\.)google\.[a-z.]+$/.test(domain)) domain = new URL(url).hostname;
  return { position: i.rank_group, url, domain: domain.replace(/^www\./, ""), title: i.title ?? null, type: i.type };
}

/**
 * "suggestions" (default): Labs keyword_suggestions, one task per seed. Results
 * always contain the seed phrase, so they stay on-topic. Live test 2026-12-20:
 * keyword_ideas on employer hiring seeds drifted to job-seeker terms
 * ("indeed jobs toronto"), the opposite side of the market.
 * "ideas": Labs keyword_ideas, one task for all seeds, broader category matches.
 */
export type KeywordStrategy = "suggestions" | "ideas";

export type DataForSeoProviderOptions = {
  now?: () => Date;
  keywordLimit?: number;
  competitorLimit?: number;
  keywordStrategy?: KeywordStrategy;
  /** Max seeds per keywordIdeas call in "suggestions" mode (each seed is a paid task). */
  maxSeeds?: number;
};

export class DataForSeoProvider implements SeoProvider {
  readonly name = DATAFORSEO_PROVIDER;
  private readonly now: () => Date;
  private readonly keywordLimit: number;
  private readonly competitorLimit: number;
  private readonly keywordStrategy: KeywordStrategy;
  private readonly maxSeeds: number;
  constructor(private readonly client: DataForSeoClient, opts: DataForSeoProviderOptions = {}) {
    this.now = opts.now ?? (() => new Date());
    this.keywordLimit = opts.keywordLimit ?? 50;
    this.competitorLimit = opts.competitorLimit ?? 20;
    this.keywordStrategy = opts.keywordStrategy ?? "suggestions";
    this.maxSeeds = opts.maxSeeds ?? 10;
  }

  private async call<T>(
    endpoint: string,
    path: string,
    task: Record<string, unknown>,
    estimateUsd: number,
    opts: CallOptions | undefined,
    map: (result: unknown[], warnings: string[]) => T,
  ): Promise<Result<T>> {
    const { result, costUsd } = await this.client.live(path, task, estimateUsd, opts?.signal);
    const warnings: string[] = [];
    const data = map(result, warnings);
    return {
      data,
      warnings,
      provenance: {
        provider: this.name,
        endpoint,
        fetchedAt: this.now().toISOString(),
        requestHash: requestHash(this.name, endpoint, task),
        estimatedUsd: estimateUsd,
        actualUsd: costUsd,
        mock: false,
      },
    };
  }

  async keywordIdeas(scope: SiteScope, seeds: string[], market: Market, opts?: CallOptions): Promise<Result<KeywordIdea[]>> {
    void scope;
    const keywords = [...new Set(seeds.map(normalizeQuery))].filter(Boolean);
    if (!keywords.length) throw new ProviderError("bad_response", this.name, "no seed keywords");
    const loc = locationParams(market);
    if (this.keywordStrategy === "ideas") {
      const task = { keywords: keywords.slice(0, 200), ...loc, limit: this.keywordLimit };
      const estimate = ESTIMATES.labsTask + ESTIMATES.labsPerItem * this.keywordLimit;
      return this.call("labs.keyword_ideas", "/v3/dataforseo_labs/google/keyword_ideas/live", task, estimate, opts, (r, w) =>
        normalizeKeywordIdeas(this.name, parseItems(LabsKeywordItem, r, w).map(mapKeywordItem)),
      );
    }
    if (keywords.length > this.maxSeeds) {
      throw new ProviderError("not_enabled", this.name, `${keywords.length} seeds exceeds the ${this.maxSeeds}-seed limit per call`);
    }
    const perSeed = Math.max(1, Math.ceil(this.keywordLimit / keywords.length));
    const estimate = ESTIMATES.labsTask + ESTIMATES.labsPerItem * perSeed;
    const byQuery = new Map<string, KeywordIdea>();
    const warnings: string[] = [];
    let actualUsd = 0;
    let estimatedUsd = 0;
    const tasks: unknown[] = [];
    for (const keyword of keywords) {
      const task = { keyword, ...loc, limit: perSeed, order_by: ["keyword_info.search_volume,desc"] };
      tasks.push(task);
      estimatedUsd += estimate;
      const r = await this.call("labs.keyword_suggestions", "/v3/dataforseo_labs/google/keyword_suggestions/live", task, estimate, opts, (res, w) =>
        normalizeKeywordIdeas(this.name, parseItems(LabsKeywordItem, res, w).map(mapKeywordItem)),
      );
      actualUsd += r.provenance.actualUsd ?? 0;
      warnings.push(...r.warnings.map((x) => `${keyword}: ${x}`));
      for (const idea of r.data) if (!byQuery.has(idea.normalizedQuery)) byQuery.set(idea.normalizedQuery, idea);
    }
    const data = [...byQuery.values()].sort((a, b) => (b.volumeEstimate ?? -1) - (a.volumeEstimate ?? -1));
    return {
      data,
      warnings,
      provenance: {
        provider: this.name,
        endpoint: "labs.keyword_suggestions",
        fetchedAt: this.now().toISOString(),
        requestHash: requestHash(this.name, "labs.keyword_suggestions", tasks),
        estimatedUsd,
        actualUsd,
        mock: false,
      },
    };
  }

  serp(scope: SiteScope, query: string, market: Market, opts?: CallOptions) {
    void scope;
    const task = {
      keyword: normalizeQuery(query),
      ...locationParams(market),
      device: market.device ?? "desktop",
      depth: 10,
      resolve_goto_urls: true,
    };
    return this.call("serp.google.organic.live", "/v3/serp/google/organic/live/regular", task, ESTIMATES.serpLivePer10, opts, (r, w) =>
      parseItems(SerpItem, r, w)
        .map((i) => mapSerpItem(i, w))
        .filter((x): x is SerpResult => x !== null),
    );
  }

  competitors(scope: SiteScope, domain: string, market: Market, opts?: CallOptions) {
    void scope;
    const task = { target: domain, ...locationParams(market), limit: this.competitorLimit, exclude_top_domains: true };
    const estimate = ESTIMATES.labsTask + ESTIMATES.labsPerItem * this.competitorLimit;
    return this.call("labs.competitors_domain", "/v3/dataforseo_labs/google/competitors_domain/live", task, estimate, opts, (r, w) =>
      parseItems(CompetitorItem, r, w)
        .filter((c) => c.domain !== domain)
        .map((c): Competitor => ({
          domain: c.domain,
          overlapKeywords: c.intersections ?? null,
          reason: `shares ranking keywords in ${marketKey(market)} (DataForSEO Labs)`,
        })),
    );
  }

  backlinks(_scope: SiteScope, _domain: string, _opts?: CallOptions): Promise<Result<Backlink[]>> {
    void _scope;
    void _domain;
    void _opts;
    // The Backlinks API is a separate DataForSEO subscription; not adopted.
    return Promise.reject(new ProviderError("not_enabled", this.name, "backlinks are not enabled for DataForSEO"));
  }
}
