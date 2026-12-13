-- Connected listing, inventory and reservation RPCs. All mutation ownership is checked server-side.
alter table public.properties add column if not exists map_location_known boolean not null default false;
create or replace function wonderhost_private.save_listing(p_payload jsonb,p_submit boolean default false) returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); h uuid; pid uuid; existing public.properties%rowtype; img text; ord integer:=0; d date; item jsonb; st public.property_status; old_status public.property_status; 
begin
 if u is null then raise exception 'Authentication required'; end if;
 select id into h from public.host_profiles where user_id=u;
 if h is null or not public.current_user_has_role('host') then raise exception 'Host required'; end if;
 pid:=(p_payload->>'id')::uuid;
 if pid is null then raise exception 'Listing ID required'; end if;
 select * into existing from public.properties where id=pid for update;
 if found and existing.host_id<>h then raise exception 'Not listing owner'; end if;
 old_status:=existing.status;
 if old_status in ('suspended','archived') then raise exception 'Listing cannot be edited'; end if;
 if not exists(select 1 from pg_catalog.pg_timezone_names where name=p_payload->>'timezone') then raise exception 'Invalid timezone'; end if;
 if length(trim(coalesce(p_payload->>'title',''))) not between 5 and 160 or length(trim(coalesce(p_payload->>'description',''))) not between 30 and 12000 or length(trim(coalesce(p_payload->>'city','')))<2 or length(trim(coalesce(p_payload->>'country','')))<2 then raise exception 'Incomplete listing details'; end if;
 if jsonb_array_length(coalesce(p_payload->'photoPaths','[]')) not between 1 and 20 then raise exception 'Upload 1 to 20 photographs'; end if;
 if (p_payload->>'baseNightlyMinor')::bigint not between 100 and 100000000 or (p_payload->>'cleaningFeeMinor')::bigint not between 0 and 100000000 then raise exception 'Invalid prices'; end if;
 st:=case when p_submit or old_status in ('published','approved','pending_review') then 'pending_review'::public.property_status else 'draft'::public.property_status end;
 -- Privileged RPC chooses status and immutable owner itself, never accepts host-supplied moderation fields.
 insert into public.properties(id,host_id,slug,title,category_slug,city_name,region_name,country_name,timezone,lat,lng,map_location_known,bedrooms,beds,bathrooms,max_guests,min_stay_nights,cancellation_policy,instant_book,wifi_mbps,description,highlights,accessibility_features,status,is_demo)
 values(pid,h,p_payload->>'slug',trim(p_payload->>'title'),p_payload->>'category',p_payload->>'city',p_payload->>'region',p_payload->>'country',p_payload->>'timezone',0,0,false,(p_payload->>'bedrooms')::smallint,(p_payload->>'beds')::smallint,(p_payload->>'bathrooms')::smallint,(p_payload->>'maxGuests')::smallint,(p_payload->>'minStayNights')::smallint,(p_payload->>'cancellationPolicy')::public.cancellation_policy,coalesce((p_payload->>'instantBook')::boolean,false),(p_payload->>'wifiMbps')::integer,p_payload->>'description',array(select jsonb_array_elements_text(coalesce(p_payload->'highlights','[]'))),array(select jsonb_array_elements_text(coalesce(p_payload->'accessibilityFeatures','[]'))),st,false)
 on conflict(id) do update set title=excluded.title,category_slug=excluded.category_slug,city_name=excluded.city_name,region_name=excluded.region_name,country_name=excluded.country_name,timezone=excluded.timezone,bedrooms=excluded.bedrooms,beds=excluded.beds,bathrooms=excluded.bathrooms,max_guests=excluded.max_guests,min_stay_nights=excluded.min_stay_nights,cancellation_policy=excluded.cancellation_policy,instant_book=excluded.instant_book,wifi_mbps=excluded.wifi_mbps,description=excluded.description,highlights=excluded.highlights,accessibility_features=excluded.accessibility_features,status=excluded.status where public.properties.host_id=h;
 if not found then raise exception 'Listing conflict'; end if;
 insert into public.property_pricing(property_id,base_nightly_minor,cleaning_fee_minor,currency_code) values(pid,(p_payload->>'baseNightlyMinor')::bigint,(p_payload->>'cleaningFeeMinor')::bigint,coalesce(p_payload->>'currencyCode','USD')) on conflict(property_id) do update set base_nightly_minor=excluded.base_nightly_minor,cleaning_fee_minor=excluded.cleaning_fee_minor,currency_code=excluded.currency_code;
 delete from public.property_images where property_id=pid;
 for img in select jsonb_array_elements_text(p_payload->'photoPaths') loop
 if img not like u::text||'/'||pid::text||'/%' or not exists(select 1 from storage.objects where bucket_id='property-photos-private' and name=img) then raise exception 'Invalid uploaded photo'; end if;
 insert into public.property_images(property_id,bucket_id,storage_path,sort_order,is_cover) values(pid,'property-photos-private',img,ord,ord=0);ord:=ord+1;
 end loop;
 delete from public.property_amenities where property_id=pid;
 insert into public.property_amenities(property_id,amenity_slug) select pid,value from jsonb_array_elements_text(coalesce(p_payload->'amenities','[]')) on conflict do nothing;
 delete from public.property_experiences where property_id=pid;
 insert into public.property_experiences(property_id,experience_slug) select pid,value from jsonb_array_elements_text(coalesce(p_payload->'experienceTags','[]')) on conflict do nothing;
 delete from public.property_rules where property_id=pid;
 insert into public.property_rules(property_id,rule_text) select pid,value from jsonb_array_elements_text(coalesce(p_payload->'houseRules','[]'));
 for d in select value::date from jsonb_array_elements_text(coalesce(p_payload->'initialBlocks','[]')) loop
 if d>=timezone(p_payload->>'timezone',now())::date then insert into public.property_availability(property_id,stay_date,is_available) values(pid,d,false) on conflict(property_id,stay_date) do update set is_available=false; end if;
 end loop;
 -- Seasonal prices use the existing daily authoritative override table, not a second price source.
 if jsonb_array_length(coalesce(p_payload->'seasonalRates','[]'))>30 then raise exception 'Too many seasonal rates'; end if;
 for item in select value from jsonb_array_elements(coalesce(p_payload->'seasonalRates','[]')) loop
 if (item->>'endDate')::date < (item->>'startDate')::date or (item->>'endDate')::date-(item->>'startDate')::date>365 or (item->>'nightlyMinor')::bigint not between 100 and 100000000 then raise exception 'Invalid seasonal price'; end if;
 insert into public.property_availability(property_id,stay_date,override_nightly_minor) select pid,g::date,(item->>'nightlyMinor')::bigint from generate_series((item->>'startDate')::date,(item->>'endDate')::date,interval '1 day') g on conflict(property_id,stay_date) do update set override_nightly_minor=excluded.override_nightly_minor;
 end loop;
 return pid;
