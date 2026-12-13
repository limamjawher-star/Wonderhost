-- WonderHost Phase 2A — Migration 0004: Properties, Pricing, Availability, Blocked Dates, and Listing Lifecycle

create table if not exists public.properties (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.host_profiles(id) on delete cascade,
  slug text not null unique,
  title text not null check (length(trim(title)) >= 5),
  category_slug text not null references public.property_categories(slug),
  city_id uuid references public.cities(id) on delete set null,
  city_name text not null,
  region_name text not null,
  country_name text not null,
  timezone text not null default 'UTC',
  lat numeric(9,6) not null,
  lng numeric(9,6) not null,
  bedrooms smallint not null check (bedrooms between 1 and 30),
  beds smallint not null check (beds between 1 and 60),
  bathrooms smallint not null check (bathrooms between 1 and 30),
  max_guests smallint not null check (max_guests between 1 and 32),
  min_stay_nights smallint not null default 1 check (min_stay_nights between 1 and 90),
  cancellation_policy public.cancellation_policy not null default 'moderate',
  instant_book boolean not null default false,
  wifi_mbps integer check (wifi_mbps is null or wifi_mbps >= 0),
  workspace_details text,
  description text not null check (length(trim(description)) >= 30),
  highlights text[] not null default array[]::text[],
  accessibility_features text[] not null default array[]::text[],
  selected boolean not null default false,
  status public.property_status not null default 'draft',
  rejection_reason text,
  rating_avg numeric(3,2) not null default 0.00 check (rating_avg between 0 and 5),
  review_count integer not null default 0 check (review_count >= 0),
  is_demo boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint properties_lat_bounds check (lat between -90 and 90),
  constraint properties_lng_bounds check (lng between -180 and 180)
);

create index if not exists idx_properties_host_id on public.properties (host_id);
create index if not exists idx_properties_status on public.properties (status);
create index if not exists idx_properties_category_status on public.properties (category_slug, status);
create index if not exists idx_properties_city_status on public.properties (city_name, status);

create trigger trg_properties_updated_at
  before update on public.properties
  for each row execute function public.set_updated_at();

create table if not exists public.property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  bucket_id text not null default 'property-photos-private' check (bucket_id in ('property-photos-public', 'property-photos-private', 'external-demo')),
  storage_path text not null,
  public_url text,
  alt_text text not null default '',
  sort_order integer not null default 0 check (sort_order >= 0),
  is_cover boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint property_images_unique_path unique (property_id, storage_path)
);

create index if not exists idx_property_images_property_id on public.property_images (property_id, sort_order);

create trigger trg_property_images_updated_at
  before update on public.property_images
  for each row execute function public.set_updated_at();

create table if not exists public.property_amenities (
  property_id uuid not null references public.properties(id) on delete cascade,
  amenity_slug text not null references public.amenities(slug) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (property_id, amenity_slug)
);

create table if not exists public.property_experiences (
  property_id uuid not null references public.properties(id) on delete cascade,
  experience_slug text not null references public.experience_categories(slug) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (property_id, experience_slug)
);

