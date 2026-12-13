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

  if p_check_out - p_check_in > 365 or coalesce(p_infants,0) > 32 or coalesce(p_children,0) > 32 or p_adults > 32 then raise exception 'Invalid stay length or guest counts'; end if;

  -- Lock property row to serialize concurrent availability checks & instant bookings
  select * into v_prop
  from public.properties
  where id = p_property_id
  for update;

  if not found then
    raise exception 'Property not found';
  end if;

  if exists(select 1 from public.host_profiles where id=v_prop.host_id and user_id=v_uid) then raise exception 'Cannot reserve own listing'; end if;
  if p_idempotency_key is not null and length(trim(p_idempotency_key)) > 0 then
    select * into v_existing from public.reservations where guest_user_id=v_uid and property_id=p_property_id and idempotency_key=trim(p_idempotency_key);
    if found then return v_existing; end if;
  end if;
  if v_prop.status <> 'published' or v_prop.is_demo then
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

  select sum(coalesce(a.override_nightly_minor,v_pricing.base_nightly_minor)) into v_base_subtotal from generate_series(p_check_in,p_check_out-1,interval '1 day') g left join public.property_availability a on a.property_id=p_property_id and a.stay_date=g::date;
  v_discount_minor := round((v_base_subtotal::numeric * v_discount_pct) / 100.0)::bigint;
  v_discounted_subtotal := greatest(0, v_base_subtotal - v_discount_minor);
  v_taxes_minor := round((v_discounted_subtotal::numeric * v_pricing.tax_rate_bps) / 10000.0)::bigint;
  v_service_fee_minor := round((v_discounted_subtotal::numeric * v_pricing.service_fee_rate_bps) / 10000.0)::bigint;
  v_total_minor := v_discounted_subtotal + v_pricing.cleaning_fee_minor + v_taxes_minor + v_service_fee_minor;

  v_initial_status := case when v_prop.instant_book and coalesce((select value #>> '{}' from public.platform_settings where key='allow_instant_booking'),'true')='true' then 'confirmed'::public.reservation_status else 'pending'::public.reservation_status end;

  select coalesce(nullif(trim(p_guest_name), ''), nullif(trim(full_name), ''), 'Guest traveler'),
         email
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
    round(v_base_subtotal::numeric/v_nights)::bigint,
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

  if p_next_status = 'completed' and v_res.check_out > timezone(v_prop.timezone, now())::date then raise exception 'Stay has not ended'; end if;
  if p_next_status in ('accepted','confirmed') and (v_res.check_out <= timezone(v_prop.timezone,now())::date or v_prop.status <> 'published') then raise exception 'Reservation no longer eligible'; end if;
  if v_is_guest and not v_is_host and not v_is_admin and p_next_status='cancelled' and v_res.check_in <= timezone(v_prop.timezone,now())::date then raise exception 'Stay has started'; end if;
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


-- Private RPC implementation, public invoker wrappers. No direct reservation writes.
alter function public.create_reservation_request(uuid,date,date,integer,integer,integer,text,text,text,text) set schema wonderhost_private;
create function public.create_reservation_request(p_property_id uuid,p_check_in date,p_check_out date,p_adults integer,p_children integer default 0,p_infants integer default 0,p_guest_name text default null,p_guest_email text default null,p_message text default null,p_idempotency_key text default null) returns public.reservations language sql security invoker set search_path='' as $$ select wonderhost_private.create_reservation_request(p_property_id,p_check_in,p_check_out,p_adults,p_children,p_infants,p_guest_name,p_guest_email,p_message,p_idempotency_key) $$;
alter function public.transition_reservation_status(uuid,public.reservation_status,text) set schema wonderhost_private;
create function public.transition_reservation_status(p_reservation_id uuid,p_next_status public.reservation_status,p_note text default null) returns public.reservations language sql security invoker set search_path='' as $$ select wonderhost_private.transition_reservation_status(p_reservation_id,p_next_status,p_note) $$;
alter function public.admin_moderate_listing(uuid,public.property_status,text,boolean) set schema wonderhost_private;
create function public.admin_moderate_listing(p_property_id uuid,p_next_status public.property_status,p_reason text default null,p_selected boolean default null) returns public.properties language sql security invoker set search_path='' as $$ select wonderhost_private.admin_moderate_listing(p_property_id,p_next_status,p_reason,p_selected) $$;
revoke all on function public.create_reservation_request(uuid,date,date,integer,integer,integer,text,text,text,text),wonderhost_private.create_reservation_request(uuid,date,date,integer,integer,integer,text,text,text,text),public.transition_reservation_status(uuid,public.reservation_status,text),wonderhost_private.transition_reservation_status(uuid,public.reservation_status,text),public.admin_moderate_listing(uuid,public.property_status,text,boolean),wonderhost_private.admin_moderate_listing(uuid,public.property_status,text,boolean) from public,anon,authenticated;
-- Use an allowlisted host edit endpoint, separate from moderation.
create or replace function wonderhost_private.edit_listing(p_id uuid,p_patch jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare p public.properties; item jsonb; st public.property_status; material boolean; 
begin
 if auth.uid() is null or not public.owns_property(p_id) then raise exception 'Not listing owner'; end if;
 select * into p from public.properties where id=p_id for update;
 if not found or p.status in ('archived','suspended') then raise exception 'Listing unavailable'; end if;
 if exists(select 1 from jsonb_object_keys(p_patch) k where k not in ('title','city','region','country','description','category','maxGuests','minStayNights','bedrooms','beds','bathrooms','instantBook','baseNightlyMinor','cleaningFeeMinor','specialOffer','seasonalRates','status','moderationNote')) then raise exception 'Unsupported listing edit'; end if;
 material:=p_patch ?| array['title','city','region','country','description','category','maxGuests','bedrooms','beds','bathrooms'];
 st:=p.status;
 if p_patch ? 'status' then
  if p_patch->>'status'='pending_review' and p.status in ('draft','changes_requested','rejected') then st:='pending_review';
  elsif p_patch->>'status'='archived' then st:='archived';
  elsif p_patch->>'status'='paused' and p.status='published' then st:='draft';
  else raise exception 'Invalid host status transition'; end if;
 elsif material and p.status in ('published','approved') then
  update public.properties set status='changes_requested' where id=p_id;
  st:='pending_review';
 end if;
 if st='pending_review' and not exists(select 1 from public.property_images where property_id=p_id) then raise exception 'Photograph required'; end if;
 update public.properties set title=coalesce(p_patch->>'title',title),city_name=coalesce(p_patch->>'city',city_name),region_name=coalesce(p_patch->>'region',region_name),country_name=coalesce(p_patch->>'country',country_name),description=coalesce(p_patch->>'description',description),category_slug=coalesce(p_patch->>'category',category_slug),max_guests=coalesce((p_patch->>'maxGuests')::smallint,max_guests),min_stay_nights=coalesce((p_patch->>'minStayNights')::smallint,min_stay_nights),bedrooms=coalesce((p_patch->>'bedrooms')::smallint,bedrooms),beds=coalesce((p_patch->>'beds')::smallint,beds),bathrooms=coalesce((p_patch->>'bathrooms')::smallint,bathrooms),instant_book=coalesce((p_patch->>'instantBook')::boolean,instant_book),status=st where id=p_id;
 if p_patch ?| array['baseNightlyMinor','cleaningFeeMinor'] then
  update public.property_pricing set base_nightly_minor=coalesce((p_patch->>'baseNightlyMinor')::bigint,base_nightly_minor),cleaning_fee_minor=coalesce((p_patch->>'cleaningFeeMinor')::bigint,cleaning_fee_minor) where property_id=p_id;
 end if;
 if p_patch ? 'specialOffer' then
  delete from public.property_offers where property_id=p_id;
  if jsonb_typeof(p_patch->'specialOffer')='object' then
   item:=p_patch->'specialOffer';
   if (item->>'discountPercent')::int not between 1 and 60 then raise exception 'Invalid discount'; end if;
   insert into public.property_offers(property_id,discount_percent,label,valid_until) values(p_id,(item->>'discountPercent')::int,item->>'label',(item->>'validUntil')::date);
  end if;
 end if;
 if p_patch ? 'seasonalRates' then
  if jsonb_array_length(p_patch->'seasonalRates')>366 then raise exception 'Too many price rules'; end if;
  update public.property_availability set override_nightly_minor=null where property_id=p_id and override_nightly_minor is not null;
  for item in select value from jsonb_array_elements(p_patch->'seasonalRates') loop
   if (item->>'endDate')::date<(item->>'startDate')::date or (item->>'endDate')::date-(item->>'startDate')::date>365 or (item->>'nightlyMinor')::bigint not between 100 and 100000000 then raise exception 'Invalid seasonal rate'; end if;
   insert into public.property_availability(property_id,stay_date,override_nightly_minor) select p_id,g::date,(item->>'nightlyMinor')::bigint from generate_series((item->>'startDate')::date,(item->>'endDate')::date,interval '1 day') g on conflict(property_id,stay_date) do update set override_nightly_minor=excluded.override_nightly_minor;
  end loop;
 end if;
 return p_id;
end $$;
create function public.edit_listing(p_id uuid,p_patch jsonb) returns uuid language sql security invoker set search_path='' as $$ select wonderhost_private.edit_listing(p_id,p_patch) $$;
create or replace function wonderhost_private.set_inventory_day(p_id uuid,p_date date,p_available boolean) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or not public.owns_property(p_id) then raise exception 'Not listing owner'; end if;
 perform 1 from public.properties where id=p_id and p_date>=timezone(timezone,now())::date for update;
 if not found then raise exception 'Invalid inventory day'; end if;
 insert into public.property_availability(property_id,stay_date,is_available) values(p_id,p_date,p_available) on conflict(property_id,stay_date) do update set is_available=excluded.is_available;
 return p_available;
end $$;
create function public.set_inventory_day(p_id uuid,p_date date,p_available boolean) returns boolean language sql security invoker set search_path='' as $$ select wonderhost_private.set_inventory_day(p_id,p_date,p_available) $$;
revoke all on function public.edit_listing(uuid,jsonb),wonderhost_private.edit_listing(uuid,jsonb),public.set_inventory_day(uuid,date,boolean),wonderhost_private.set_inventory_day(uuid,date,boolean) from public,anon,authenticated;
grant execute on function public.edit_listing(uuid,jsonb),wonderhost_private.edit_listing(uuid,jsonb),public.set_inventory_day(uuid,date,boolean),wonderhost_private.set_inventory_day(uuid,date,boolean) to authenticated;
grant select on public.reservation_guests to authenticated;
-- Booking and moderation wrappers remain gated until rollback-scoped tests complete.
