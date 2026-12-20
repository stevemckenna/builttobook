import type { Market, Provenance } from "@grnded/domain";

/**
 * Provider contracts (SPEC.md section 5.3). These are Grnded's own normalized
 * shapes, not any vendor's API. Adapters map vendor payloads into them.
 * Unknown values are null, never zero or invented.
 */
export type SiteScope = { orgId: string; siteId: string; runId: string };
export type Result<T> = { data: T; provenance: Provenance; warnings: string[] };
export type CallOptions = { signal?: AbortSignal; timeoutMs?: number };

export type KeywordIdea = {
  query: string;
  normalizedQuery: string;
  volumeEstimate: number | null;
  cpcUsd: number | null;
  difficulty: number | null; // vendor-specific, not a ranking probability
  intent: "informational" | "commercial" | "transactional" | "navigational" | null;
};

export type SerpResult = { position: number; url: string; domain: string; title: string | null; type: string };

export type Competitor = { domain: string; overlapKeywords: number | null; reason: string };

export type Backlink = {
  sourceUrl: string;
  destinationUrl: string;
  rel: string[];
  firstSeen: string | null;
  lastSeen: string | null;
  providerMetric: number | null;
};

export type CrawlRequest = { startUrls: string[]; allowedHosts: string[]; maxPages: number; respectRobots: true };

export type CrawledPage = {
  url: string;
  finalUrl: string;
  status: number;
  redirectChain: string[];
  title: string | null;
  metaDescription: string | null;
  canonical: string | null;
  robotsMeta: string | null;
  h1: string[];
  text: string; // plain text only; untrusted
  links: { href: string; anchor: string; rel: string[] }[];
  images: { src: string; alt: string | null }[];
};

export type StructuredRequest<T> = {
  task: string;
  promptVersion: string;
  input: unknown;
  /** Output is parsed and validated by the caller-supplied parser; never trusted raw. */
  parse: (raw: unknown) => T;
  maxOutputTokens: number;
};

export type FrozenPrompt = { id: string; version: string; text: string; hash: string };

export type GeoResponse = {
  surface: "api";
  modelId: string;
  toolMode: "none" | "web_search";
  answerText: string;
  citations: { url: string; title: string | null }[] | null; // null = not observable
};

export type CmsCapabilities = { drafts: boolean; publish: boolean; customMeta: string[]; idempotencyLookup: boolean };
export type RemotePost = { remoteId: string; status: "draft" | "publish" | "pending"; slug: string; url: string | null; contentHash: string };
export type ApprovedDraft = { title: string; slug: string; html: string; revisionHash: string; approvalId: string };

export interface SeoProvider {
  readonly name: string;
  keywordIdeas(scope: SiteScope, seeds: string[], market: Market, opts?: CallOptions): Promise<Result<KeywordIdea[]>>;
  serp(scope: SiteScope, query: string, market: Market, opts?: CallOptions): Promise<Result<SerpResult[]>>;
  competitors(scope: SiteScope, domain: string, market: Market, opts?: CallOptions): Promise<Result<Competitor[]>>;
  backlinks(scope: SiteScope, domain: string, opts?: CallOptions): Promise<Result<Backlink[]>>;
}
export interface CrawlProvider {
  readonly name: string;
  crawl(scope: SiteScope, input: CrawlRequest, opts?: CallOptions): Promise<Result<CrawledPage[]>>;
}
export interface ModelProvider {
  readonly name: string;
  generate<T>(scope: SiteScope, request: StructuredRequest<T>, opts?: CallOptions): Promise<Result<T>>;
  embed(scope: SiteScope, text: string[], opts?: CallOptions): Promise<Result<number[][]>>;
}
export interface GeoProvider {
  readonly name: string;
  sample(scope: SiteScope, prompt: FrozenPrompt, market: Market, opts?: CallOptions): Promise<Result<GeoResponse>>;
}
export interface CmsProvider {
  readonly name: string;
  capabilities(scope: SiteScope): Promise<CmsCapabilities>;
  getPost(scope: SiteScope, remoteId: string): Promise<RemotePost>;
  upsertDraft(scope: SiteScope, input: ApprovedDraft, idempotencyKey: string): Promise<Result<RemotePost>>;
  publish(scope: SiteScope, remoteId: string, approvalId: string): Promise<Result<RemotePost>>;
}