end $$;
-- Use narrowly scoped authenticated wrappers and never grant direct listing writes.
create or replace function public.save_listing(p_payload jsonb,p_submit boolean default false) returns uuid language sql security invoker set search_path='' as $$ select wonderhost_private.save_listing(p_payload,p_submit) $$;
revoke all on function wonderhost_private.save_listing(jsonb,boolean),public.save_listing(jsonb,boolean) from public,anon,authenticated;
grant execute on function wonderhost_private.save_listing(jsonb,boolean),public.save_listing(jsonb,boolean) to authenticated;
-- Allow a host to stage uploads before the listing transaction; keep private until linked and approved.
grant execute on function public.storage_path_uuid(text,integer) to anon,authenticated;
create policy wh_stage_photo_insert on storage.objects for insert to authenticated with check(bucket_id='property-photos-private' and public.storage_path_uuid(name,1)=(select auth.uid()) and public.storage_path_uuid(name,2) is not null and public.current_user_has_role('host') and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}\.(jpg|png|webp)$');
create policy wh_stage_photo_read on storage.objects for select to authenticated using(bucket_id='property-photos-private' and public.storage_path_uuid(name,1)=(select auth.uid()));
create policy wh_stage_photo_cleanup on storage.objects for delete to authenticated using(bucket_id='property-photos-private' and public.storage_path_uuid(name,1)=(select auth.uid()) and not exists(select 1 from public.property_images i where i.bucket_id=storage.objects.bucket_id and i.storage_path=storage.objects.name));
create policy wh_published_photo_read on storage.objects for select to anon,authenticated using(bucket_id='property-photos-private' and exists(select 1 from public.property_images i join public.properties p on p.id=i.property_id where i.storage_path=storage.objects.name and i.bucket_id=storage.objects.bucket_id and p.status='published' and not p.is_demo));
-- No direct writes to the alternative photo bucket. Avoid anonymous calls to auth-only helpers.
drop policy property_photos_public_published_read on storage.objects;
create policy wh_public_bucket_published_read on storage.objects for select to anon,authenticated using(bucket_id='property-photos-public' and public.is_published_property(public.storage_path_uuid(name,2)));
-- Booking reads contain no guest identity in anonymous calendar.
create or replace function wonderhost_private.public_calendar() returns table(property_id uuid,stay_date date) language sql stable security definer set search_path='' as $$
 select distinct x.property_id,x.stay_date from (
 select r.property_id,g::date stay_date from public.reservations r cross join lateral generate_series(greatest(r.check_in,current_date),least(r.check_out-1,current_date+365),interval '1 day') g where r.status in ('accepted','confirmed')
 union all select b.property_id,g::date from public.property_blocked_dates b cross join lateral generate_series(greatest(b.start_date,current_date),least(b.end_date-1,current_date+365),interval '1 day') g
 union all select a.property_id,a.stay_date from public.property_availability a where not a.is_available and a.stay_date between current_date and current_date+365
 ) x join public.properties p on p.id=x.property_id where p.status='published' and not p.is_demo
$$;
create or replace function public.public_calendar() returns table(property_id uuid,stay_date date) language sql stable security invoker set search_path='' as $$ select * from wonderhost_private.public_calendar() $$;
revoke all on function wonderhost_private.public_calendar(),public.public_calendar() from public,anon,authenticated;
grant execute on function wonderhost_private.public_calendar(),public.public_calendar() to anon,authenticated;
grant select on public.property_availability to anon,authenticated;
-- Keep reservation creation, transition and moderation held until integrated UI checks.
