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
 * ENABLE_REAL_PROVIDER_CALLS is exactly "true" AND an adapter exists. None exist
 * yet (Phase 0), so any non-mock selection fails closed with not_enabled.
 */
export function createProviders(env: ProviderEnv, fixtures: { site?: FixtureSite } = {}): Providers {
  const realAllowed = env.ENABLE_REAL_PROVIDER_CALLS === "true";
  const pick = (kind: string, selected: string | undefined) => {
    const name = (selected ?? "mock").trim().toLowerCase() || "mock";
    if (name === "mock") return;
    if (!realAllowed) {
      throw new ProviderError("not_enabled", name, `${kind} provider "${name}" requested but real calls are disabled`);
    }
    throw new ProviderError("not_enabled", name, `${kind} provider "${name}" has no adapter yet (unverified)`);
  };
  pick("seo", env.SEO_PROVIDER);
  pick("crawl", env.CRAWL_PROVIDER);
  pick("model", env.MODEL_PROVIDER);
  pick("geo", env.GEO_PROVIDER);
  pick("cms", env.CMS_PROVIDER);
  return {
    seo: new MockSeoProvider(),
    crawl: new MockCrawlProvider(fixtures.site ?? EMPTY_SITE),
    model: new MockModelProvider(),
    geo: new MockGeoProvider(),
    cms: new MockCmsProvider(),
  };
}
