-- Private revocable bearer feed: no guest data and no external fetch.
begin;
create table wonderhost_private.calendar_subscriptions(
 property_id uuid primary key references public.properties(id) on delete cascade,
 token_hash bytea not null unique,
 created_at timestamptz not null default now()
);
alter table wonderhost_private.calendar_subscriptions enable row level security;
revoke all on wonderhost_private.calendar_subscriptions from public,anon,authenticated;
create function wonderhost_private.manage_calendar_subscription(p_id uuid,p_rotate boolean)
returns text language plpgsql security definer set search_path='' as $$
declare token text;
begin
 if auth.uid() is null or not exists(select 1 from public.properties p join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where p.id=p_id and h.user_id=auth.uid() and not h.hosting_suspended and u.account_status<>'suspended') then raise exception 'Host access required'; end if;
 if not p_rotate then delete from wonderhost_private.calendar_subscriptions where property_id=p_id;return null;end if;
 token:=replace(pg_catalog.gen_random_uuid()::text,'-','')||replace(pg_catalog.gen_random_uuid()::text,'-','');
 insert into wonderhost_private.calendar_subscriptions(property_id,token_hash) values(p_id,pg_catalog.sha256(pg_catalog.convert_to(token,'UTF8'))) on conflict(property_id) do update set token_hash=excluded.token_hash,created_at=now();
 return token;
end $$;
create function public.manage_calendar_subscription(p_id uuid,p_rotate boolean)
returns text language sql security invoker set search_path='' as $$select wonderhost_private.manage_calendar_subscription(p_id,p_rotate)$$;
create function wonderhost_private.read_calendar_subscription(p_token text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare pid uuid; start_day date:=(now() at time zone 'Africa/Tunis')::date; end_day date:=start_day+365; days jsonb;
begin
 if p_token is null or p_token !~ '^[0-9a-f]{64}$' then return null;end if;
 select p.id into pid from wonderhost_private.calendar_subscriptions s join public.properties p on p.id=s.property_id join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where s.token_hash=pg_catalog.sha256(pg_catalog.convert_to(p_token,'UTF8')) and p.status='published' and not p.is_demo and not h.hosting_suspended and u.account_status<>'suspended';
 if pid is null then return null;end if;
 select coalesce(jsonb_agg(d order by d),'[]'::jsonb) into days from (
  select a.stay_date d from public.property_availability a where a.property_id=pid and not a.is_available and a.stay_date>=start_day and a.stay_date<end_day
  union select g::date from public.reservations r cross join lateral generate_series(greatest(r.check_in,start_day),least(r.check_out-1,end_day-1),interval '1 day') g where r.property_id=pid and r.status in ('accepted','confirmed','completed')
  union select g::date from public.property_blocked_dates b cross join lateral generate_series(greatest(b.start_date,start_day),least(b.end_date-1,end_day-1),interval '1 day') g where b.property_id=pid
 ) dates;
 return jsonb_build_object('start',start_day,'end',end_day,'days',days,'calendarId',pid);
end $$;
create function public.read_calendar_subscription(p_token text)
returns jsonb language sql stable security invoker set search_path='' as $$select wonderhost_private.read_calendar_subscription(p_token)$$;
revoke all on function wonderhost_private.manage_calendar_subscription(uuid,boolean),public.manage_calendar_subscription(uuid,boolean),wonderhost_private.read_calendar_subscription(text),public.read_calendar_subscription(text) from public,anon,authenticated;
grant execute on function wonderhost_private.manage_calendar_subscription(uuid,boolean),public.manage_calendar_subscription(uuid,boolean) to authenticated;
grant execute on function wonderhost_private.read_calendar_subscription(text),public.read_calendar_subscription(text) to anon,authenticated;
commit;
