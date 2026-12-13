-- ============================================================================
-- WonderHost Phase 2A — RLS, Role Escalation & Concurrency Verification Suite
-- Run inside a transaction in a local/staging Supabase SQL session.
-- Note: rolls back at the end so staging data remains clean.
-- ============================================================================

begin;

do $$
declare
  v_host_uid uuid := '11111111-1111-4111-8111-111111111111';
  v_guest_a_uid uuid := '22222222-2222-4222-8222-222222222222';
  v_guest_b_uid uuid := '33333333-3333-4333-8333-333333333333';
  v_admin_uid uuid := '44444444-4444-4444-8444-444444444444';
  v_host_id uuid;
  v_prop_id uuid;
  v_res_1 public.reservations;
  v_res_adj public.reservations;
  v_count integer;
  v_err text;
begin
  -- 1. Create synthetic auth users (on_auth_user_created must assign 'traveler' only, even if metadata requests admin)
  insert into auth.users (id, email, raw_user_meta_data, aud, role)
  values
    (v_host_uid, 'verify-host@wonderhost.test', '{"role":"admin","full_name":"Verify Host"}'::jsonb, 'authenticated', 'authenticated'),
    (v_guest_a_uid, 'verify-guesta@wonderhost.test', '{"full_name":"Guest A"}'::jsonb, 'authenticated', 'authenticated'),
    (v_guest_b_uid, 'verify-guestb@wonderhost.test', '{"full_name":"Guest B"}'::jsonb, 'authenticated', 'authenticated'),
    (v_admin_uid, 'verify-admin@wonderhost.test', '{"full_name":"Verify Admin"}'::jsonb, 'authenticated', 'authenticated');

  -- Verify metadata role escalation was ignored
  select count(*) into v_count
  from public.user_roles
  where user_id = v_host_uid and role = 'admin';
  if v_count <> 0 then
    raise exception 'SECURITY FAILURE: handle_new_user allowed metadata admin escalation';
  end if;

  -- Explicitly grant admin only to v_admin_uid as superuser
  insert into public.user_roles (user_id, role, granted_by)
  values (v_admin_uid, 'admin', v_admin_uid);

  -- 2. Activate host profile as v_host_uid
  perform set_config('request.jwt.claim.sub', v_host_uid::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;

  select * into v_host_id from (
    select (public.activate_host_profile('Verify Host', 'verify-host-slug', 'Ain Draham', 'Tunisia', 'Bio')).id
  ) s;

  -- Insert a draft listing owned by v_host_uid
  insert into public.properties (
    host_id, slug, title, category_slug, city_name, region_name, country_name,
    timezone, lat, lng, bedrooms, beds, bathrooms, max_guests, min_stay_nights,
    instant_book, description, status
  )
  values (
    v_host_id, 'verify-chalet-slug', 'Verify Mountain Chalet', 'chalet', 'Ain Draham', 'Jendouba', 'Tunisia',
    'Africa/Tunis', 36.77, 8.69, 2, 3, 1, 4, 2,
    true, 'A calm mountain chalet used exclusively for PostgreSQL lifecycle and RLS checks.', 'draft'
  )
  returning id into v_prop_id;

  -- 3. Verify host CANNOT self-approve or directly publish from draft
  begin
    update public.properties set status = 'published' where id = v_prop_id;
    raise exception 'SECURITY FAILURE: Host was allowed to self-publish without admin approval';
  exception when others then
    v_err := sqlerrm;
    if v_err like 'SECURITY FAILURE:%' then raise; end if;
  end;

  -- Submit to pending_review as host
  update public.properties set status = 'pending_review' where id = v_prop_id;

  -- 4. Verify anonymous traveler CANNOT see pending_review listing
  reset role;
  perform set_config('request.jwt.claim.sub', '', true);
  set local role anon;
  select count(*) into v_count from public.properties where id = v_prop_id;
  if v_count <> 0 then
    raise exception 'SECURITY FAILURE: Anon could read pending_review property';
  end if;

  -- 5. Approve and publish listing as verified admin
  reset role;
  perform set_config('request.jwt.claim.sub', v_admin_uid::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  perform public.admin_moderate_listing(v_prop_id, 'published', 'Verified by SQL suite', true);

  -- Attach pricing as host
  reset role;
  perform set_config('request.jwt.claim.sub', v_host_uid::text, true);
  set local role authenticated;
  insert into public.property_pricing (property_id, base_nightly_minor, cleaning_fee_minor, currency_code)
  values (v_prop_id, 15000, 4000, 'USD');

  -- 6. Guest A creates confirmed instant-book reservation for [2027-07-10, 2027-07-13)
  reset role;
  perform set_config('request.jwt.claim.sub', v_guest_a_uid::text, true);
  set local role authenticated;
  v_res_1 := public.create_reservation_request(
    v_prop_id, date '2027-07-10', date '2027-07-13', 2, 0, 0, 'Guest A', 'guesta@wonderhost.test', 'Excited to visit', 'idem-key-1'
  );

  -- Idempotency retry returns exact same reservation id
  if (public.create_reservation_request(
    v_prop_id, date '2027-07-10', date '2027-07-13', 2, 0, 0, 'Guest A', 'guesta@wonderhost.test', 'Retry', 'idem-key-1'
  )).id <> v_res_1.id then
    raise exception 'IDEMPOTENCY FAILURE: duplicate idempotency key created a new reservation';
  end if;

  -- 7. Guest B CANNOT read Guest A's reservation, CANNOT overlap [2027-07-11, 2027-07-14),
  --    but CAN book adjacent checkout-day stay [2027-07-13, 2027-07-15)
  reset role;
  perform set_config('request.jwt.claim.sub', v_guest_b_uid::text, true);
  set local role authenticated;

  select count(*) into v_count from public.reservations where id = v_res_1.id;
  if v_count <> 0 then
    raise exception 'SECURITY FAILURE: Guest B could read Guest A reservation';
  end if;

  begin
    perform public.create_reservation_request(
      v_prop_id, date '2027-07-11', date '2027-07-14', 2, 0, 0, 'Guest B', 'guestb@wonderhost.test'
    );
    raise exception 'CONCURRENCY FAILURE: Overlapping reservation was allowed';
  exception when others then
    v_err := sqlerrm;
    if v_err like 'CONCURRENCY FAILURE:%' then raise; end if;
  end;

  v_res_adj := public.create_reservation_request(
    v_prop_id, date '2027-07-13', date '2027-07-15', 2, 0, 0, 'Guest B', 'guestb@wonderhost.test'
  );
  if v_res_adj.status <> 'confirmed' then
    raise exception 'ADJACENT STAY FAILURE: Expected adjacent confirmed reservation';
  end if;

  raise notice 'ALL PHASE 2A SQL RLS, ROLE & CONCURRENCY CHECKS PASSED';
end $$;

rollback;
