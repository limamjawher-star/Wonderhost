-- Single manually refreshed external snapshot per property. Separate from ordinary manual availability.
begin;
alter table public.property_blocked_dates add column external_snapshot boolean not null default false;
create function wonderhost_private.replace_calendar_snapshot(p_id uuid,p_ranges jsonb,p_clear boolean)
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
 return nights;
end $$;
create function public.replace_calendar_snapshot(p_id uuid,p_ranges jsonb,p_clear boolean) returns integer language sql security invoker set search_path='' as $$select wonderhost_private.replace_calendar_snapshot(p_id,p_ranges,p_clear)$$;
create function wonderhost_private.read_host_calendar_ranges(p_id uuid) returns table(start_date date,end_date date) language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not exists(select 1 from public.properties p join public.host_profiles h on h.id=p.host_id join public.profiles u on u.id=h.user_id join public.user_roles r on r.user_id=u.id and r.role='host' where p.id=p_id and h.user_id=auth.uid() and not h.hosting_suspended and u.account_status<>'suspended') then raise exception 'Host access required';end if;
 return query select b.start_date,b.end_date from public.property_blocked_dates b where b.property_id=p_id and b.end_date>(now() at time zone 'Africa/Tunis')::date and b.start_date<(now() at time zone 'Africa/Tunis')::date+365 order by b.start_date limit 366;
end $$;
create function public.read_host_calendar_ranges(p_id uuid) returns table(start_date date,end_date date) language sql stable security invoker set search_path='' as $$select * from wonderhost_private.read_host_calendar_ranges(p_id)$$;
revoke all on function wonderhost_private.replace_calendar_snapshot(uuid,jsonb,boolean),public.replace_calendar_snapshot(uuid,jsonb,boolean),wonderhost_private.read_host_calendar_ranges(uuid),public.read_host_calendar_ranges(uuid) from public,anon,authenticated;
grant execute on function wonderhost_private.replace_calendar_snapshot(uuid,jsonb,boolean),public.replace_calendar_snapshot(uuid,jsonb,boolean),wonderhost_private.read_host_calendar_ranges(uuid),public.read_host_calendar_ranges(uuid) to authenticated;
commit;
