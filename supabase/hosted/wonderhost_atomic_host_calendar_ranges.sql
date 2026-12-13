-- Atomic range calendar updates; checkout/end date is exclusive.
create function wonderhost_private.set_inventory_range(p_id uuid,p_start date,p_end date,p_available boolean) returns integer language plpgsql security definer set search_path='' as $$
declare tz text; n integer;
begin
 if auth.uid() is null or not public.owns_property(p_id) or not wonderhost_private.active_account() then raise exception 'Not an active listing owner';end if;
 select timezone into tz from public.properties where id=p_id and status not in ('archived','suspended') for update;
 if not found or p_start is null or p_end is null or p_available is null or p_end<=p_start or p_end-p_start>365 or p_start<timezone(tz,now())::date or p_end>timezone(tz,now())::date+366 then raise exception 'Choose a valid date range within the next year';end if;
 if not p_available and exists(select 1 from public.reservations where property_id=p_id and status in ('accepted','confirmed') and stay_range && daterange(p_start,p_end,'[)')) then raise exception 'Range overlaps an accepted reservation';end if;
 if p_available then
   update public.property_availability set is_available=true where property_id=p_id and stay_date>=p_start and stay_date<p_end and not is_available;
 else
   insert into public.property_availability(property_id,stay_date,is_available) select p_id,g::date,false from generate_series(p_start,p_end-1,interval '1 day') g on conflict(property_id,stay_date) do update set is_available=false;
 end if;
 get diagnostics n=row_count;
 return n;
end $$;
create function public.set_inventory_range(p_id uuid,p_start date,p_end date,p_available boolean) returns integer language sql security invoker set search_path='' as $$ select wonderhost_private.set_inventory_range(p_id,p_start,p_end,p_available) $$;
revoke all on function public.set_inventory_range(uuid,date,date,boolean),wonderhost_private.set_inventory_range(uuid,date,date,boolean) from public,anon,authenticated;
grant execute on function public.set_inventory_range(uuid,date,date,boolean),wonderhost_private.set_inventory_range(uuid,date,date,boolean) to authenticated;
