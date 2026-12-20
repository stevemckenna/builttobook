import { assertFetchableUrl, DomainError, normalizeUrl } from "@grnded/domain";
import type { CallOptions, CrawledPage, CrawlProvider, CrawlRequest, SiteScope } from "../types";
import { MockBase, type MockOptions } from "./common";

export type FixturePage = Omit<CrawledPage, "url" | "finalUrl" | "redirectChain"> & {
  redirectTo?: string;
};
export type FixtureSite = {
  pages: Record<string, FixturePage>;
  robotsDisallow: string[];
  sitemap: string[];
};

const MAX_REDIRECTS = 5;

/**
 * Crawls an in-memory synthetic site. Enforces the same safety rules the
 * real crawler must: authorized hosts, robots disallow, redirect cap,
 * page cap, and re-validation of every redirect hop.
 */
export class MockCrawlProvider extends MockBase implements CrawlProvider {
  constructor(private readonly site: FixtureSite, opts: MockOptions = {}) {
    super("mock-crawl", opts);
  }

  async crawl(scope: SiteScope, input: CrawlRequest, opts?: CallOptions) {
    const policy = { allowedHosts: input.allowedHosts };
    for (const u of input.startUrls) assertFetchableUrl(u, policy); // reject before doing any work
    const warnings: string[] = [];
    const result = await this.run(
      "crawl",
      { startUrls: input.startUrls, maxPages: input.maxPages },
      opts,
      () => {
        const out: CrawledPage[] = [];
        const queue = [...input.startUrls, ...this.site.sitemap].map((u) => normalizeUrl(u));
        const seen = new Set<string>();
        while (queue.length && out.length < input.maxPages) {
          const url = queue.shift()!;
          if (seen.has(url)) continue;
          seen.add(url);
          const path = new URL(url).pathname;
          if (this.site.robotsDisallow.some((d) => path.startsWith(d))) {
            warnings.push(`skipped by robots.txt: ${path}`);
            continue;
          }
          const fetched = this.follow(url, policy, warnings);
          if (!fetched) continue;
          out.push(fetched);
          for (const l of fetched.links) {
            try {
              const abs = normalizeUrl(new URL(l.href, fetched.finalUrl).toString());
              assertFetchableUrl(abs, policy);
              if (!seen.has(abs)) queue.push(abs);
            } catch {
              // external or unsafe links are recorded on the page, not followed
            }
          }
        }
        if (queue.some((u) => !seen.has(u))) warnings.push(`page cap ${input.maxPages} reached; crawl incomplete`);
        void scope;
        return out;
      },
      [] as CrawledPage[],
    );
    return { ...result, warnings: [...result.warnings, ...warnings] };
  }

  private follow(start: string, policy: { allowedHosts: string[] }, warnings: string[]): CrawledPage | null {
    const chain: string[] = [];
    let current = start;
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const page = this.site.pages[current];
      if (!page) {
        return emptyPage(start, current, chain, 404);
      }
      if (!page.redirectTo) {
        const { redirectTo: _r, ...rest } = page;
        return { ...rest, url: start, finalUrl: current, redirectChain: chain };
      }
      chain.push(current);
      const next = normalizeUrl(new URL(page.redirectTo, current).toString());
      try {
        assertFetchableUrl(next, policy);
      } catch (e) {
        if (e instanceof DomainError) {
          warnings.push(`blocked redirect from ${current}: ${e.message}`);
          return null;
        }
        throw e;
      }
      if (chain.includes(next)) {
        warnings.push(`redirect loop at ${current}`);
        return null;
      }
      current = next;
    }
    warnings.push(`redirect cap exceeded from ${start}`);
    return null;
  }
}

function emptyPage(url: string, finalUrl: string, chain: string[], status: number): CrawledPage {
  return {
    url,
    finalUrl,
    status,
    redirectChain: chain,
    title: null,
    metaDescription: null,
    canonical: null,
    robotsMeta: null,
    h1: [],
    text: "",
    links: [],
    images: [],
  };
}
