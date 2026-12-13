-- WonderHost Phase 2A — Migration 0003: Geography, Currencies, and Reference Catalogs

create table if not exists public.currencies (
  code char(3) primary key,
  symbol text not null,
  name text not null,
  minor_digits smallint not null default 2 check (minor_digits between 0 and 4),
  demo_rate_from_usd numeric(12,6) not null check (demo_rate_from_usd > 0),
  is_demo_rate boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_currencies_updated_at
  before update on public.currencies
  for each row execute function public.set_updated_at();

create table if not exists public.countries (
  code char(2) primary key,
  name text not null unique,
  default_currency_code char(3) not null references public.currencies(code),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_countries_updated_at
  before update on public.countries
  for each row execute function public.set_updated_at();

create table if not exists public.regions (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null references public.countries(code) on delete cascade,
  name text not null,
  slug text not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint regions_country_slug_unique unique (country_code, slug)
);

create index if not exists idx_regions_country_code on public.regions (country_code);

create trigger trg_regions_updated_at
  before update on public.regions
  for each row execute function public.set_updated_at();

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  region_id uuid not null references public.regions(id) on delete cascade,
  country_code char(2) not null references public.countries(code) on delete cascade,
  name text not null,
  slug text not null,
  timezone text not null default 'UTC',
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint cities_country_slug_unique unique (country_code, slug),
  constraint cities_lat_bounds check (lat between -90 and 90),
  constraint cities_lng_bounds check (lng between -180 and 180)
);

create index if not exists idx_cities_region_id on public.cities (region_id);
create index if not exists idx_cities_name on public.cities (name);

create trigger trg_cities_updated_at
  before update on public.cities
  for each row execute function public.set_updated_at();

create table if not exists public.property_categories (
  slug text primary key,
  label_key text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.amenities (
  slug text primary key,
  label_key text not null,
  category_group text not null default 'general',
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.experience_categories (
  slug text primary key,
  label_key text not null,
  created_at timestamptz not null default timezone('utc', now())
);

-- Seed non-fictional static platform catalogs (currencies with explicit is_demo_rate=true flag, categories, amenities, experiences)
insert into public.currencies (code, symbol, name, minor_digits, demo_rate_from_usd, is_demo_rate)
values
  ('USD', '$', 'US Dollar', 2, 1.000000, true),
  ('EUR', '€', 'Euro', 2, 0.920000, true),
  ('GBP', '£', 'British Pound', 2, 0.790000, true),
  ('AED', 'AED', 'UAE Dirham', 2, 3.670000, true),
  ('TND', 'DT', 'Tunisian Dinar', 2, 3.120000, true),
  ('CAD', 'CA$', 'Canadian Dollar', 2, 1.380000, true),
  ('CHF', 'CHF', 'Swiss Franc', 2, 0.880000, true),
  ('AUD', 'A$', 'Australian Dollar', 2, 1.530000, true)
on conflict (code) do nothing;

insert into public.property_categories (slug, label_key, sort_order)
values
  ('villa', 'cat_villa', 1),
  ('apartment', 'cat_apartment', 2),
  ('chalet', 'cat_chalet', 3),
  ('guesthouse', 'cat_guesthouse', 4),
  ('boutique_hotel', 'cat_boutique_hotel', 5),
  ('cabin', 'cat_cabin', 6),
  ('beachfront', 'cat_beachfront', 7),
  ('unique_stay', 'cat_unique_stay', 8)
on conflict (slug) do nothing;

insert into public.amenities (slug, label_key, category_group)
values
  ('wifi', 'am_wifi', 'connectivity'),
  ('pool', 'am_pool', 'outdoor'),
  ('ac', 'am_ac', 'climate'),
  ('free_parking', 'am_free_parking', 'parking'),
  ('kitchen', 'am_kitchen', 'dining'),
  ('pet_friendly', 'am_pet_friendly', 'rules'),
  ('workspace', 'am_workspace', 'work'),
  ('beachfront', 'am_beachfront', 'location'),
  ('fireplace', 'am_fireplace', 'climate'),
  ('washer', 'am_washer', 'laundry'),
  ('ev_charger', 'am_ev_charger', 'parking'),
  ('step_free', 'am_step_free', 'accessibility')
on conflict (slug) do nothing;

insert into public.experience_categories (slug, label_key)
values
  ('romantic', 'exp_romantic'),
  ('family', 'exp_family'),
  ('digital_detox', 'exp_digital_detox'),
  ('remote_work', 'exp_remote_work'),
  ('nature', 'exp_nature'),
  ('luxury', 'exp_luxury'),
  ('beach', 'exp_beach'),
  ('mountain', 'exp_mountain'),
  ('pet_friendly', 'exp_pet_friendly'),
  ('last_minute', 'exp_last_minute')
on conflict (slug) do nothing;
