import { type CreateSiteInput, CrawlConsentInputSchema, DomainError } from "@grnded/domain";
import { randomUUID } from "node:crypto";
import type { z } from "zod";
import { type Pool, withUser } from "../client";
import { mapDbError } from "../errors";

export type SiteSummary = {
  id: string;
  orgId: string;
  orgName: string;
  clientName: string;
  domain: string;
  country: string;
  locale: string;
  status: string;
  crawlConsent: boolean;
  consentExpiresAt: string | null;
  myRole: string;
};

const SITE_SELECT = `
  select s.id, s.org_id as "orgId", o.name as "orgName", c.name as "clientName",
         s.verified_domain as domain, s.country, s.locale, s.status,
         coalesce(p.crawl_consent and p.expires_at > now(), false) as "crawlConsent",
         p.expires_at as "consentExpiresAt", a.role as "myRole"
    from public.sites s
    join public.organizations o on o.id = s.org_id
    join public.clients c on c.org_id = s.org_id and c.id = s.client_id
    join public.site_access a on a.org_id = s.org_id and a.site_id = s.id and a.user_id = auth.uid()
    left join lateral (
      select crawl_consent, expires_at from public.site_permissions sp
       where sp.org_id = s.org_id and sp.site_id = s.id order by version desc limit 1
    ) p on true`;

/** Sites visible to this user. Scope comes only from auth, never from client input. */
export async function listSites(pool: Pool, userId: string): Promise<SiteSummary[]> {
  return withUser(pool, userId, async (c) => {
    const r = await c.query<SiteSummary>(`${SITE_SELECT} order by o.name, s.verified_domain`);
    return r.rows;
  });
}

/** One site, or NOT_FOUND (identical for "does not exist" and "not yours"). */
export async function getSite(pool: Pool, userId: string, siteId: string): Promise<SiteSummary> {
  if (!/^[0-9a-f-]{36}$/i.test(siteId)) throw new DomainError("NOT_FOUND", "site not found");
  return withUser(pool, userId, async (c) => {
    const r = await c.query<SiteSummary>(`${SITE_SELECT} where s.id = $1`, [siteId]);
    if (!r.rows[0]) throw new DomainError("NOT_FOUND", "site not found");
    return r.rows[0];
  });
}

export async function createSite(
  pool: Pool,
  userId: string,
  orgId: string,
  input: CreateSiteInput,
  correlationId: string = randomUUID(),
): Promise<string> {
  return withUser(pool, userId, async (c) => {
    try {
      const r = await c.query<{ id: string }>("select app.create_site($1, $2, $3, $4, $5, $6, $7) as id", [
        orgId,
        input.clientId,
        input.domain,
        input.locale,
        input.country,
        input.timezone,
        correlationId,
      ]);
      return r.rows[0]!.id;
    } catch (e) {
      return mapDbError(e);
    }
  });
}

/** Append a new consent version. No crawl may start without a current, unexpired consent. */
export async function recordCrawlConsent(
  pool: Pool,
  userId: string,
  raw: z.input<typeof CrawlConsentInputSchema>,
): Promise<number> {
  const input = CrawlConsentInputSchema.parse(raw);
  return withUser(pool, userId, async (c) => {
    const site = await c.query<{ org_id: string }>("select org_id from public.sites where id = $1", [input.siteId]);
    if (!site.rows[0]) throw new DomainError("NOT_FOUND", "site not found");
    try {
      const r = await c.query<{ version: number }>(
        `insert into public.site_permissions
           (org_id, site_id, version, allowed_origins, crawl_consent, publish_consent, consent_by, recorded_by, expires_at)
         select $1, $2, coalesce(max(version), 0) + 1, $3, $4, false, $5, auth.uid(), $6
           from public.site_permissions where org_id = $1 and site_id = $2
         returning version`,
        [site.rows[0].org_id, input.siteId, input.allowedOrigins, input.crawlConsent, input.consentBy, input.expiresAt],
      );
      return r.rows[0]!.version;
    } catch (e) {
      return mapDbError(e);
    }
  });
}
