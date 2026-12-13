-- WonderHost Phase 2A — Migration 0002: Users, Roles, Preferences, and Host Profiles

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  phone text,
  bio text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_email_not_blank check (length(trim(email)) > 3)
);

create unique index if not exists idx_profiles_email_lower on public.profiles (lower(email));

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  granted_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  constraint user_roles_unique_pair unique (user_id, role)
);

create index if not exists idx_user_roles_user_id on public.user_roles (user_id);
create index if not exists idx_user_roles_role on public.user_roles (role);

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'fr', 'ar')),
  preferred_currency char(3) not null default 'USD' check (preferred_currency in ('USD', 'EUR', 'GBP', 'AED', 'TND', 'CAD', 'CHF', 'AUD')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_user_preferences_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();

create table if not exists public.host_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  slug text not null unique,
  display_name text not null,
  city text not null default '',
  country text not null default '',
  bio text not null default '',
  languages text[] not null default array['English'],
  response_rate_pct integer not null default 100 check (response_rate_pct between 0 and 100),
  response_time_hours integer not null default 24 check (response_time_hours between 1 and 168),
  avatar_url text,
  is_verified boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint host_profiles_slug_format check (slug ~ '^[a-z0-9-]+$')
);

create index if not exists idx_host_profiles_user_id on public.host_profiles (user_id);

create trigger trg_host_profiles_updated_at
  before update on public.host_profiles
  for each row execute function public.set_updated_at();

-- Helper: check authenticated user's role in public.user_roles (never user_metadata).
-- Justified SECURITY DEFINER so RLS policies on other tables can inspect user_roles cleanly
-- without triggering RLS recursion. Search path strictly pinned.
create or replace function public.current_user_has_role(target_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.user_roles ur
    where ur.user_id = auth.uid()
      and ur.role = target_role
  );
$$;

revoke all on function public.current_user_has_role(public.app_role) from public;
grant execute on function public.current_user_has_role(public.app_role) to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select public.current_user_has_role('admin'::public.app_role);
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Bootstrap profile + preferences + default 'traveler' role when a new auth user signs up.
-- SECURITY: NEVER trusts user_metadata for 'admin' or privileged roles.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_name text;
begin
  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1), 'Traveler');

  insert into public.profiles (id, email, full_name)
  values (new.id, coalesce(new.email, ''), v_name)
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id, preferred_locale, preferred_currency)
  values (new.id, 'en', 'USD')
  on conflict (user_id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'traveler')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Allow an authenticated traveler to activate a host profile (adds 'host' role safely, never 'admin').
create or replace function public.activate_host_profile(
  p_display_name text,
  p_slug text,
  p_city text default '',
  p_country text default '',
  p_bio text default ''
)
returns public.host_profiles
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_host public.host_profiles;
begin
  if v_uid is null then
    raise exception 'Authentication required';
  end if;

  if length(trim(coalesce(p_display_name, ''))) < 2 then
    raise exception 'Host display name is required';
  end if;

  if p_slug !~ '^[a-z0-9-]{3,80}$' then
    raise exception 'Host slug must contain lowercase letters, numbers, or hyphens';
  end if;

  insert into public.host_profiles (user_id, slug, display_name, city, country, bio)
  values (v_uid, p_slug, trim(p_display_name), coalesce(p_city, ''), coalesce(p_country, ''), coalesce(p_bio, ''))
  on conflict (user_id) do update
    set display_name = excluded.display_name,
        city = excluded.city,
        country = excluded.country,
        bio = excluded.bio
  returning * into v_host;

  insert into public.user_roles (user_id, role, granted_by)
  values (v_uid, 'host', v_uid)
  on conflict (user_id, role) do nothing;

  return v_host;
end;
$$;

revoke all on function public.activate_host_profile(text, text, text, text, text) from public;
grant execute on function public.activate_host_profile(text, text, text, text, text) to authenticated;
