-- Hosted hardening; retain limited staging grants, never enable unverified write paths.
create schema if not exists wonderhost_private;
revoke all on schema wonderhost_private from public;
grant usage on schema wonderhost_private to authenticated;
create or replace function wonderhost_private.is_conversation_member(target uuid)
returns boolean language sql stable security definer set search_path = '' as $$
 select auth.uid() is not null and exists(select 1 from public.conversation_participants cp where cp.conversation_id=target and cp.user_id=auth.uid())
$$;
revoke all on function wonderhost_private.is_conversation_member(uuid) from public, anon, authenticated;
grant execute on function wonderhost_private.is_conversation_member(uuid) to authenticated;
alter policy conversation_participants_select on public.conversation_participants using (wonderhost_private.is_conversation_member(conversation_id) or public.is_admin());
alter policy conversations_participant on public.conversations using (wonderhost_private.is_conversation_member(id) or public.is_admin());
alter policy messages_participant_select on public.messages using (wonderhost_private.is_conversation_member(conversation_id) or public.is_admin());
alter policy messages_participant_insert on public.messages with check (sender_user_id=(select auth.uid()) and wonderhost_private.is_conversation_member(conversation_id));
-- No direct conversation or participant insertion until an atomic creation RPC is certified.
revoke insert,update,delete on public.conversations, public.conversation_participants from authenticated,anon;
create unique index if not exists wh_one_review_per_reservation on public.reviews(reservation_id) where reservation_id is not null;
alter policy reviews_insert_author on public.reviews with check (
 author_user_id=(select auth.uid()) and not is_hidden and not is_demo
 and exists(select 1 from public.reservations r where r.id=reviews.reservation_id and r.property_id=reviews.property_id and r.guest_user_id=(select auth.uid()) and r.status='completed' and r.check_out<=current_date)
);
-- Anonymous policies cannot rely on unavailable admin predicates. Separate by role.
alter policy properties_select_visibility on public.properties to authenticated;
create policy wh_anon_published_properties on public.properties for select to anon using(status='published' and not is_demo);
alter policy property_images_select on public.property_images to authenticated;
create policy wh_anon_property_images_select on public.property_images for select to anon using(public.is_published_property(property_id));
alter policy property_amenities_select on public.property_amenities to authenticated;
create policy wh_anon_property_amenities_select on public.property_amenities for select to anon using(public.is_published_property(property_id));
alter policy property_experiences_select on public.property_experiences to authenticated;
create policy wh_anon_property_experiences_select on public.property_experiences for select to anon using(public.is_published_property(property_id));
alter policy property_rules_select on public.property_rules to authenticated;
create policy wh_anon_property_rules_select on public.property_rules for select to anon using(public.is_published_property(property_id));
alter policy property_pricing_select on public.property_pricing to authenticated;
create policy wh_anon_property_pricing_select on public.property_pricing for select to anon using(public.is_published_property(property_id));
alter policy property_offers_select on public.property_offers to authenticated;
create policy wh_anon_property_offers_select on public.property_offers for select to anon using(public.is_published_property(property_id));
alter policy property_availability_select on public.property_availability to authenticated;
create policy wh_anon_property_availability_select on public.property_availability for select to anon using(public.is_published_property(property_id));
alter policy property_blocked_dates_select on public.property_blocked_dates to authenticated;
create policy wh_anon_property_blocked_dates_select on public.property_blocked_dates for select to anon using(public.is_published_property(property_id));
alter policy reviews_public_select on public.reviews to authenticated;
create policy wh_anon_visible_reviews on public.reviews for select to anon using(not is_hidden and not is_demo and public.is_published_property(property_id));
alter policy host_storefronts_public_select on public.host_storefronts to authenticated;
create policy wh_anon_storefronts on public.host_storefronts for select to anon using(is_enabled);
create or replace function public.is_published_property(p_property_id uuid) returns boolean language sql stable security definer set search_path = '' as $$ select exists(select 1 from public.properties p where p.id=p_property_id and p.status='published' and not p.is_demo) $$;
-- Serialize host inventory writes with booking RPCs and disallow blocking occupied stays.
create or replace function wonderhost_private.guard_inventory() returns trigger language plpgsql security definer set search_path = '' as $$
declare target_range daterange;
begin
 if tg_op='UPDATE' and new.property_id<>old.property_id then raise exception 'Property ownership is immutable'; end if;
 perform 1 from public.properties where id=new.property_id for update;
 if tg_table_name='property_blocked_dates' then target_range:=daterange(new.start_date,new.end_date,'[)');
 elsif not new.is_available then target_range:=daterange(new.stay_date,new.stay_date+1,'[)');
 end if;
 if target_range is not null and exists(select 1 from public.reservations r where r.property_id=new.property_id and r.status in ('accepted','confirmed') and r.stay_range && target_range) then raise exception 'Inventory overlaps confirmed or accepted reservation'; end if;
 return new;
