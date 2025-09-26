-- Withdrawal Limits by User Tier - Schema, RLS, and RPCs
-- This script introduces tier-based withdrawal limits and helpers that integrate with existing payouts.

begin;

-- 1) Tier default limits (amounts in minor units, e.g., pence for GBP)
create table if not exists public.withdrawal_tier_defaults (
  tier text primary key,
  monthly_limit_minor bigint,
  weekly_limit_minor bigint,
  min_withdrawal_minor bigint default 0,
  currency text not null default 'GBP',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Seed sane defaults (idempotent upserts)
insert into public.withdrawal_tier_defaults (tier, monthly_limit_minor, weekly_limit_minor, min_withdrawal_minor, currency)
values
  ('free',   500000, 200000, 2000, 'GBP'),  -- £5,000.00/mo, £2,000.00/wk, min £20.00
  ('pro',   null,   null,    2000, 'GBP'),  -- unlimited, min £20.00
  ('elite', null,   null,    0,    'GBP')   -- unlimited, no min
on conflict (tier) do update set
  monthly_limit_minor = excluded.monthly_limit_minor,
  weekly_limit_minor  = excluded.weekly_limit_minor,
  min_withdrawal_minor= excluded.min_withdrawal_minor,
  currency            = excluded.currency,
  updated_at          = now();

-- 2) Per-user overrides (optional)
create table if not exists public.withdrawal_limit_overrides (
  user_id uuid primary key references auth.users(id) on delete cascade,
  monthly_limit_minor bigint,
  weekly_limit_minor bigint,
  min_withdrawal_minor bigint,
  currency text not null default 'GBP',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3) Helper: get a user's current plan/tier from profiles
-- Assumes profiles table has a plan column: ('free'|'pro'|'elite'|'creator' etc.)
-- Fallback to 'free' when unknown
create or replace function public.get_user_plan(p_user_id uuid)
returns text
language sql
stable
as $$
  select coalesce((select plan from public.profiles where id = p_user_id limit 1), 'free');
$$;

-- 4) Compute totals withdrawn in current week/month from existing payouts
-- Assumes public.payouts table with columns: id, creator_id (uuid), amount (bigint), currency, status, created_at
-- We consider status in ('paid','scheduled') for enforcement visibility
create or replace function public.get_user_withdrawn_minor(p_user_id uuid, p_period text)
returns bigint
language sql
stable
as $$
  select coalesce(sum(amount), 0)::bigint
  from public.payouts
  where creator_id = p_user_id
    and status in ('paid','scheduled')
    and (
      case when p_period = 'week' then date_trunc('week', created_at) = date_trunc('week', now())
           when p_period = 'month' then date_trunc('month', created_at) = date_trunc('month', now())
           else false end
    );
$$;

-- 5) Secure RPC: effective limits and remaining quota
create or replace function public.get_effective_withdrawal_limits(p_user_id uuid)
returns table (
  user_id uuid,
  tier text,
  currency text,
  monthly_limit_minor bigint,
  weekly_limit_minor bigint,
  min_withdrawal_minor bigint,
  withdrawn_this_month_minor bigint,
  withdrawn_this_week_minor bigint,
  remaining_month_minor bigint,
  remaining_week_minor bigint
)
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_tier text;
  v_monthly_default bigint;
  v_weekly_default bigint;
  v_min_default bigint;
  v_currency text;
  v_over_month bigint;
  v_over_week bigint;
  v_withdrawn_month bigint;
  v_withdrawn_week bigint;
begin
  -- Only allow caller to see their own limits unless they are admin
  if auth.role() <> 'authenticated' then
    raise exception 'Not authenticated';
  end if;

  -- If caller is not the user, ensure admin via is_admin flag on profiles
  if p_user_id <> auth.uid() then
    if not exists (
      select 1 from public.profiles where id = auth.uid() and coalesce(is_admin, false) = true
    ) then
      raise exception 'Forbidden';
    end if;
  end if;

  v_tier := public.get_user_plan(p_user_id);

  select monthly_limit_minor, weekly_limit_minor, min_withdrawal_minor, currency
    into v_monthly_default, v_weekly_default, v_min_default, v_currency
  from public.withdrawal_tier_defaults
  where tier = v_tier
  limit 1;

  -- Apply overrides if present
  select coalesce(monthly_limit_minor, v_monthly_default),
         coalesce(weekly_limit_minor, v_weekly_default),
         coalesce(min_withdrawal_minor, v_min_default),
         coalesce(currency, v_currency)
    into v_over_month, v_over_week, v_min_default, v_currency
  from public.withdrawal_limit_overrides
  where user_id = p_user_id
  for update of public.withdrawal_limit_overrides;

  v_withdrawn_month := public.get_user_withdrawn_minor(p_user_id, 'month');
  v_withdrawn_week  := public.get_user_withdrawn_minor(p_user_id, 'week');

  return query
    select p_user_id,
           v_tier,
           v_currency,
           v_over_month,
           v_over_week,
           v_min_default,
           v_withdrawn_month,
           v_withdrawn_week,
           case when v_over_month is null then null else greatest(v_over_month - v_withdrawn_month, 0) end,
           case when v_over_week  is null then null else greatest(v_over_week  - v_withdrawn_week , 0) end;
end;
$$;

-- 6) RLS Policies
alter table public.withdrawal_tier_defaults enable row level security;
alter table public.withdrawal_limit_overrides enable row level security;

-- Tier defaults: read-only for everyone (needed for admin panels); restrict writes to admins
drop policy if exists "read_tier_defaults" on public.withdrawal_tier_defaults;
create policy "read_tier_defaults" on public.withdrawal_tier_defaults
  for select using (true);

drop policy if exists "write_tier_defaults_admin_only" on public.withdrawal_tier_defaults;
create policy "write_tier_defaults_admin_only" on public.withdrawal_tier_defaults
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and coalesce(is_admin, false) = true)
  ) with check (
    exists (select 1 from public.profiles where id = auth.uid() and coalesce(is_admin, false) = true)
  );

-- Overrides: users can select own overrides; only admins can insert/update/delete
drop policy if exists "select_own_override_or_admin" on public.withdrawal_limit_overrides;
create policy "select_own_override_or_admin" on public.withdrawal_limit_overrides
  for select using (
    user_id = auth.uid() or exists (select 1 from public.profiles where id = auth.uid() and coalesce(is_admin, false) = true)
  );

drop policy if exists "write_overrides_admin_only" on public.withdrawal_limit_overrides;
create policy "write_overrides_admin_only" on public.withdrawal_limit_overrides
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and coalesce(is_admin, false) = true)
  ) with check (
    exists (select 1 from public.profiles where id = auth.uid() and coalesce(is_admin, false) = true)
  );

commit;


