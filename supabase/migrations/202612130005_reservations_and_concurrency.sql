-- WonderHost Phase 2A — Migration 0005: Transactional Reservations, Price Snapshots, and Concurrency Protection

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete restrict,
  guest_user_id uuid not null references public.profiles(id) on delete restrict,
  host_id uuid not null references public.host_profiles(id) on delete restrict,
  idempotency_key text,
  check_in date not null,
  check_out date not null,
  stay_range daterange generated always as (daterange(check_in, check_out, '[)')) stored,
  adults smallint not null check (adults >= 1),
  children smallint not null default 0 check (children >= 0),
  infants smallint not null default 0 check (infants >= 0),
  currency_code char(3) not null references public.currencies(code),
  total_minor bigint not null check (total_minor >= 0),
  status public.reservation_status not null default 'pending',
  message_to_host text,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint reservations_valid_dates check (check_out > check_in),
  constraint reservations_idempotency_unique unique (guest_user_id, property_id, idempotency_key)
);

-- Core double-booking prevention:
-- Check-in-inclusive, check-out-exclusive '[)' range allows same-day check-out & check-in,
-- permits coexisting pending inquiries, and atomically prevents any overlapping
-- accepted or confirmed reservations even under concurrent transactions.
alter table public.reservations
  drop constraint if exists reservations_no_confirmed_overlap;

alter table public.reservations
  add constraint reservations_no_confirmed_overlap
  exclude using gist (property_id with =, stay_range with &&)
  where (status in ('accepted', 'confirmed'));

create index if not exists idx_reservations_guest on public.reservations (guest_user_id, created_at desc);
create index if not exists idx_reservations_host on public.reservations (host_id, status, check_in);
create index if not exists idx_reservations_property_range on public.reservations using gist (property_id, stay_range);

create trigger trg_reservations_updated_at
  before update on public.reservations
  for each row execute function public.set_updated_at();