end $$;
revoke all on function wonderhost_private.guard_inventory() from public,anon,authenticated;
create trigger wh_guard_blocked_inventory before insert or update on public.property_blocked_dates for each row execute function wonderhost_private.guard_inventory();
create trigger wh_guard_daily_inventory before insert or update on public.property_availability for each row execute function wonderhost_private.guard_inventory();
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

  v_base_subtotal := v_pricing.base_nightly_minor * v_nights;
  v_discount_minor := round((v_base_subtotal::numeric * v_discount_pct) / 100.0)::bigint;
  v_discounted_subtotal := greatest(0, v_base_subtotal - v_discount_minor);
  v_taxes_minor := round((v_discounted_subtotal::numeric * v_pricing.tax_rate_bps) / 10000.0)::bigint;
  v_service_fee_minor := round((v_discounted_subtotal::numeric * v_pricing.service_fee_rate_bps) / 10000.0)::bigint;
  v_total_minor := v_discounted_subtotal + v_pricing.cleaning_fee_minor + v_taxes_minor + v_service_fee_minor;

  v_initial_status := case when v_prop.instant_book then 'confirmed'::public.reservation_status else 'pending'::public.reservation_status end;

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

-- Restrict RPC exposure again; booking execution remains held until independent identity tests.
revoke execute on function public.create_reservation_request(uuid,date,date,integer,integer,integer,text,text,text,text),public.transition_reservation_status(uuid,public.reservation_status,text) from public,anon,authenticated;
-- Index every currently uncovered public FK, using its actual catalog column order.
do $$ declare f record; cols text; begin
 for f in select c.oid,c.conrelid,c.conkey,c.conname,t.relname from pg_constraint c join pg_class t on t.oid=c.conrelid join pg_namespace n on n.oid=t.relnamespace where c.contype='f' and n.nspname='public' and not exists(select 1 from pg_index i where i.indrelid=c.conrelid and i.indisvalid and i.indpred is null and (i.indkey::smallint[])[0:cardinality(c.conkey)-1]=c.conkey)
 loop select string_agg(quote_ident(a.attname),',' order by k.ord) into cols from unnest(f.conkey) with ordinality k(attnum,ord) join pg_attribute a on a.attrelid=f.conrelid and a.attnum=k.attnum;
 execute format('create index if not exists %I on public.%I (%s)','wh_fk_'||substr(md5(f.conname),1,16),f.relname,cols);
 end loop; end $$;
-- Wrap auth.uid in a scalar subquery in existing policies to permit initplans.
do $$ declare p record; q text; w text; begin
 for p in select * from pg_policies where schemaname='public' and (coalesce(qual,'') like '%auth.uid()%' or coalesce(with_check,'') like '%auth.uid()%') loop
 q:=regexp_replace(p.qual,'auth\.uid\(\)','(select auth.uid())','g'); w:=regexp_replace(p.with_check,'auth\.uid\(\)','(select auth.uid())','g');
 if q is not null then execute format('alter policy %I on public.%I using (%s)',p.policyname,p.tablename,q); end if;
 if w is not null then execute format('alter policy %I on public.%I with check (%s)',p.policyname,p.tablename,w); end if;
 end loop; end $$;
-- Only read access and self-scoped account/preferences/favorites enabled in first connected staging slice.
grant execute on function public.is_admin(), public.current_user_has_role(public.app_role), public.owns_host_profile(uuid),public.owns_property(uuid) to authenticated;
grant execute on function public.is_published_property(uuid) to anon,authenticated;
grant select on public.currencies,public.countries,public.regions,public.cities,public.property_categories,public.amenities,public.experience_categories,public.subscription_plans,public.properties,public.property_pricing,public.property_images,public.property_amenities,public.property_experiences,public.property_rules,public.property_offers to anon,authenticated;
grant select on public.profiles,public.user_roles,public.user_preferences,public.host_profiles,public.favorites,public.reservations,public.reservation_price_breakdowns to authenticated;
grant update(full_name,phone,bio,avatar_url) on public.profiles to authenticated;
grant insert,update on public.user_preferences to authenticated;
grant insert,delete on public.favorites to authenticated;
-- Storage remains private. No host, booking, review or messaging write grants restored.
