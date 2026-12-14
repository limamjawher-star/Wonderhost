-- Apply only during a coordinated maintenance/deployment window.
-- This deliberately refuses to touch existing TND amounts instead of guessing units.
begin;
lock table public.currencies, public.property_pricing, public.property_availability, public.reservations, public.reservation_price_breakdowns in share row exclusive mode;
do $$
begin
 if exists(select 1 from public.property_pricing where currency_code='TND')
 or exists(select 1 from public.reservations where currency_code='TND')
 or exists(select 1 from public.reservation_price_breakdowns where currency_code='TND')
 then raise exception 'Existing TND amounts require audited rescaling; stop'; end if;
 if not exists(select 1 from public.currencies where code='TND' and minor_digits in (2,3))
 then raise exception 'Unexpected TND currency metadata'; end if;
end $$;
update public.currencies set minor_digits=3 where code='TND' and minor_digits=2;
commit;
