import { type Market, marketKey } from "@grnded/domain";
import { z } from "zod";
import { ProviderError } from "../errors";
import type { Backlink, CallOptions, Competitor, KeywordIdea, SeoProvider, SerpResult, SiteScope } from "../types";
import { MockBase, type MockOptions, seededRandom } from "./common";

const MODIFIERS = ["services", "company", "cost", "near me", "requirements", "checklist", "consultant", "vs"];
const COMMERCIAL = new Set(["services", "company", "consultant", "near me", "cost"]);

/** Shape the normalizer accepts. A vendor adapter must produce this or fail. */
const KeywordIdeaSchema = z.object({
  query: z.string().min(1),
  normalizedQuery: z.string().min(1),
  volumeEstimate: z.number().int().nonnegative().nullable(),
  cpcUsd: z.number().nonnegative().nullable(),
  difficulty: z.number().min(0).max(100).nullable(),
  intent: z.enum(["informational", "commercial", "transactional", "navigational"]).nullable(),
});

export function normalizeQuery(q: string): string {
  return q.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
}

/** Validate adapter output. Unexpected nesting or types become bad_response, never silent zeros. */
export function normalizeKeywordIdeas(provider: string, raw: unknown): KeywordIdea[] {
  const parsed = z.array(KeywordIdeaSchema).safeParse(raw);
  if (!parsed.success) throw new ProviderError("bad_response", provider, "keyword payload failed validation");
  return parsed.data;
}

export class MockSeoProvider extends MockBase implements SeoProvider {
  constructor(opts: MockOptions = {}) {
    super("mock-seo", opts);
  }

  keywordIdeas(scope: SiteScope, seeds: string[], market: Market, opts?: CallOptions) {
    const payload = { seeds: [...seeds].sort(), market: marketKey(market) };
    return this.run(
      "keyword_ideas",
      payload,
      opts,
      () => {
        const ideas: KeywordIdea[] = [];
        for (const seed of seeds) {
          for (const mod of MODIFIERS) {
            const query = `${seed} ${mod}`;
            const rnd = seededRandom(`${scope.siteId}|${marketKey(market)}|${query}`);
            const unknownVolume = rnd() < 0.15; // some terms have no estimate: keep null, not 0
            ideas.push({
              query,
              normalizedQuery: normalizeQuery(query),
              volumeEstimate: unknownVolume ? null : Math.round(rnd() * 900) + 10,
              cpcUsd: unknownVolume ? null : Math.round(rnd() * 1500) / 100,
              difficulty: Math.round(rnd() * 100),
              intent: COMMERCIAL.has(mod) ? "commercial" : "informational",
            });
          }
        }
        return normalizeKeywordIdeas(this.name, ideas);
      },
      [] as KeywordIdea[],
    );
  }

  serp(scope: SiteScope, query: string, market: Market, opts?: CallOptions) {
    return this.run(
      "serp",
      { query: normalizeQuery(query), market: marketKey(market), depth: 10 },
      opts,
      () => {
        const rnd = seededRandom(`${marketKey(market)}|${normalizeQuery(query)}`);
        const results: SerpResult[] = [];
        for (let i = 1; i <= 10; i++) {
          const domain = `competitor-${Math.floor(rnd() * 20) + 1}.example`;
          results.push({ position: i, url: `https://${domain}/${i}`, domain, title: `Result ${i}`, type: "organic" });
        }
        void scope;
        return results;
      },
      [] as SerpResult[],
    );
  }

  competitors(scope: SiteScope, domain: string, market: Market, opts?: CallOptions) {
    return this.run(
      "competitors",
      { domain, market: marketKey(market) },
      opts,
      (): Competitor[] => {
        const rnd = seededRandom(`${scope.siteId}|${domain}`);
        return [1, 2, 3].map((i) => ({
          domain: `competitor-${i}.example`,
          overlapKeywords: Math.round(rnd() * 200),
          reason: "shares ranking keywords (mock)",
        }));
      },
      [] as Competitor[],
    );
  }

  backlinks(scope: SiteScope, domain: string, opts?: CallOptions) {
    return this.run(
      "backlinks",
      { domain },
      opts,
      (): Backlink[] => {
        void scope;
        return [
          {
            sourceUrl: "https://trade-association.example/members",
            destinationUrl: `https://${domain}/`,
            rel: [],
            firstSeen: null,
            lastSeen: null,
            providerMetric: null,
          },
        ];
      },
      [] as Backlink[],
    );
  }
}
