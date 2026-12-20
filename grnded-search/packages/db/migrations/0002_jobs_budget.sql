-- Job runs, budgets with atomic reservation, and the usage ledger (SPEC.md 8.1, 11.3).
-- Money is integer micro-dollars (1 USD = 1,000,000).

create table public.job_runs (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid,
  kind text not null check (kind ~ '^[a-z][a-z0-9_.]{2,63}$'),
  resource_id uuid,
  idempotency_key text not null check (length(idempotency_key) between 8 and 200),
  attempt int not null default 1 check (attempt between 1 and 10),
  state text not null default 'queued'
    check (state in ('queued', 'running', 'succeeded', 'failed', 'awaiting_input', 'cancelled', 'blocked_budget')),
  error_code text,
  correlation_id text not null default gen_random_uuid()::text,
  scheduled_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, idempotency_key),
  unique (org_id, id),
  foreign key (org_id, site_id) references public.sites (org_id, id) on delete cascade
);
create index job_runs_state_idx on public.job_runs (state, scheduled_at);

-- Mirror of packages/domain/src/jobs.ts JOB_TRANSITIONS. Defense in depth:
-- the database refuses skipped transitions even if a service has a bug.
create or replace function app.job_transition_allowed(from_state text, to_state text) returns boolean
language sql immutable as $$
  select (from_state, to_state) in (
    ('queued', 'running'), ('queued', 'cancelled'), ('queued', 'blocked_budget'),
    ('running', 'succeeded'), ('running', 'failed'), ('running', 'awaiting_input'),
    ('running', 'cancelled'), ('running', 'queued'),
    ('awaiting_input', 'queued'), ('awaiting_input', 'cancelled'),
    ('blocked_budget', 'queued'), ('blocked_budget', 'cancelled'),
    ('failed', 'queued')
  )
$$;

create or replace function app.job_runs_guard() returns trigger
language plpgsql as $$
begin
  if new.org_id <> old.org_id or new.idempotency_key <> old.idempotency_key or new.kind <> old.kind then
    raise exception 'IMMUTABLE_FIELD: job identity cannot change' using errcode = 'P0001';
  end if;
  if new.state <> old.state then
    if not app.job_transition_allowed(old.state, new.state) then
      raise exception 'INVALID_TRANSITION: job % -> %', old.state, new.state using errcode = 'P0001';
    end if;
    if new.state = 'running' then new.started_at := coalesce(new.started_at, now()); end if;
    if new.state in ('succeeded', 'cancelled', 'failed') then new.completed_at := now(); end if;
    if old.state in ('running', 'failed') and new.state = 'queued' then
      new.attempt := old.attempt + 1;
      if new.attempt > 3 and old.state = 'running' then
        raise exception 'ATTEMPTS_EXHAUSTED: dead letter after 3 automated attempts' using errcode = 'P0001';
      end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger job_runs_guard before update on public.job_runs for each row execute function app.job_runs_guard();

