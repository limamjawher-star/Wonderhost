-- Administrator controls: protect operational records, never grant administrator roles through the UI.
alter table public.profiles add column account_status text not null default 'active' check(account_status in ('active','suspended'));
alter table public.host_profiles add column hosting_suspended boolean not null default false;
grant select(hosting_suspended) on public.host_profiles to anon;
-- Suspended accounts retain read access to existing records, but cannot perform marketplace mutations.
create function wonderhost_private.guard_account_write() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and exists(select 1 from public.profiles where id=auth.uid() and account_status='suspended') then raise exception 'Account suspended; contact support';end if;
 if tg_op='DELETE' then return old;end if;return new;
end $$;
revoke all on function wonderhost_private.guard_account_write() from public,anon,authenticated;
do $$ declare t record;begin
 for t in select tablename from pg_tables where schemaname='public' and tablename not in ('contact_inquiries','notifications') loop
 execute format('create trigger wh_account_write_guard before insert or update or delete on public.%I for each row execute function wonderhost_private.guard_account_write()',t.tablename);
 end loop;
end $$;
-- Block direct Storage mutation using the authoritative status, not JWT metadata.
create function wonderhost_private.active_account() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles where id=auth.uid() and account_status='active') $$;
revoke all on function wonderhost_private.active_account() from public,anon,authenticated;
grant execute on function wonderhost_private.active_account() to authenticated;
create policy wh_active_storage_insert on storage.objects as restrictive for insert to authenticated with check((select wonderhost_private.active_account()));
create policy wh_active_storage_update on storage.objects as restrictive for update to authenticated using((select wonderhost_private.active_account())) with check((select wonderhost_private.active_account()));
create policy wh_active_storage_delete on storage.objects as restrictive for delete to authenticated using((select wonderhost_private.active_account()));
-- Host suspension prevents new listings/changes and publication while preserving existing trips.
create function wonderhost_private.guard_host_listing() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from public.host_profiles h join public.profiles p on p.id=h.user_id where h.id=new.host_id and (h.hosting_suspended or p.account_status='suspended')) and (tg_op='INSERT' or new.status in ('published','approved','pending_review')) then raise exception 'Hosting is suspended';end if;
 return new;
end $$;
revoke all on function wonderhost_private.guard_host_listing() from public,anon,authenticated;
create trigger wh_host_listing_guard before insert or update on public.properties for each row execute function wonderhost_private.guard_host_listing();
-- Existing listing state is retained for drafts; approved/public listings are explicitly suspended.
create function wonderhost_private.admin_host(p_id uuid,p_suspended boolean default null,p_verified boolean default null) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); h public.host_profiles;
begin
 if u is null or not public.is_admin() then raise exception 'Administrator required';end if;
 select * into h from public.host_profiles where id=p_id for update;
 if not found then raise exception 'Host unavailable';end if;
 update public.host_profiles set hosting_suspended=coalesce(p_suspended,hosting_suspended),is_verified=coalesce(p_verified,is_verified) where id=p_id;
 if p_suspended then update public.properties set status='suspended' where host_id=p_id and status in ('published','approved','pending_review');end if;
 insert into public.audit_logs(actor_user_id,actor_label,action,target_type,target_id,target_label,details) values(u,'Administrator','Host moderation updated','user',h.user_id::text,h.display_name,concat('Suspended: ',p_suspended,'; verified: ',p_verified));
 return true;
end $$;
create function public.admin_host(p_id uuid,p_suspended boolean default null,p_verified boolean default null) returns boolean language sql security invoker set search_path='' as $$ select wonderhost_private.admin_host(p_id,p_suspended,p_verified) $$;
create function wonderhost_private.admin_account(p_id uuid,p_status text default null,p_role text default null) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); h uuid; 
begin
 if u is null or not public.is_admin() or u=p_id then raise exception 'Administrator required; cannot change own account';end if;
 perform 1 from public.profiles where id=p_id for update;
 if not found then raise exception 'Account unavailable';end if;
 if exists(select 1 from public.user_roles where user_id=p_id and role='admin') then raise exception 'Administrator accounts require out-of-band management';end if;
 if p_status is not null and p_status not in ('active','suspended') then raise exception 'Invalid account status';end if;
 if p_role is not null and p_role not in ('traveler','host') then raise exception 'Only traveler and host roles are supported';end if;
 select id into h from public.host_profiles where user_id=p_id;
 if p_role='host' then
  if h is null then raise exception 'User must first activate a host profile';end if;
  insert into public.user_roles(user_id,role,granted_by) values(p_id,'host',u) on conflict(user_id,role) do nothing;
 elsif p_role='traveler' then
  if h is not null then perform wonderhost_private.admin_host(h,true,null);end if;
  delete from public.user_roles where user_id=p_id and role='host';
 end if;
 if p_status is not null then
  update public.profiles set account_status=p_status where id=p_id;
  if p_status='suspended' and h is not null then perform wonderhost_private.admin_host(h,true,null);end if;
 end if;
 insert into public.audit_logs(actor_user_id,actor_label,action,target_type,target_id,target_label,details) values(u,'Administrator','Account moderation updated','user',p_id::text,'Account',concat('Status: ',p_status,'; role: ',p_role));
 return true;
