-- Coordinated empty-beta cutover. Do not execute against unverified existing money rows.
begin;
set local lock_timeout='5s';
lock table public.properties,public.currencies,public.property_pricing,public.property_availability,public.reservations,public.reservation_price_breakdowns in share row exclusive mode;
do $$
declare src text; revised text;
begin
 if exists(select 1 from public.property_pricing where currency_code='TND')
 or exists(select 1 from public.reservations where currency_code='TND')
 or exists(select 1 from public.reservation_price_breakdowns where currency_code='TND')
 then raise exception 'Existing TND records require audited rescaling'; end if;
 if not exists(select 1 from public.currencies where code='TND' and minor_digits=2)
 then raise exception 'Unexpected TND precision'; end if;
 if exists(select 1 from public.properties where country_name<>'Tunisia' or timezone<>'Africa/Tunis')
 then raise exception 'Foreign records require explicit review'; end if;
 -- Preserve existing function definitions, role checks, grants and search_path.
 select pg_get_functiondef('wonderhost_private.save_listing(jsonb,boolean)'::regprocedure) into src;
 revised:=replace(src,'pid:=(p_payload->>''id'')::uuid;', 'pid:=(p_payload->>''id'')::uuid; if coalesce(p_payload->>''currencyCode'',''USD'')=''TND'' and coalesce(p_payload->>''currencyMinorDigits'','''')<>''3'' then raise exception ''TND millime client required''; end if; if exists(select 1 from public.property_pricing where property_id=pid and currency_code<>coalesce(p_payload->>''currencyCode'',''USD'')) then raise exception ''Listing currency cannot be changed''; end if;');
 if revised=src then raise exception 'Unexpected save_listing definition'; end if;
 execute revised;
 select pg_get_functiondef('wonderhost_private.edit_listing(uuid,jsonb)'::regprocedure) into src;
 revised:=replace(src,'''moderationNote''))', '''moderationNote'',''currencyMinorDigits''))');
 if revised=src then raise exception 'Unexpected edit_listing key validation'; end if;
 src:=revised;
 revised:=replace(src,'if p_patch ?| array[''baseNightlyMinor'',''cleaningFeeMinor''] then','if p_patch ?| array[''baseNightlyMinor'',''cleaningFeeMinor'',''seasonalRates''] and exists(select 1 from public.property_pricing where property_id=p_id and currency_code=''TND'') and coalesce(p_patch->>''currencyMinorDigits'','''')<>''3'' then raise exception ''TND millime client required''; end if; if p_patch ?| array[''baseNightlyMinor'',''cleaningFeeMinor''] then');
 if revised=src then raise exception 'Unexpected edit_listing price validation'; end if;
 execute revised;
end $$;
alter table public.properties add constraint wonderhost_tunisia_market_check check(country_name='Tunisia' and timezone='Africa/Tunis');
update public.currencies set minor_digits=3 where code='TND';
commit;
