import { type Action, can, DomainError, type JobState, type OrgRole, assertJobTransition } from "@grnded/domain";
import { type Pool, type Tx, withService } from "../client";
import { mapDbError } from "../errors";

export type ScopedSite = {
  orgId: string;
  siteId: string;
  domain: string;
  allowedHosts: string[];
  crawlConsent: boolean;
};

/**
 * Workers run as the service role, which bypasses RLS. So before touching any
 * site they load it by (org_id, site_id) AND check that the human who
 * requested the job may perform this action on it. Mismatches are NOT_FOUND.
 */
export async function loadScopedSite(
  c: Tx,
  req: { orgId: string; siteId: string; actorUserId: string; action: Action; automated?: boolean },
): Promise<ScopedSite> {
  const r = await c.query<{
    domain: string;
    status: string;
    member_role: OrgRole | null;
    member_status: string | null;
    access_role: OrgRole | null;
    grants: string[] | null;
    allowed_origins: string[] | null;
    crawl_ok: boolean | null;
  }>(
    `select s.verified_domain as domain, s.status,
            m.role as member_role, m.status as member_status,
            a.role as access_role, a.grants,
            p.allowed_origins, (p.crawl_consent and p.expires_at > now()) as crawl_ok
       from public.sites s
       left join public.memberships m on m.org_id = s.org_id and m.user_id = $3
       left join public.site_access a on a.org_id = s.org_id and a.site_id = s.id and a.user_id = $3
       left join lateral (
         select allowed_origins, crawl_consent, expires_at from public.site_permissions sp
          where sp.org_id = s.org_id and sp.site_id = s.id order by version desc limit 1
       ) p on true
      where s.org_id = $1 and s.id = $2`,
    [req.orgId, req.siteId, req.actorUserId],
  );
  const row = r.rows[0];
  const notFound = () => new DomainError("NOT_FOUND", "site not found");
  if (!row || row.member_status !== "active" || !row.member_role) throw notFound();
  const allowed = can(
    {
      role: row.member_role,
      assignedToSite: row.access_role !== null,
      siteGrants: (row.grants ?? []) as never,
      isAutomated: req.automated ?? true,
    },
    req.action,
  );
  if (!allowed) throw notFound();
  if (row.status !== "active") throw new DomainError("FORBIDDEN", "site is paused or archived");
  return {
    orgId: req.orgId,
    siteId: req.siteId,
    domain: row.domain,
    allowedHosts: row.crawl_ok ? (row.allowed_origins ?? []) : [],
    crawlConsent: Boolean(row.crawl_ok),
  };
}

export type JobRow = { id: string; state: JobState; attempt: number; idempotency_key: string };

/** Idempotent enqueue: the same logical key always returns the same job. */
export async function enqueueJob(
  pool: Pool,
  job: { orgId: string; siteId: string | null; kind: string; idempotencyKey: string; resourceId?: string },
): Promise<JobRow> {
  return withService(pool, async (c) => {
    const ins = await c.query<JobRow>(
      `insert into public.job_runs (org_id, site_id, kind, idempotency_key, resource_id)
       values ($1, $2, $3, $4, $5)
       on conflict (org_id, idempotency_key) do nothing
       returning id, state, attempt, idempotency_key`,
      [job.orgId, job.siteId, job.kind, job.idempotencyKey, job.resourceId ?? null],
    );
    if (ins.rows[0]) return ins.rows[0];
    const existing = await c.query<JobRow>(
      "select id, state, attempt, idempotency_key from public.job_runs where org_id = $1 and idempotency_key = $2",
      [job.orgId, job.idempotencyKey],
    );
    return existing.rows[0]!;
  });
}

export async function transitionJob(
  pool: Pool,
  orgId: string,
  jobId: string,
  to: JobState,
  errorCode?: string,
): Promise<JobRow> {
  return withService(pool, async (c) => {
    const cur = await c.query<JobRow>(
      "select id, state, attempt, idempotency_key from public.job_runs where org_id = $1 and id = $2 for update",
      [orgId, jobId],
    );
    if (!cur.rows[0]) throw new DomainError("NOT_FOUND", "job not found");
    assertJobTransition(cur.rows[0].state, to);
    try {
      const r = await c.query<JobRow>(
        `update public.job_runs set state = $3, error_code = $4 where org_id = $1 and id = $2
         returning id, state, attempt, idempotency_key`,
        [orgId, jobId, to, errorCode ?? null],
      );
      return r.rows[0]!;
    } catch (e) {
      return mapDbError(e);
    }
  });
}

export async function reserveBudget(
  pool: Pool,
  r: { orgId: string; siteId: string | null; period: string; amountMicros: number; key: string; jobId?: string; optional?: boolean },
): Promise<string> {
  return withService(pool, async (c) => {
    try {
      const res = await c.query<{ id: string }>("select app.reserve_budget($1, $2, $3, $4, $5, $6, $7) as id", [
        r.orgId,
        r.siteId,
        r.period,
        r.amountMicros,
        r.key,
        r.jobId ?? null,
        r.optional ?? false,
      ]);
      return res.rows[0]!.id;
    } catch (e) {
      return mapDbError(e);
    }
  });
}

export async function settleReservation(pool: Pool, reservationId: string, actualMicros: number): Promise<void> {
  await withService(pool, (c) => c.query("select app.settle_reservation($1, $2)", [reservationId, actualMicros]));
}

export async function releaseReservation(pool: Pool, reservationId: string): Promise<void> {
  await withService(pool, (c) => c.query("select app.release_reservation($1)", [reservationId]));
}