end $$;
create function public.admin_account(p_id uuid,p_status text default null,p_role text default null) returns boolean language sql security invoker set search_path='' as $$ select wonderhost_private.admin_account(p_id,p_status,p_role) $$;
-- Public settings are limited to a safe allowlist. Listing review stays mandatory and billing stays disabled.
insert into public.platform_settings(key,value) values('allow_instant_booking','true'),('maintenance_banner','""'),('enabled_currencies','["USD","EUR","GBP","AED","TND","CAD","CHF","AUD"]') on conflict(key) do nothing;
create function wonderhost_private.read_marketplace_settings() returns jsonb language sql stable security definer set search_path='' as $$ select coalesce(jsonb_object_agg(key,value),'{}') from public.platform_settings where key in ('allow_instant_booking','maintenance_banner','enabled_currencies') $$;
create function public.read_marketplace_settings() returns jsonb language sql stable security invoker set search_path='' as $$ select wonderhost_private.read_marketplace_settings() $$;
create function wonderhost_private.admin_settings(p_patch jsonb) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); item record;
begin
 if u is null or not public.is_admin() then raise exception 'Administrator required';end if;
 if jsonb_typeof(p_patch)<>'object' then raise exception 'Invalid settings';end if;
 for item in select * from jsonb_each(p_patch) loop
  if item.key='allow_instant_booking' then if jsonb_typeof(item.value)<>'boolean' then raise exception 'Invalid instant booking setting';end if;
  elsif item.key='maintenance_banner' then if jsonb_typeof(item.value)<>'string' or length(item.value#>>'{}')>300 then raise exception 'Banner exceeds 300 characters';end if;
  elsif item.key='enabled_currencies' then
   if jsonb_typeof(item.value)<>'array' then raise exception 'Invalid currencies';end if;
   if not item.value ? 'USD' or exists(select 1 from jsonb_array_elements_text(item.value) v where v not in ('USD','EUR','GBP','AED','TND','CAD','CHF','AUD')) then raise exception 'USD must remain enabled; unsupported currency';end if;
  else raise exception 'Unsupported marketplace setting';end if;
  insert into public.platform_settings(key,value,updated_by) values(item.key,item.value,u) on conflict(key) do update set value=excluded.value,updated_by=u;
 end loop;
 insert into public.audit_logs(actor_user_id,actor_label,action,target_type,target_id,target_label,details) values(u,'Administrator','Marketplace settings updated','platform','marketplace','Marketplace settings',(select string_agg(k,', ') from jsonb_object_keys(p_patch) k));
 return true;
end $$;
create function public.admin_settings(p_patch jsonb) returns boolean language sql security invoker set search_path='' as $$ select wonderhost_private.admin_settings(p_patch) $$;
revoke all on function public.admin_host(uuid,boolean,boolean),wonderhost_private.admin_host(uuid,boolean,boolean),public.admin_account(uuid,text,text),wonderhost_private.admin_account(uuid,text,text),public.admin_settings(jsonb),wonderhost_private.admin_settings(jsonb),public.read_marketplace_settings(),wonderhost_private.read_marketplace_settings() from public,anon,authenticated;
grant execute on function public.admin_host(uuid,boolean,boolean),wonderhost_private.admin_host(uuid,boolean,boolean),public.admin_account(uuid,text,text),wonderhost_private.admin_account(uuid,text,text),public.admin_settings(jsonb),wonderhost_private.admin_settings(jsonb) to authenticated;
grant execute on function public.read_marketplace_settings(),wonderhost_private.read_marketplace_settings() to anon,authenticated;
