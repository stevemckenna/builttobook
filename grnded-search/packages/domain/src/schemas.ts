import { z } from "zod";
import { normalizeDomain } from "./url";

export const Uuid = z.uuid();

export const MarketSchema = z.object({
  country: z.string().regex(/^[A-Z]{2}$/, "ISO 3166-1 alpha-2, upper case"),
  language: z.string().regex(/^[a-z]{2}(-[A-Z]{2})?$/),
  locationCode: z.number().int().positive().optional(),
  device: z.enum(["desktop", "mobile"]).optional(),
});
export type Market = z.infer<typeof MarketSchema>;

export function marketKey(m: Market): string {
  return [m.country, m.language, m.locationCode ?? "-", m.device ?? "desktop"].join(":");
}

export const ProvenanceSchema = z.object({
  provider: z.string().min(1),
  endpoint: z.string().min(1),
  fetchedAt: z.iso.datetime(),
  requestHash: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  rawObjectKey: z.string().optional(),
  estimatedUsd: z.number().nonnegative().optional(),
  actualUsd: z.number().nonnegative().optional(),
  /** True when produced by a mock adapter. Mock output must never be reported as observed data. */
  mock: z.boolean(),
});
export type Provenance = z.infer<typeof ProvenanceSchema>;

export const CreateSiteInputSchema = z.object({
  clientId: Uuid,
  domain: z.string().min(3).max(253).transform((d, ctx) => {
    try {
      return normalizeDomain(d);
    } catch (e) {
      ctx.addIssue({ code: "custom", message: (e as Error).message });
      return z.NEVER;
    }
  }),
  country: z.string().regex(/^[A-Z]{2}$/),
  locale: z.string().regex(/^[a-z]{2}-[A-Z]{2}$/),
  timezone: z.string().min(3),
});
export type CreateSiteInput = z.infer<typeof CreateSiteInputSchema>;

export const CrawlConsentInputSchema = z.object({
  siteId: Uuid,
  allowedOrigins: z.array(z.string()).min(1).max(20),
  crawlConsent: z.boolean(),
  publishConsent: z.literal(false), // publish consent is out of scope until the publish phase
  consentBy: z.string().min(2).max(200),
  expiresAt: z.iso.datetime(),
});
