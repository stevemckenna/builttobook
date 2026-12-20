-- Row-level security. Default deny on every table. Reads require an active
-- membership plus an explicit site_access row for site-level data.
-- Writes from the browser-facing role are limited to a few explicit cases;
-- everything else goes through server code using the service role, which
-- must authorize in the service layer (packages/db/src/services).

-- Helpers are SECURITY DEFINER to avoid RLS recursion on memberships.
-- Fixed search_path; they only ever answer about auth.uid().
create or replace function app.current_user_id() returns uuid
language sql stable security definer set search_path = pg_catalog, public
as $$ select auth.uid() $$;

create or replace function app.org_role(p_org uuid) returns text
language sql stable security definer set search_path = pg_catalog, public
as $$
  select m.role from public.memberships m
  where m.org_id = p_org and m.user_id = auth.uid() and m.status = 'active'
$$;

create or replace function app.is_org_member(p_org uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, public
as $$ select app.org_role(p_org) is not null $$;

create or replace function app.has_site_access(p_org uuid, p_site uuid) returns boolean
language sql stable security definer set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.memberships m
    join public.site_access a on a.org_id = m.org_id and a.user_id = m.user_id
    where m.org_id = p_org and a.site_id = p_site
      and m.user_id = auth.uid() and m.status = 'active'
  )
$$;

revoke all on all functions in schema app from public;
grant usage on schema app to authenticated, service_role;
grant execute on function app.current_user_id(), app.org_role(uuid), app.is_org_member(uuid),
  app.has_site_access(uuid, uuid) to authenticated, service_role;
grant execute on function app.job_transition_allowed(text, text) to service_role;
grant execute on function app.reserve_budget(uuid, uuid, text, bigint, text, uuid, boolean),
  app.settle_reservation(uuid, bigint), app.release_reservation(uuid) to service_role;

-- Table privileges. RLS still applies on top of these.
grant usage on schema public to anon, authenticated, service_role;
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant insert on public.site_permissions to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to service_role;

alter table public.organizations enable row level security;
alter table public.memberships enable row level security;
alter table public.clients enable row level security;
alter table public.sites enable row level security;
alter table public.site_access enable row level security;
alter table public.site_permissions enable row level security;
alter table public.audit_log enable row level security;
alter table public.job_runs enable row level security;
alter table public.budgets enable row level security;
alter table public.budget_reservations enable row level security;
alter table public.usage_ledger enable row level security;

-- organizations
create policy organizations_read on public.organizations for select to authenticated
  using (app.is_org_member(id));

-- memberships: see your own row; owners see the whole org roster
create policy memberships_read on public.memberships for select to authenticated
  using (user_id = auth.uid() or app.org_role(org_id) = 'owner');

-- clients: owners/strategists see all in org; others only clients of sites they are assigned to
create policy clients_read on public.clients for select to authenticated
  using (
    app.org_role(org_id) in ('owner', 'strategist')
    or exists (select 1 from public.sites s where s.org_id = clients.org_id and s.client_id = clients.id
               and app.has_site_access(s.org_id, s.id))
  );

-- sites: explicit assignment only, owners included (access is always explicit)
create policy sites_read on public.sites for select to authenticated
  using (app.has_site_access(org_id, id));

-- site_access: see your own assignments; owners see all in org
create policy site_access_read on public.site_access for select to authenticated
  using (user_id = auth.uid() or app.org_role(org_id) = 'owner');

-- consent records
create policy site_permissions_read on public.site_permissions for select to authenticated
  using (app.has_site_access(org_id, site_id));
create policy site_permissions_insert on public.site_permissions for insert to authenticated
  with check (
    app.has_site_access(org_id, site_id)
    and app.org_role(org_id) in ('owner', 'strategist')
    and recorded_by = auth.uid()
  );

-- audit log: owners only
create policy audit_log_read on public.audit_log for select to authenticated
  using (app.org_role(org_id) = 'owner');

-- jobs: site jobs need site access; org-level jobs need owner/strategist
create policy job_runs_read on public.job_runs for select to authenticated
  using (
    case when site_id is null then app.org_role(org_id) in ('owner', 'strategist')
         else app.has_site_access(org_id, site_id) end
  );

-- money: owners and strategists only, and site budgets also need site access
create policy budgets_read on public.budgets for select to authenticated
  using (
    app.org_role(org_id) in ('owner', 'strategist')
    and (site_id is null or app.has_site_access(org_id, site_id))
  );
create policy budget_reservations_read on public.budget_reservations for select to authenticated
  using (
    app.org_role(org_id) in ('owner', 'strategist')
    and (site_id is null or app.has_site_access(org_id, site_id))
  );
create policy usage_ledger_read on public.usage_ledger for select to authenticated
  using (
    app.org_role(org_id) in ('owner', 'strategist')
    and (site_id is null or app.has_site_access(org_id, site_id))
  );

-- Creating a site also assigns the creator, so it goes through one checked RPC
-- instead of broad insert grants. Authorization is decided inside, from auth.uid().
create or replace function app.create_site(
  p_org uuid, p_client uuid, p_domain text, p_locale text, p_country text, p_timezone text, p_correlation text
) returns uuid
language plpgsql volatile security definer set search_path = pg_catalog, public
as $$
declare
  v_role text := app.org_role(p_org);
  v_site uuid;
begin
  if auth.uid() is null then raise exception 'UNAUTHENTICATED' using errcode = 'P0001'; end if;
  -- Same message whether the org is unknown or the caller lacks rights: no existence leak.
  if v_role is null or v_role not in ('owner', 'strategist') then
    raise exception 'NOT_FOUND: organization' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.clients where org_id = p_org and id = p_client) then
    raise exception 'NOT_FOUND: client' using errcode = 'P0001';
  end if;
  insert into public.sites (org_id, client_id, verified_domain, locale, country, timezone)
  values (p_org, p_client, p_domain, p_locale, p_country, p_timezone)
  returning id into v_site;
  insert into public.site_access (org_id, site_id, user_id, role) values (p_org, v_site, auth.uid(), v_role);
  insert into public.audit_log (org_id, actor_id, action, resource_type, resource_id, correlation_id)
  values (p_org, auth.uid(), 'site.create', 'site', v_site, p_correlation);
  return v_site;
end $$;
revoke all on function app.create_site(uuid, uuid, text, text, text, text, text) from public;
grant execute on function app.create_site(uuid, uuid, text, text, text, text, text) to authenticated;