create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid, -- null = organization-level budget
  period text not null check (period ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  max_micros bigint not null check (max_micros >= 0),
  reserved_micros bigint not null default 0 check (reserved_micros >= 0),
  spent_micros bigint not null default 0 check (spent_micros >= 0),
  state text not null default 'open' check (state in ('open', 'frozen')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique nulls not distinct (org_id, site_id, period),
  foreign key (org_id, site_id) references public.sites (org_id, id) on delete cascade
);
create trigger budgets_touch before update on public.budgets for each row execute function app.touch_updated_at();

create table public.budget_reservations (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  site_id uuid,
  period text not null,
  job_id uuid,
  idempotency_key text not null,
  amount_micros bigint not null check (amount_micros > 0),
  actual_micros bigint check (actual_micros >= 0),
  optional boolean not null default false,
  state text not null default 'reserved' check (state in ('reserved', 'settled', 'released')),
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  unique (org_id, idempotency_key),
  foreign key (org_id, job_id) references public.job_runs (org_id, id) on delete set null (job_id)
);

create table public.usage_ledger (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations(id) on delete cascade,
  site_id uuid,
  job_id uuid,
  reservation_id uuid references public.budget_reservations(id),
  provider text not null,
  model text,
  meter text not null,
  quantity numeric not null check (quantity >= 0),
  rate_version text not null,
  estimated_micros bigint not null check (estimated_micros >= 0),
  actual_micros bigint check (actual_micros >= 0),
  provider_request_id text not null,
  mock boolean not null default true,
  created_at timestamptz not null default now(),
  -- A replayed provider response must never be billed twice.
  unique (org_id, provider, provider_request_id),
  foreign key (org_id, site_id) references public.sites (org_id, id) on delete cascade
);
create trigger usage_ledger_append_only before update or delete on public.usage_ledger
  for each row execute function app.deny_mutation();
create trigger usage_ledger_no_truncate before truncate on public.usage_ledger
  for each statement execute function app.deny_mutation();

-- Atomically reserve against BOTH the org budget and (when given) the site budget.
-- Rows are locked in a fixed order (org first) so concurrent callers cannot deadlock.
-- Replays with the same idempotency key return the original reservation.
create or replace function app.reserve_budget(
  p_org uuid, p_site uuid, p_period text, p_amount bigint, p_key text,
  p_job uuid default null, p_optional boolean default false
) returns uuid
language plpgsql as $$
declare
  existing uuid;
  b record;
  res_id uuid;
begin
  if p_amount <= 0 then raise exception 'BAD_INPUT: amount must be positive' using errcode = 'P0001'; end if;

  select id into existing from public.budget_reservations where org_id = p_org and idempotency_key = p_key;
  if existing is not null then return existing; end if;

  for b in
    select * from public.budgets
    where org_id = p_org and period = p_period and (site_id is null or site_id = p_site)
    order by site_id nulls first
    for update
  loop
    if b.state <> 'open' then
      raise exception 'BUDGET_EXCEEDED: budget % is frozen', b.id using errcode = 'P0001';
    end if;
    if b.reserved_micros + b.spent_micros + p_amount > b.max_micros then
      raise exception 'BUDGET_EXCEEDED: % would exceed %', b.id, b.max_micros using errcode = 'P0001';
    end if;
    if p_optional and (b.reserved_micros + b.spent_micros + p_amount) * 10 >= b.max_micros * 9 then
      raise exception 'BUDGET_EXCEEDED: optional work blocked at 90%%' using errcode = 'P0001';
    end if;
  end loop;

  if not exists (select 1 from public.budgets where org_id = p_org and period = p_period and site_id is null) then
    raise exception 'BUDGET_EXCEEDED: no organization budget for %', p_period using errcode = 'P0001';
  end if;

  update public.budgets set reserved_micros = reserved_micros + p_amount
  where org_id = p_org and period = p_period and (site_id is null or site_id = p_site);

  insert into public.budget_reservations (org_id, site_id, period, job_id, idempotency_key, amount_micros, optional)
  values (p_org, p_site, p_period, p_job, p_key, p_amount, p_optional)
  returning id into res_id;
  return res_id;
end $$;

-- Settle with the provider-reported cost. Unused reserve is released.
-- Overspend beyond the reservation is recorded honestly (spent can exceed max) and freezes the budget.
create or replace function app.settle_reservation(p_reservation uuid, p_actual bigint) returns void
language plpgsql as $$
declare r record;
begin
  if p_actual < 0 then raise exception 'BAD_INPUT: actual must be >= 0' using errcode = 'P0001'; end if;
  select * into r from public.budget_reservations where id = p_reservation for update;
  if r is null then raise exception 'NOT_FOUND: reservation' using errcode = 'P0001'; end if;
  if r.state <> 'reserved' then return; end if; -- idempotent
  update public.budgets
     set reserved_micros = reserved_micros - r.amount_micros,
         spent_micros = spent_micros + p_actual,
         state = case when spent_micros + p_actual + reserved_micros - r.amount_micros >= max_micros then 'frozen' else state end
   where org_id = r.org_id and period = r.period and (site_id is null or site_id = r.site_id);
  update public.budget_reservations set state = 'settled', actual_micros = p_actual, settled_at = now() where id = r.id;
end $$;

create or replace function app.release_reservation(p_reservation uuid) returns void
language plpgsql as $$
declare r record;
begin
  select * into r from public.budget_reservations where id = p_reservation for update;
  if r is null or r.state <> 'reserved' then return; end if;
  update public.budgets set reserved_micros = reserved_micros - r.amount_micros
   where org_id = r.org_id and period = r.period and (site_id is null or site_id = r.site_id);
  update public.budget_reservations set state = 'released', settled_at = now() where id = r.id;
end $$;
