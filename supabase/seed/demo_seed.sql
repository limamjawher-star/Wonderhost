-- ============================================================================
-- WonderHost Phase 2A — OPTIONAL DEVELOPMENT DEMO SEED
-- WARNING: FICTIONAL DEMONSTRATION DATA ONLY. DO NOT RUN IN PRODUCTION.
-- ============================================================================
-- Geography & static platform reference catalogs are safe and idempotent.
-- Fictional listings require at least one existing host_profile (created via
-- scripts/seed-demo.mjs in development only); this SQL script never creates
-- auth.users rows or admin privileges.

begin;

insert into public.countries (code, name, default_currency_code)
values
  ('TN', 'Tunisia', 'TND'),
  ('FR', 'France', 'EUR'),
  ('IT', 'Italy', 'EUR'),
  ('MA', 'Morocco', 'EUR'),
  ('CH', 'Switzerland', 'CHF'),
  ('PT', 'Portugal', 'EUR'),
  ('GB', 'United Kingdom', 'GBP'),
  ('AE', 'United Arab Emirates', 'AED'),
  ('CA', 'Canada', 'CAD'),
  ('AU', 'Australia', 'AUD')
on conflict (code) do nothing;

insert into public.regions (country_code, name, slug)
values
  ('TN', 'Jendouba', 'jendouba'),
  ('TN', 'Nabeul', 'nabeul'),
  ('TN', 'Medenine', 'medenine'),
  ('TN', 'Tunis', 'tunis'),
  ('FR', 'Provence', 'provence'),
  ('IT', 'Tuscany', 'tuscany'),
  ('MA', 'Marrakech-Safi', 'marrakech-safi'),
  ('CH', 'Valais', 'valais'),
  ('PT', 'Lisbon', 'lisbon'),
  ('GB', 'Highlands', 'highlands'),
  ('AE', 'Dubai', 'dubai')
on conflict (country_code, slug) do nothing;

with region_lookup as (
  select r.id as region_id, r.country_code, r.slug as region_slug
  from public.regions r
)
insert into public.cities (region_id, country_code, name, slug, timezone, lat, lng)
select
  rl.region_id,
  v.country_code,
  v.name,
  v.slug,
  v.timezone,
  v.lat,
  v.lng
from (
  values
    ('TN', 'jendouba', 'Ain Draham', 'ain-draham', 'Africa/Tunis', 36.7775, 8.6878),
    ('TN', 'jendouba', 'Tabarka', 'tabarka', 'Africa/Tunis', 36.9544, 8.7580),
    ('TN', 'nabeul', 'Hammamet', 'hammamet', 'Africa/Tunis', 36.4000, 10.6167),
    ('TN', 'medenine', 'Djerba', 'djerba', 'Africa/Tunis', 33.8076, 10.8451),
    ('TN', 'tunis', 'Sidi Bou Said', 'sidi-bou-said', 'Africa/Tunis', 36.8687, 10.3417),
    ('FR', 'provence', 'Gordes', 'gordes', 'Europe/Paris', 43.9114, 5.2003),
    ('IT', 'tuscany', 'Siena', 'siena', 'Europe/Rome', 43.3188, 11.3308),
    ('MA', 'marrakech-safi', 'Marrakech', 'marrakech', 'Africa/Casablanca', 31.6295, -7.9811),
    ('CH', 'valais', 'Zermatt', 'zermatt', 'Europe/Zurich', 46.0207, 7.7491),
    ('PT', 'lisbon', 'Lisbon', 'lisbon', 'Europe/Lisbon', 38.7223, -9.1393),
    ('GB', 'highlands', 'Inverness', 'inverness', 'Europe/London', 57.4778, -4.2247),
    ('AE', 'dubai', 'Dubai Marina', 'dubai-marina', 'Asia/Dubai', 25.0805, 55.1403)
) as v(country_code, region_slug, name, slug, timezone, lat, lng)
join region_lookup rl
  on rl.country_code = v.country_code and rl.region_slug = v.region_slug
on conflict (country_code, slug) do nothing;

commit;
