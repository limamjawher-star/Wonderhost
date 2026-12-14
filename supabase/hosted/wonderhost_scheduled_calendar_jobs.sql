-- Opt-in bounded worker queue; ciphertext only, no client-readable credentials.
begin;
create table wonderhost_private.remote_calendar_jobs(
 property_id uuid primary key references public.properties(id) on delete cascade,
 ciphertext text not null check(length(ciphertext) between 40 and 4096),
 next_run timestamptz not null default now(),
 lease uuid, lease_until timestamptz,
 last_success timestamptz, last_attempt timestamptz,
 state text not null default 'pending' check(state in ('pending','running','ok','failed')),
 failures integer not null default 0 check(failures>=0)
);
alter table wonderhost_private.remote_calendar_jobs enable row level security;
revoke all on wonderhost_private.remote_calendar_jobs from public,anon,authenticated,service_role;
create function wonderhost_private.manage_remote_calendar_job(p_id uuid,p_ciphertext text,p_action text) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from public.properties p join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where p.id=p_id and h.user_id=auth.uid() and not h.hosting_suspended and u.account_status<>'suspended') then raise exception 'Host access required';end if;
 perform 1 from public.properties where id=p_id and status not in ('archived','suspended') for update;
 if not found then raise exception 'Property unavailable';end if;
 if p_action='disable' then delete from wonderhost_private.remote_calendar_jobs where property_id=p_id;
 elsif p_action='enable' then
  if p_ciphertext is null or length(p_ciphertext) not between 40 and 4096 or p_ciphertext !~ '^v1[.][A-Za-z0-9_-]+[.][A-Za-z0-9_-]+[.][A-Za-z0-9_-]+$' then raise exception 'Invalid encrypted calendar';end if;
  perform pg_advisory_xact_lock(72400821);
  if not exists(select 1 from wonderhost_private.remote_calendar_jobs where property_id=p_id) and (select count(*) from wonderhost_private.remote_calendar_jobs)>=12 then raise exception 'Pilot calendar capacity reached';end if;
  insert into wonderhost_private.remote_calendar_jobs(property_id,ciphertext) values(p_id,p_ciphertext) on conflict(property_id) do update set ciphertext=excluded.ciphertext,next_run=now(),lease=null,lease_until=null,last_success=null,last_attempt=null,state='pending',failures=0;
 elsif p_action<>'status' or p_action is null then raise exception 'Invalid calendar action';end if;
 select jsonb_build_object('enabled',true,'state',j.state,'lastSuccess',j.last_success,'lastAttempt',j.last_attempt,'nextRun',j.next_run,'failures',j.failures) into result from wonderhost_private.remote_calendar_jobs j where property_id=p_id;
 return coalesce(result,'{"enabled":false}'::jsonb);
end $$;
create function public.manage_remote_calendar_job(p_id uuid,p_ciphertext text,p_action text) returns jsonb language sql security invoker set search_path='' as $$select wonderhost_private.manage_remote_calendar_job(p_id,p_ciphertext,p_action)$$;
create function wonderhost_private.claim_remote_calendar_job() returns jsonb language plpgsql security definer set search_path='' as $$
declare j wonderhost_private.remote_calendar_jobs%rowtype;
begin
 select x.* into j from wonderhost_private.remote_calendar_jobs x join public.properties p on p.id=x.property_id join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where x.next_run<=now() and (x.lease_until is null or x.lease_until<=now()) and p.status='published' and not p.is_demo and not h.hosting_suspended and u.account_status<>'suspended' order by x.next_run,x.property_id limit 1 for update of x skip locked;
 if not found then return null;end if;
 update wonderhost_private.remote_calendar_jobs set lease=gen_random_uuid(),lease_until=now()+interval '2 minutes',state='running',last_attempt=now() where property_id=j.property_id returning * into j;
 return jsonb_build_object('propertyId',j.property_id,'lease',j.lease,'ciphertext',j.ciphertext);
