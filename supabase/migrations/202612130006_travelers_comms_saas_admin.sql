-- WonderHost Phase 2A — Migration 0006: Travelers, Communication, Host SaaS, and Administration Tables

create table if not exists public.favorites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, property_id)
);

create index if not exists idx_favorites_property_id on public.favorites (property_id);

create table if not exists public.saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  label text not null check (length(trim(label)) >= 1),
  query_string text not null default '',
  destination text,
  category_slug text references public.property_categories(slug) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_saved_searches_user_id on public.saved_searches (user_id, created_at desc);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  reservation_id uuid references public.reservations(id) on delete set null,
  author_user_id uuid not null references public.profiles(id) on delete cascade,
  author_location text not null default '',
  rating smallint not null check (rating between 1 and 5),
  comment text not null check (length(trim(comment)) >= 5),
  is_hidden boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_reviews_property_visible on public.reviews (property_id, is_hidden, created_at desc);

create trigger trg_reviews_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  reservation_id uuid references public.reservations(id) on delete set null,
  subject text not null default '',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_conversations_property on public.conversations (property_id);

create trigger trg_conversations_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

create table if not exists public.conversation_participants (
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_in_thread text not null check (role_in_thread in ('guest', 'host')),
  last_read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (conversation_id, user_id)
);

create index if not exists idx_conversation_participants_user on public.conversation_participants (user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) >= 1 and length(body) <= 2000),
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_messages_conversation_created on public.messages (conversation_id, created_at asc);

-- Future-feature table (Phase 2B): asynchronous in-app & queued notifications (no live external email active yet)
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  notification_type text not null,
  title text not null,
  body text not null,
  channel public.notification_channel not null default 'in_app',
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_notifications_user_unread on public.notifications (user_id, read_at, created_at desc);

-- Host SaaS provisional plans & future billing state (billing inactive at $0 budget)
create table if not exists public.subscription_plans (
  id text primary key check (id in ('free', 'pro')),
  name text not null,
  monthly_price_minor_usd integer not null check (monthly_price_minor_usd >= 0),
  annual_price_minor_usd integer not null check (annual_price_minor_usd >= 0),
  max_properties integer not null check (max_properties >= 1),
  commission_percent numeric(5,2) not null check (commission_percent between 0 and 50),
  is_provisional boolean not null default true,
  billing_active boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_subscription_plans_updated_at
  before update on public.subscription_plans
  for each row execute function public.set_updated_at();

insert into public.subscription_plans (id, name, monthly_price_minor_usd, annual_price_minor_usd, max_properties, commission_percent, is_provisional, billing_active)
values
  ('free', 'Free', 0, 0, 1, 10.00, true, false),
  ('pro', 'Pro', 999, 9900, 5, 5.00, true, false)
on conflict (id) do nothing;

create table if not exists public.host_subscriptions (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null unique references public.host_profiles(id) on delete cascade,
  plan_id text not null default 'free' references public.subscription_plans(id),
  status public.subscription_status not null default 'active',
  billing_active boolean not null default false,
  current_period_end timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_host_subscriptions_updated_at
  before update on public.host_subscriptions
  for each row execute function public.set_updated_at();

create table if not exists public.host_storefronts (
  host_id uuid primary key references public.host_profiles(id) on delete cascade,
  headline text not null default '',
  banner_url text,
  custom_tagline text,
  is_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_host_storefronts_updated_at
  before update on public.host_storefronts
  for each row execute function public.set_updated_at();

create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('review', 'property', 'message')),
  target_id uuid not null,
  reason text not null check (length(trim(reason)) >= 3),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_content_reports_status on public.content_reports (status, created_at desc);

create trigger trg_content_reports_updated_at
  before update on public.content_reports
  for each row execute function public.set_updated_at();

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_user_id uuid not null references public.profiles(id) on delete restrict,
  target_type text not null check (target_type in ('property', 'review', 'user', 'report')),
  target_id uuid not null,
  action text not null,
  reason text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_moderation_actions_target on public.moderation_actions (target_type, target_id, created_at desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  actor_label text not null,
  action text not null,
  target_type text not null check (target_type in ('property', 'review', 'reservation', 'platform', 'user', 'storage')),
  target_id text not null,
  target_label text not null default '',
  details text not null default '',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_audit_logs_created on public.audit_logs (created_at desc);

create table if not exists public.platform_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_platform_settings_updated_at
  before update on public.platform_settings
  for each row execute function public.set_updated_at();

insert into public.platform_settings (key, value)
values
  ('pricing_fees', '{"estimated_tax_rate_bps": 800, "service_fee_rate_bps": 1000}'::jsonb),
  ('billing_status', '{"billing_active": false, "note": "Provisional Phase 2A schema; payments inactive"}'::jsonb)
on conflict (key) do nothing;

-- Privileged Admin RPC: explicitly verifies is_admin() from public.user_roles,
-- transitions property lifecycle status, records moderation_actions + audit_logs.
create or replace function public.admin_moderate_listing(
  p_property_id uuid,
  p_next_status public.property_status,
  p_reason text default null,
  p_selected boolean default null
)
returns public.properties
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
  v_prop public.properties%rowtype;
begin
  if v_uid is null or not public.is_admin() then
    raise exception 'Administrator authorization required';
  end if;

  if p_next_status in ('rejected', 'changes_requested', 'suspended') and length(trim(coalesce(p_reason, ''))) < 3 then
    raise exception 'A moderation reason is required when rejecting, requesting changes, or suspending';
  end if;

  update public.properties
  set status = p_next_status,
      rejection_reason = case
        when p_next_status in ('published', 'approved') then null
        else coalesce(nullif(trim(p_reason), ''), rejection_reason)
      end,
      selected = coalesce(p_selected, selected)
  where id = p_property_id
  returning * into v_prop;

  if not found then
    raise exception 'Property not found';
  end if;

  insert into public.moderation_actions (moderator_user_id, target_type, target_id, action, reason)
  values (v_uid, 'property', v_prop.id, p_next_status::text, p_reason);

  insert into public.audit_logs (actor_user_id, actor_label, action, target_type, target_id, target_label, details)
  values (
    v_uid,
    'Admin',
    'Listing ' || p_next_status::text,
    'property',
    v_prop.id::text,
    v_prop.title,
    coalesce(nullif(trim(p_reason), ''), 'Status updated by administrator')
  );

  return v_prop;
end;
$$;

revoke all on function public.admin_moderate_listing(uuid, public.property_status, text, boolean) from public;
grant execute on function public.admin_moderate_listing(uuid, public.property_status, text, boolean) to authenticated;
