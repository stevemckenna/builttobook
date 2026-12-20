-- Core tenancy: organizations, memberships, clients, sites, access, consent, audit.
-- Every tenant row carries org_id; child FKs include org_id so a row can never
-- point at another tenant's parent (SPEC.md section 6.1).

create schema if not exists app;
revoke all on schema app from public;

create or replace function app.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create or replace function app.deny_mutation() returns trigger
language plpgsql as $$
begin
  raise exception 'APPEND_ONLY: % is append-only', tg_table_name using errcode = 'P0001';
end $$;

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  timezone text not null default 'America/Edmonton',
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner', 'strategist', 'editor', 'client_reviewer', 'viewer')),
  status text not null default 'active' check (status in ('active', 'invited', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, user_id),
  unique (org_id, id)
);
create index memberships_user_idx on public.memberships (user_id);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  name text not null check (length(name) between 1 and 200),
  industry text,
  status text not null default 'prospect' check (status in ('prospect', 'active', 'paused', 'former')),
  account_owner_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, id),
  foreign key (org_id, account_owner_id) references public.memberships (org_id, user_id)
);

create table public.sites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  client_id uuid not null,
  verified_domain text not null check (verified_domain ~ '^[a-z0-9.-]+\.[a-z]{2,}$' and verified_domain !~ '^www\.'),
  locale text not null default 'en-CA',
  country text not null default 'CA' check (country ~ '^[A-Z]{2}$'),
  timezone text not null default 'America/Edmonton',
  status text not null default 'active' check (status in ('active', 'paused', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Unique per org only: a global unique would leak that another tenant has the domain.
  unique (org_id, verified_domain),
  unique (org_id, id),
  foreign key (org_id, client_id) references public.clients (org_id, id) on delete restrict
);

create table public.site_access (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  site_id uuid not null,
  user_id uuid not null,
  role text not null check (role in ('owner', 'strategist', 'editor', 'client_reviewer', 'viewer')),
  grants text[] not null default '{}'
    check (grants <@ array['strategy.edit', 'content.approve_brief', 'cms.create_draft', 'cms.publish_live']::text[]),
  created_at timestamptz not null default now(),
  unique (org_id, site_id, user_id),
  foreign key (org_id, site_id) references public.sites (org_id, id) on delete cascade,
  -- Access requires a membership in the same org.
  foreign key (org_id, user_id) references public.memberships (org_id, user_id) on delete cascade
);
create index site_access_user_idx on public.site_access (user_id);

-- Versioned, append-only consent records. The latest version wins.
create table public.site_permissions (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  site_id uuid not null,
  version int not null check (version > 0),
  allowed_origins text[] not null check (cardinality(allowed_origins) between 1 and 20),
  crawl_consent boolean not null,
  -- Publishing is out of scope until the permissioned publish phase.
  publish_consent boolean not null default false check (publish_consent = false),
  consent_by text not null check (length(consent_by) between 2 and 200),
  recorded_by uuid not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique (org_id, site_id, version),
  foreign key (org_id, site_id) references public.sites (org_id, id) on delete cascade
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  org_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid,
  action text not null,
  resource_type text not null,
  resource_id uuid,
  old_hash text,
  new_hash text,
  correlation_id text not null,
  created_at timestamptz not null default now()
);
create index audit_log_org_idx on public.audit_log (org_id, created_at desc);

create trigger organizations_touch before update on public.organizations for each row execute function app.touch_updated_at();
create trigger memberships_touch before update on public.memberships for each row execute function app.touch_updated_at();
create trigger clients_touch before update on public.clients for each row execute function app.touch_updated_at();
create trigger sites_touch before update on public.sites for each row execute function app.touch_updated_at();

create trigger site_permissions_append_only before update or delete on public.site_permissions
  for each row execute function app.deny_mutation();
create trigger audit_log_append_only before update or delete on public.audit_log
  for each row execute function app.deny_mutation();

-- Row triggers do not fire on TRUNCATE, so block it at statement level too.
create trigger site_permissions_no_truncate before truncate on public.site_permissions
  for each statement execute function app.deny_mutation();
create trigger audit_log_no_truncate before truncate on public.audit_log
  for each statement execute function app.deny_mutation();