create table if not exists public.reservation_guests (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  guest_name text not null check (length(trim(guest_name)) >= 2),
  guest_email text not null check (length(trim(guest_email)) >= 3),
  guest_type text not null default 'primary_adult' check (guest_type in ('primary_adult', 'adult', 'child', 'infant')),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reservation_guests_res_id on public.reservation_guests (reservation_id);

-- Immutable historical pricing snapshot per reservation
create table if not exists public.reservation_price_breakdowns (
  reservation_id uuid primary key references public.reservations(id) on delete cascade,
  nights integer not null check (nights >= 1),
  nightly_rate_minor bigint not null check (nightly_rate_minor >= 0),
  base_subtotal_minor bigint not null check (base_subtotal_minor >= 0),
  discount_minor bigint not null default 0 check (discount_minor >= 0),
  cleaning_fee_minor bigint not null default 0 check (cleaning_fee_minor >= 0),
  taxes_minor bigint not null default 0 check (taxes_minor >= 0),
  service_fee_minor bigint not null default 0 check (service_fee_minor >= 0),
  total_minor bigint not null check (total_minor >= 0),
  currency_code char(3) not null references public.currencies(code),
  commission_percent numeric(5,2) not null default 10.00 check (commission_percent between 0 and 50),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.reservation_status_history (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null references public.reservations(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  previous_status public.reservation_status,
  new_status public.reservation_status not null,
  note text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reservation_status_history_res on public.reservation_status_history (reservation_id, created_at desc);

-- Prevent ordinary users from modifying authoritative reservation financials, dates, or ownership directly
create or replace function public.prevent_reservation_tampering()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_is_service boolean := (current_user in ('postgres', 'service_role', 'supabase_admin'));
  v_called_via_rpc boolean := coalesce(current_setting('wonderhost.internal_rpc', true), '') = 'true';
begin
  if v_is_service or v_called_via_rpc then
    return new;
  end if;

  if auth.uid() is not null and public.is_admin() then
    return new;
  end if;

  raise exception 'Reservations and financial snapshots must be created or transitioned via authorized RPC endpoints';
end;
$$;

create trigger trg_reservations_guard_mutation
  before update on public.reservations
  for each row execute function public.prevent_reservation_tampering();

-- Atomic reservation request creation:
-- 1. Verifies authenticated caller & idempotency key
-- 2. Locks property row FOR UPDATE to serialize inventory checks
-- 3. Validates published status, local-timezone future date, min stay, max guests
-- 4. Checks blocked date ranges, unavailable calendar dates, and accepted/confirmed overlaps
-- 5. Calculates authoritative price breakdown from property_pricing & active property_offers
create or replace function public.create_reservation_request(
  p_property_id uuid,
  p_check_in date,
  p_check_out date,
  p_adults integer,
  p_children integer default 0,
  p_infants integer default 0,
  p_guest_name text default '',
  p_guest_email text default '',
  p_message text default null,
  p_idempotency_key text default null
)
returns public.reservations
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_prop public.properties%rowtype;
  v_pricing public.property_pricing%rowtype;
  v_existing public.reservations%rowtype;
  v_created public.reservations%rowtype;
  v_discount_pct integer := 0;
  v_commission_pct numeric(5,2) := 10.00;
  v_nights integer;
  v_local_today date;
  v_stay_range daterange;
  v_base_subtotal bigint;
  v_discount_minor bigint;
  v_discounted_subtotal bigint;
  v_taxes_minor bigint;
  v_service_fee_minor bigint;
  v_total_minor bigint;
  v_initial_status public.reservation_status;
  v_clean_name text;
  v_clean_email text;
begin
  if v_uid is null then
    raise exception 'Authentication required to submit a reservation request';
  end if;

  if p_check_in is null or p_check_out is null or p_check_out <= p_check_in then
    raise exception 'Check-out date must be after check-in date';
  end if;

  if p_adults is null or p_adults < 1 or coalesce(p_children, 0) < 0 or coalesce(p_infants, 0) < 0 then
    raise exception 'Invalid guest counts';
  end if;

  -- Idempotency check before acquiring inventory lock
  if p_idempotency_key is not null and length(trim(p_idempotency_key)) > 0 then
    select * into v_existing
    from public.reservations
    where guest_user_id = v_uid
      and property_id = p_property_id
      and idempotency_key = trim(p_idempotency_key);
    if found then
      return v_existing;
    end if;
  end if;

  -- Lock property row to serialize concurrent availability checks & instant bookings
  select * into v_prop
  from public.properties
  where id = p_property_id
  for update;

  if not found then
    raise exception 'Property not found';
  end if;

  if v_prop.status <> 'published' then
    raise exception 'Property is not published or eligible for reservations';
  end if;

  v_local_today := (timezone(v_prop.timezone, now()))::date;
  if p_check_in < v_local_today then
    raise exception 'Check-in date cannot be in the past in property timezone (%)', v_prop.timezone;
  end if;

  v_nights := (p_check_out - p_check_in);
  if v_nights < v_prop.min_stay_nights then
    raise exception 'Minimum stay is % nights', v_prop.min_stay_nights;
  end if;

  if (p_adults + coalesce(p_children, 0)) > v_prop.max_guests then
    raise exception 'Guest count exceeds maximum capacity of %', v_prop.max_guests;
  end if;

  v_stay_range := daterange(p_check_in, p_check_out, '[)');

  -- Check blocked dates
  if exists (
    select 1 from public.property_blocked_dates b
    where b.property_id = p_property_id
      and b.stay_range && v_stay_range
  ) then
    raise exception 'Selected dates overlap host-blocked inventory';
  end if;

  -- Check explicitly unavailable individual dates
  if exists (
    select 1 from public.property_availability a
    where a.property_id = p_property_id
      and a.stay_date >= p_check_in
      and a.stay_date < p_check_out
      and a.is_available = false
  ) then
    raise exception 'One or more selected dates are marked unavailable';
  end if;

  -- Check existing accepted/confirmed reservations (also guarded by GiST exclusion constraint)
  if exists (
    select 1 from public.reservations r
    where r.property_id = p_property_id
      and r.status in ('accepted', 'confirmed')
      and r.stay_range && v_stay_range
  ) then
    raise exception 'Selected dates are already booked';
  end if;

  -- Authoritative pricing from database
  select * into v_pricing
  from public.property_pricing
  where property_id = p_property_id;

  if not found then
    raise exception 'Property pricing is not configured';
  end if;

  select coalesce(max(po.discount_percent), 0) into v_discount_pct
  from public.property_offers po
  where po.property_id = p_property_id
    and po.is_active = true
    and po.valid_until >= v_local_today;

  -- Resolve host commission percentage from host_subscriptions -> subscription_plans
  select coalesce(sp.commission_percent, 10.00) into v_commission_pct
  from public.host_subscriptions hs
  join public.subscription_plans sp on sp.id = hs.plan_id
  where hs.host_id = v_prop.host_id
  limit 1;

  v_base_subtotal := v_pricing.base_nightly_minor * v_nights;
  v_discount_minor := round((v_base_subtotal::numeric * v_discount_pct) / 100.0)::bigint;
  v_discounted_subtotal := greatest(0, v_base_subtotal - v_discount_minor);
  v_taxes_minor := round((v_discounted_subtotal::numeric * v_pricing.tax_rate_bps) / 10000.0)::bigint;
  v_service_fee_minor := round((v_discounted_subtotal::numeric * v_pricing.service_fee_rate_bps) / 10000.0)::bigint;
  v_total_minor := v_discounted_subtotal + v_pricing.cleaning_fee_minor + v_taxes_minor + v_service_fee_minor;

  v_initial_status := case when v_prop.instant_book then 'confirmed'::public.reservation_status else 'pending'::public.reservation_status end;

  select coalesce(nullif(trim(p_guest_name), ''), nullif(trim(full_name), ''), 'Guest traveler'),
         coalesce(nullif(trim(p_guest_email), ''), email)
  into v_clean_name, v_clean_email
  from public.profiles
  where id = v_uid;

  perform set_config('wonderhost.internal_rpc', 'true', true);

  insert into public.reservations (
    property_id,
    guest_user_id,
    host_id,
    idempotency_key,
    check_in,
    check_out,
    adults,
    children,
    infants,
    currency_code,
    total_minor,
    status,
    message_to_host,
    is_demo
  )
  values (
    p_property_id,
    v_uid,
    v_prop.host_id,
    nullif(trim(coalesce(p_idempotency_key, '')), ''),
    p_check_in,
    p_check_out,
    p_adults::smallint,
    coalesce(p_children, 0)::smallint,
    coalesce(p_infants, 0)::smallint,
    v_pricing.currency_code,
    v_total_minor,
    v_initial_status,
    nullif(trim(coalesce(p_message, '')), ''),
    v_prop.is_demo
  )
  returning * into v_created;

  insert into public.reservation_guests (reservation_id, guest_name, guest_email, guest_type)
  values (v_created.id, v_clean_name, v_clean_email, 'primary_adult');

  insert into public.reservation_price_breakdowns (
    reservation_id,
    nights,
    nightly_rate_minor,
    base_subtotal_minor,
    discount_minor,
    cleaning_fee_minor,
    taxes_minor,
    service_fee_minor,
    total_minor,
    currency_code,
    commission_percent
  )
  values (
    v_created.id,
    v_nights,
    v_pricing.base_nightly_minor,
    v_base_subtotal,
    v_discount_minor,
    v_pricing.cleaning_fee_minor,
    v_taxes_minor,
    v_service_fee_minor,
    v_total_minor,
    v_pricing.currency_code,
    coalesce(v_commission_pct, 10.00)
  );

  insert into public.reservation_status_history (
    reservation_id,
    actor_user_id,
    previous_status,
    new_status,
    note
  )
  values (
    v_created.id,
    v_uid,
    null,
    v_initial_status,
    case when v_prop.instant_book then 'Instant confirmation (no live payment taken)' else 'Reservation request submitted' end
  );

  return v_created;
end;
$$;

revoke all on function public.create_reservation_request(uuid, date, date, integer, integer, integer, text, text, text, text) from public;
grant execute on function public.create_reservation_request(uuid, date, date, integer, integer, integer, text, text, text, text) to authenticated;

-- Atomic reservation state transition with inventory locking on acceptance/confirmation
create or replace function public.transition_reservation_status(
  p_reservation_id uuid,
  p_next_status public.reservation_status,
  p_note text default null
)
returns public.reservations
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_res public.reservations%rowtype;
  v_prop public.properties%rowtype;
  v_is_host boolean := false;
  v_is_guest boolean := false;
  v_is_admin boolean := false;
  v_allowed boolean := false;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  select * into v_res
  from public.reservations
  where id = p_reservation_id
  for update;

  if not found then
    raise exception 'Reservation not found';
  end if;

  -- Lock parent property row to coordinate concurrent confirmations/blocks
  select * into v_prop
  from public.properties
  where id = v_res.property_id
  for update;

  v_is_guest := (v_res.guest_user_id = v_uid);
  v_is_admin := public.is_admin();
  select exists (
    select 1 from public.host_profiles hp
    where hp.id = v_res.host_id and hp.user_id = v_uid
  ) into v_is_host;

  if not (v_is_guest or v_is_host or v_is_admin) then
    raise exception 'Unauthorized to modify this reservation';
  end if;

  -- Enforce actor-specific transition rules
  if v_is_guest and not v_is_host and not v_is_admin then
    if p_next_status <> 'cancelled' then
      raise exception 'Guests may only cancel their own reservations';
    end if;
  end if;

  v_allowed := (
    (v_res.status = 'pending' and p_next_status in ('accepted', 'declined', 'cancelled')) or
    (v_res.status = 'accepted' and p_next_status in ('confirmed', 'cancelled')) or
    (v_res.status = 'confirmed' and p_next_status in ('completed', 'cancelled'))
  );

  if not v_allowed then
    raise exception 'Invalid reservation transition from % to %', v_res.status, p_next_status;
  end if;

  -- Atomic inventory validation when moving into accepted or confirmed
  if p_next_status in ('accepted', 'confirmed') then
    if exists (
      select 1 from public.property_blocked_dates b
      where b.property_id = v_res.property_id
        and b.stay_range && v_res.stay_range
    ) then
      raise exception 'Cannot accept/confirm: dates are blocked by host';
    end if;

    if exists (
      select 1 from public.property_availability a
      where a.property_id = v_res.property_id
        and a.stay_date >= v_res.check_in
        and a.stay_date < v_res.check_out
        and a.is_available = false
    ) then
      raise exception 'Cannot accept/confirm: one or more dates are unavailable';
    end if;

    if exists (
      select 1 from public.reservations other
      where other.property_id = v_res.property_id
        and other.id <> v_res.id
        and other.status in ('accepted', 'confirmed')
        and other.stay_range && v_res.stay_range
    ) then
      raise exception 'Cannot accept/confirm: overlapping reservation already exists';
    end if;
  end if;

  perform set_config('wonderhost.internal_rpc', 'true', true);

  update public.reservations
  set status = p_next_status
  where id = v_res.id
  returning * into v_res;

  insert into public.reservation_status_history (
    reservation_id,
    actor_user_id,
    previous_status,
    new_status,
    note
  )
  values (
    v_res.id,
    v_uid,
    (select new_status from public.reservation_status_history where reservation_id = v_res.id order by created_at desc offset 0 limit 1),
    p_next_status,
    nullif(trim(coalesce(p_note, '')), '')
  );

  return v_res;
end;
$$;

revoke all on function public.transition_reservation_status(uuid, public.reservation_status, text) from public;
grant execute on function public.transition_reservation_status(uuid, public.reservation_status, text) to authenticated;
