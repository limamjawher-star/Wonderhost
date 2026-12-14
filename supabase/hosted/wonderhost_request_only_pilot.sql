-- Keep the limited pilot request-only until a separately reviewed release changes this policy.
begin;
insert into public.platform_settings(key,value) values('allow_instant_booking','false'::jsonb)
on conflict(key) do update set value=excluded.value;
alter table public.platform_settings add constraint wh_request_only_pilot
check (key<>'allow_instant_booking' or value='false'::jsonb);
-- Preserve function signature, ownership and existing grants. Fail closed if the row is absent.
do $migration$
declare definition text; previous text; changed text;
begin
 select pg_get_functiondef('wonderhost_private.create_reservation_request(uuid,date,date,integer,integer,integer,text,text,text,text)'::regprocedure) into definition;
 previous:=$old$coalesce((select value #>> '{}' from public.platform_settings where key='allow_instant_booking'),'true')='true'$old$;
 changed:=replace(definition,previous,$new$coalesce((select value #>> '{}' from public.platform_settings where key='allow_instant_booking'),'false')='true'$new$);
 if changed=definition then raise exception 'Unexpected booking implementation; refuse migration';end if;
 previous:=$old$case when v_prop.instant_book then 'Instant confirmation (no live payment taken)' else 'Reservation request submitted' end$old$;
 definition:=replace(changed,previous,$new$case when v_initial_status='confirmed' then 'Instant confirmation (no live payment taken)' else 'Reservation request submitted' end$new$);
 if definition=changed then raise exception 'Unexpected reservation history implementation; refuse migration';end if;
 execute definition;
end $migration$;
commit;