create table if not exists public.property_rules (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  rule_text text not null check (length(trim(rule_text)) >= 3),
  check_in_after time not null default '15:00',
  check_out_before time not null default '11:00',
  pets_allowed boolean not null default false,
  events_allowed boolean not null default false,
  quiet_hours text default '22:00 - 08:00',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_property_rules_property_id on public.property_rules (property_id);

create trigger trg_property_rules_updated_at
  before update on public.property_rules
  for each row execute function public.set_updated_at();

create table if not exists public.property_pricing (
  property_id uuid primary key references public.properties(id) on delete cascade,
  base_nightly_minor bigint not null check (base_nightly_minor >= 100),
  cleaning_fee_minor bigint not null default 0 check (cleaning_fee_minor >= 0),
  currency_code char(3) not null default 'USD' references public.currencies(code),
  tax_rate_bps integer not null default 800 check (tax_rate_bps between 0 and 5000),
  service_fee_rate_bps integer not null default 1000 check (service_fee_rate_bps between 0 and 3000),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_property_pricing_updated_at
  before update on public.property_pricing
  for each row execute function public.set_updated_at();

create table if not exists public.property_offers (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  discount_percent integer not null check (discount_percent between 1 and 70),
  label text not null,
  valid_until date not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_property_offers_active on public.property_offers (property_id, is_active, valid_until);

create trigger trg_property_offers_updated_at
  before update on public.property_offers
  for each row execute function public.set_updated_at();

create table if not exists public.property_availability (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  stay_date date not null,
  is_available boolean not null default true,
  override_nightly_minor bigint check (override_nightly_minor is null or override_nightly_minor >= 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint property_availability_unique_date unique (property_id, stay_date)
);

create index if not exists idx_property_availability_lookup on public.property_availability (property_id, stay_date, is_available);

create trigger trg_property_availability_updated_at
  before update on public.property_availability
  for each row execute function public.set_updated_at();

-- Host-blocked inventory ranges (check-in inclusive, check-out exclusive '[)')
-- Exclusion constraint prevents overlapping redundant blocks for the same property.
create table if not exists public.property_blocked_dates (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  start_date date not null,
  end_date date not null,
  stay_range daterange generated always as (daterange(start_date, end_date, '[)')) stored,
  reason text not null default 'Host block',
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint property_blocked_dates_valid_range check (end_date > start_date),
  constraint property_blocked_dates_no_overlap exclude using gist (property_id with =, stay_range with &&)
);

create index if not exists idx_property_blocked_dates_range on public.property_blocked_dates using gist (property_id, stay_range);

create trigger trg_property_blocked_dates_updated_at
  before update on public.property_blocked_dates
  for each row execute function public.set_updated_at();

-- Immutable approval & moderation audit history for property lifecycle changes
create table if not exists public.listing_approval_history (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  actor_user_id uuid references public.profiles(id) on delete set null,
  previous_status public.property_status,
  new_status public.property_status not null,
  reason text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_listing_approval_history_prop on public.listing_approval_history (property_id, created_at desc);

-- Controlled property listing lifecycle & ownership trigger:
-- Prevents hosts from approving/publishing/selecting their own listings, reassigning host_id,
-- or jumping invalid lifecycle states. Also detects material edits to approved/published listings.
create or replace function public.enforce_property_lifecycle_and_ownership()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_is_admin boolean := false;
  v_is_service boolean := (current_user in ('postgres', 'service_role', 'supabase_admin'));
  v_material_changed boolean := false;
begin
  if v_uid is not null then
    v_is_admin := public.is_admin();
  end if;

  if tg_op = 'INSERT' then
    if not v_is_service and not v_is_admin then
      if new.status not in ('draft', 'pending_review') then
        raise exception 'New listings must begin in draft or pending_review status';
      end if;
      if new.selected is true then
        raise exception 'Only administrators may mark a listing as WonderHost Select';
      end if;
    end if;
    return new;
  end if;

  -- UPDATE rules
  if not v_is_service and not v_is_admin then
    -- Prevent ownership reassignment or tampering with editorial/rating columns
    if new.host_id is distinct from old.host_id then
      raise exception 'Ownership reassignment is forbidden';
    end if;
    if new.selected is distinct from old.selected then
      raise exception 'Only administrators may modify WonderHost Select curation';
    end if;
    if new.rating_avg is distinct from old.rating_avg or new.review_count is distinct from old.review_count then
      raise exception 'Review aggregates are system-managed';
    end if;

    -- Validate host-initiated status transitions
    if new.status is distinct from old.status then
      if not (
        (old.status = 'draft' and new.status in ('pending_review', 'archived')) or
        (old.status = 'changes_requested' and new.status in ('pending_review', 'draft', 'archived')) or
        (old.status = 'approved' and new.status in ('published', 'archived', 'draft')) or
        (old.status = 'published' and new.status in ('draft', 'archived')) or
        (old.status = 'rejected' and new.status in ('draft', 'archived'))
      ) then
        raise exception 'Transition from % to % is not permitted for hosts', old.status, new.status;
      end if;
    end if;

    -- Material changes on approved or published listings require re-review
    v_material_changed := (
      new.title is distinct from old.title or
      new.category_slug is distinct from old.category_slug or
      new.city_name is distinct from old.city_name or
      new.country_name is distinct from old.country_name or
      new.max_guests is distinct from old.max_guests
    );
    if v_material_changed and old.status in ('approved', 'published') and new.status in ('approved', 'published') then
      new.status := 'pending_review';
    end if;
  else
    -- Admin / service transitions validation
    if new.status is distinct from old.status then
      if not (
        (old.status = 'draft' and new.status in ('pending_review', 'archived')) or
        (old.status = 'pending_review' and new.status in ('approved', 'published', 'changes_requested', 'rejected', 'suspended')) or
        (old.status = 'changes_requested' and new.status in ('pending_review', 'approved', 'published', 'rejected', 'archived')) or
        (old.status = 'approved' and new.status in ('published', 'changes_requested', 'suspended', 'archived')) or
        (old.status = 'published' and new.status in ('suspended', 'changes_requested', 'archived', 'draft')) or
        (old.status = 'rejected' and new.status in ('pending_review', 'draft', 'archived')) or
        (old.status = 'suspended' and new.status in ('published', 'changes_requested', 'draft', 'archived')) or
        (old.status = 'archived' and new.status in ('draft', 'pending_review'))
      ) then
        raise exception 'Invalid property status transition from % to %', old.status, new.status;
      end if;
    end if;
  end if;

  if new.status = 'published' and old.status <> 'published' and new.published_at is null then
    new.published_at := timezone('utc', now());
  end if;

  return new;
end;
$$;

create trigger trg_properties_lifecycle
  before insert or update on public.properties
  for each row execute function public.enforce_property_lifecycle_and_ownership();

create or replace function public.log_property_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.listing_approval_history (property_id, actor_user_id, previous_status, new_status, reason)
    values (
      new.id,
      auth.uid(),
      case when tg_op = 'INSERT' then null else old.status end,
      new.status,
      case when new.status in ('rejected', 'changes_requested', 'suspended') then new.rejection_reason else null end
    );
  end if;
  return new;
end;
$$;

create trigger trg_properties_log_status
  after insert or update on public.properties
  for each row execute function public.log_property_status_change();
