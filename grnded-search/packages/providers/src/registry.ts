import { DataForSeoClient, type FetchLike, SpendGuard } from "./dataforseo/client";
import { DataForSeoProvider } from "./dataforseo/seo";
import { ProviderError } from "./errors";
import { MockCmsProvider } from "./mock/cms";
import { MockCrawlProvider, type FixtureSite } from "./mock/crawl";
import { MockGeoProvider } from "./mock/geo";
import { MockModelProvider } from "./mock/model";
import { MockSeoProvider } from "./mock/seo";
import type { CmsProvider, CrawlProvider, GeoProvider, ModelProvider, SeoProvider } from "./types";

export type ProviderEnv = {
  SEO_PROVIDER?: string;
  CRAWL_PROVIDER?: string;
  MODEL_PROVIDER?: string;
  GEO_PROVIDER?: string;
  CMS_PROVIDER?: string;
  ENABLE_REAL_PROVIDER_CALLS?: string;
  DATAFORSEO_LOGIN?: string;
  DATAFORSEO_PASSWORD?: string;
  /** Hard per-process cap in USD for real SEO calls. Required for any real adapter. */
  REAL_PROVIDER_SPEND_CAP_USD?: string;
  /** Total keyword rows wanted per keywordIdeas call (split across seeds). Default 50. */
  DATAFORSEO_KEYWORD_LIMIT?: string;
};

export type Providers = {
  seo: SeoProvider;
  crawl: CrawlProvider;
  model: ModelProvider;
  geo: GeoProvider;
  cms: CmsProvider;
};

const EMPTY_SITE: FixtureSite = { pages: {}, robotsDisallow: [], sitemap: [] };

/**
 * Mock is the default for every provider. A real adapter is only reachable when
 * ENABLE_REAL_PROVIDER_CALLS is exactly "true" AND an adapter exists AND a
 * positive spend cap is set. The only real adapter so far is SEO "dataforseo".
 * Anything else fails closed with not_enabled.
 */
export function createProviders(
  env: ProviderEnv,
  fixtures: { site?: FixtureSite } = {},
  deps: { fetch?: FetchLike } = {},
): Providers {
  const realAllowed = env.ENABLE_REAL_PROVIDER_CALLS === "true";
  const norm = (s: string | undefined) => (s ?? "mock").trim().toLowerCase() || "mock";
  const pick = (kind: string, selected: string | undefined, adapters: string[] = []) => {
    const name = norm(selected);
    if (name === "mock") return;
    if (!realAllowed) {
      throw new ProviderError("not_enabled", name, `${kind} provider "${name}" requested but real calls are disabled`);
    }
    if (!adapters.includes(name)) {
      throw new ProviderError("not_enabled", name, `${kind} provider "${name}" has no adapter yet (unverified)`);
    }
  };
  pick("seo", env.SEO_PROVIDER, ["dataforseo"]);
  pick("crawl", env.CRAWL_PROVIDER);
  pick("model", env.MODEL_PROVIDER);
  pick("geo", env.GEO_PROVIDER);
  pick("cms", env.CMS_PROVIDER);
  let seo: SeoProvider = new MockSeoProvider();
  if (norm(env.SEO_PROVIDER) === "dataforseo") {
    const capUsd = Number(env.REAL_PROVIDER_SPEND_CAP_USD);
    if (!Number.isFinite(capUsd) || capUsd <= 0 || capUsd > 100) {
      throw new ProviderError("not_enabled", "dataforseo", "REAL_PROVIDER_SPEND_CAP_USD must be set between 0 and 100");
    }
    const client = new DataForSeoClient({
      login: env.DATAFORSEO_LOGIN ?? "",
      password: env.DATAFORSEO_PASSWORD ?? "",
      guard: new SpendGuard(Math.round(capUsd * 1_000_000)),
      fetch: deps.fetch,
    });
    const kwLimit = Number(env.DATAFORSEO_KEYWORD_LIMIT ?? 50);
    seo = new DataForSeoProvider(client, { keywordLimit: Number.isInteger(kwLimit) && kwLimit > 0 && kwLimit <= 500 ? kwLimit : 50 });
  }
  return {
    seo,
    crawl: new MockCrawlProvider(fixtures.site ?? EMPTY_SITE),
    model: new MockModelProvider(),
    geo: new MockGeoProvider(),
    cms: new MockCmsProvider(),
  };
}