end $$;
create function public.claim_remote_calendar_job() returns jsonb language sql security invoker set search_path='' as $$select wonderhost_private.claim_remote_calendar_job()$$;
create function wonderhost_private.finish_remote_calendar_job(p_id uuid,p_lease uuid,p_ranges jsonb,p_ok boolean) returns boolean language plpgsql security definer set search_path='' as $$
declare j wonderhost_private.remote_calendar_jobs%rowtype; today date; item jsonb; a date; b date; valid boolean:=false;
begin
 select (now() at time zone p.timezone)::date into today from public.properties p join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where p.id=p_id and p.status='published' and not p.is_demo and not h.hosting_suspended and u.account_status<>'suspended' for update of p;
 if not found then return false;end if;
 select * into j from wonderhost_private.remote_calendar_jobs where property_id=p_id and lease=p_lease and lease_until>now() for update;
 if not found then return false;end if;
 if p_ok is true then
  begin
   if p_ranges is null or jsonb_typeof(p_ranges)<>'array' or jsonb_array_length(p_ranges) not between 1 and 365 then raise exception 'Invalid snapshot';end if;
   delete from public.property_blocked_dates where property_id=p_id and external_snapshot;
   for item in select value from jsonb_array_elements(p_ranges) loop
    a:=(item->>'start')::date;b:=(item->>'end')::date;
    if a is null or b is null or a<today or b>today+365 or b<=a then raise exception 'Invalid imported range';end if;
    if exists(select 1 from public.reservations where property_id=p_id and status in ('accepted','confirmed') and stay_range && daterange(a,b,'[)')) then raise exception 'Reservation conflict';end if;
    insert into public.property_blocked_dates(property_id,start_date,end_date,reason,external_snapshot) values(p_id,a,b,'External calendar snapshot',true);
   end loop;
   valid:=true;
  exception when others then valid:=false;end;
 end if;
 update wonderhost_private.remote_calendar_jobs set lease=null,lease_until=null,state=case when valid then 'ok' else 'failed' end,last_success=case when valid then now() else last_success end,failures=case when valid then 0 else least(failures+1,1000000) end,next_run=now()+interval '6 hours' where property_id=p_id;
 return valid;
end $$;
create function public.finish_remote_calendar_job(p_id uuid,p_lease uuid,p_ranges jsonb,p_ok boolean) returns boolean language sql security invoker set search_path='' as $$select wonderhost_private.finish_remote_calendar_job(p_id,p_lease,p_ranges,p_ok)$$;
create or replace function wonderhost_private.replace_calendar_snapshot(p_id uuid,p_ranges jsonb,p_clear boolean)
returns integer language plpgsql security definer set search_path='' as $$
declare today date; item jsonb; a date; b date; nights integer:=0;
begin
 if auth.uid() is null or not exists(select 1 from public.properties p join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where p.id=p_id and h.user_id=auth.uid() and not h.hosting_suspended and u.account_status<>'suspended') then raise exception 'Host access required';end if;
 select (now() at time zone timezone)::date into today from public.properties where id=p_id and status not in ('archived','suspended') for update;
 if not found or p_clear is null or p_ranges is null or jsonb_typeof(p_ranges)<>'array' or jsonb_array_length(p_ranges)>365 then raise exception 'Invalid calendar snapshot';end if;
 if p_clear and jsonb_array_length(p_ranges)<>0 then raise exception 'Clear must be explicit and empty';end if;
 if not p_clear and jsonb_array_length(p_ranges)=0 then raise exception 'Empty snapshot requires explicit clear';end if;
 -- Replacement is atomic. An overlap or bad range rolls back deletion and all inserts.
 delete from public.property_blocked_dates where property_id=p_id and external_snapshot;
 for item in select value from jsonb_array_elements(p_ranges) loop
  a:=(item->>'start')::date;b:=(item->>'end')::date;
  if a is null or b is null or a<today or b>today+365 or b<=a then raise exception 'Invalid imported date range';end if;
  if exists(select 1 from public.reservations where property_id=p_id and status in ('accepted','confirmed') and stay_range && daterange(a,b,'[)')) then raise exception 'Imported dates overlap an accepted reservation';end if;
  insert into public.property_blocked_dates(property_id,start_date,end_date,reason,created_by,external_snapshot) values(p_id,a,b,'External calendar snapshot',auth.uid(),true);
  nights:=nights+(b-a);
 end loop;
 delete from wonderhost_private.remote_calendar_jobs where property_id=p_id;
 return nights;
end $$;

revoke all on function wonderhost_private.manage_remote_calendar_job(uuid,text,text),public.manage_remote_calendar_job(uuid,text,text),wonderhost_private.claim_remote_calendar_job(),public.claim_remote_calendar_job(),wonderhost_private.finish_remote_calendar_job(uuid,uuid,jsonb,boolean),public.finish_remote_calendar_job(uuid,uuid,jsonb,boolean) from public,anon,authenticated,service_role;
grant execute on function wonderhost_private.manage_remote_calendar_job(uuid,text,text),public.manage_remote_calendar_job(uuid,text,text) to authenticated;
grant usage on schema wonderhost_private to service_role;
grant execute on function wonderhost_private.claim_remote_calendar_job(),public.claim_remote_calendar_job(),wonderhost_private.finish_remote_calendar_job(uuid,uuid,jsonb,boolean),public.finish_remote_calendar_job(uuid,uuid,jsonb,boolean) to service_role;
commit;
