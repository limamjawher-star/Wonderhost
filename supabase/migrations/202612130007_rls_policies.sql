-- WonderHost Phase 2A — Migration 0007: Row Level Security (Least-Privilege Grants & Policies)

-- Enable RLS on every public table exposed through the Supabase Data API
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.host_profiles enable row level security;
alter table public.currencies enable row level security;
alter table public.countries enable row level security;
alter table public.regions enable row level security;
alter table public.cities enable row level security;
alter table public.property_categories enable row level security;
alter table public.amenities enable row level security;
alter table public.experience_categories enable row level security;
alter table public.properties enable row level security;
alter table public.property_images enable row level security;
alter table public.property_amenities enable row level security;
alter table public.property_experiences enable row level security;
alter table public.property_rules enable row level security;
alter table public.property_pricing enable row level security;
alter table public.property_offers enable row level security;
alter table public.property_availability enable row level security;
alter table public.property_blocked_dates enable row level security;
alter table public.listing_approval_history enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_guests enable row level security;
alter table public.reservation_price_breakdowns enable row level security;
alter table public.reservation_status_history enable row level security;
alter table public.favorites enable row level security;
alter table public.saved_searches enable row level security;
alter table public.reviews enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.subscription_plans enable row level security;
alter table public.host_subscriptions enable row level security;
alter table public.host_storefronts enable row level security;
alter table public.content_reports enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.audit_logs enable row level security;
alter table public.platform_settings enable row level security;

-- Revoke broad default privileges and apply explicit least-privilege grants
revoke all on all tables in schema public from anon, authenticated;

-- Public reference catalogs (read-only)
grant select on
  public.currencies,
  public.countries,
  public.regions,
  public.cities,
  public.property_categories,
  public.amenities,
  public.experience_categories,
  public.subscription_plans
to anon, authenticated;

-- Public marketplace discovery tables (filtered by RLS to published properties)
grant select on
  public.properties,
  public.property_images,
  public.property_amenities,
  public.property_experiences,
  public.property_rules,
  public.property_pricing,
  public.property_offers,
  public.property_availability,
  public.property_blocked_dates,
  public.reviews,
  public.host_profiles,
  public.host_storefronts
to anon, authenticated;

-- Authenticated mutations & private traveler/host/admin reads
grant select, update on public.profiles to authenticated;
grant select on public.user_roles to authenticated;
grant select, insert, update on public.user_preferences to authenticated;
grant insert, update on public.host_profiles, public.host_storefronts to authenticated;
grant select, insert, update, delete on
  public.properties,
  public.property_images,
  public.property_amenities,
  public.property_experiences,
  public.property_rules,
  public.property_pricing,
  public.property_offers,
  public.property_availability,
  public.property_blocked_dates,
  public.favorites,
  public.saved_searches
to authenticated;

grant select, insert, update on public.reviews to authenticated;
grant select on
  public.reservations,
  public.reservation_guests,
  public.reservation_price_breakdowns,
  public.reservation_status_history,
  public.listing_approval_history,
  public.host_subscriptions,
  public.moderation_actions,
  public.audit_logs
to authenticated;
grant select, insert, update on public.conversations, public.conversation_participants, public.messages, public.notifications, public.content_reports to authenticated;
grant select, update on public.platform_settings to authenticated;
grant update on public.currencies, public.subscription_plans to authenticated;

-- Helper predicates inside RLS
create or replace function public.owns_host_profile(p_host_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1 from public.host_profiles hp
    where hp.id = p_host_id and hp.user_id = auth.uid()
  );
$$;

revoke all on function public.owns_host_profile(uuid) from public;
grant execute on function public.owns_host_profile(uuid) to anon, authenticated;

create or replace function public.owns_property(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, auth, pg_temp
as $$
  select exists (
    select 1
    from public.properties p
    join public.host_profiles hp on hp.id = p.host_id
    where p.id = p_property_id and hp.user_id = auth.uid()
  );
$$;

revoke all on function public.owns_property(uuid) from public;
grant execute on function public.owns_property(uuid) to anon, authenticated;

create or replace function public.is_published_property(p_property_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.properties p
    where p.id = p_property_id and p.status = 'published'
  );
$$;

revoke all on function public.is_published_property(uuid) from public;
grant execute on function public.is_published_property(uuid) to anon, authenticated;

-- 1. PROFILES
create policy "profiles_select_self_or_admin" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.is_admin());

create policy "profiles_update_self" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- 2. USER_ROLES (read own roles or admin; no direct client writes — prevents self-escalation)
create policy "user_roles_select_self_or_admin" on public.user_roles
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- 3. USER_PREFERENCES
create policy "user_preferences_rw_self" on public.user_preferences
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 4. HOST_PROFILES & HOST_STOREFRONTS (public storefront read, host-owner write)
create policy "host_profiles_public_select" on public.host_profiles
  for select to anon, authenticated
  using (true);

create policy "host_profiles_insert_self" on public.host_profiles
  for insert to authenticated
  with check (user_id = auth.uid());

create policy "host_profiles_update_self" on public.host_profiles
  for update to authenticated
  using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

create policy "host_storefronts_public_select" on public.host_storefronts
  for select to anon, authenticated
  using (is_enabled = true or public.owns_host_profile(host_id) or public.is_admin());

create policy "host_storefronts_owner_write" on public.host_storefronts
  for all to authenticated
  using (public.owns_host_profile(host_id) or public.is_admin())
  with check (public.owns_host_profile(host_id) or public.is_admin());

-- 5. CATALOGS (public read, admin write on currencies & subscription_plans)
create policy "currencies_public_select" on public.currencies for select to anon, authenticated using (true);
create policy "currencies_admin_update" on public.currencies for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "countries_public_select" on public.countries for select to anon, authenticated using (true);
create policy "regions_public_select" on public.regions for select to anon, authenticated using (true);
create policy "cities_public_select" on public.cities for select to anon, authenticated using (true);
create policy "categories_public_select" on public.property_categories for select to anon, authenticated using (true);
create policy "amenities_public_select" on public.amenities for select to anon, authenticated using (true);
create policy "experiences_public_select" on public.experience_categories for select to anon, authenticated using (true);
create policy "plans_public_select" on public.subscription_plans for select to anon, authenticated using (true);
create policy "plans_admin_update" on public.subscription_plans for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 6. PROPERTIES & CHILD TABLES
create policy "properties_select_visibility" on public.properties
  for select to anon, authenticated
  using (
    status = 'published'
    or (auth.uid() is not null and (public.owns_host_profile(host_id) or public.is_admin()))
  );

create policy "properties_insert_host" on public.properties
  for insert to authenticated
  with check (
    public.owns_host_profile(host_id)
    and public.current_user_has_role('host'::public.app_role)
    and status in ('draft', 'pending_review')
    and selected = false
  );

create policy "properties_update_host_or_admin" on public.properties
  for update to authenticated
  using (public.owns_host_profile(host_id) or public.is_admin())
  with check (public.owns_host_profile(host_id) or public.is_admin());

create policy "properties_delete_draft_host_or_admin" on public.properties
  for delete to authenticated
  using ((public.owns_host_profile(host_id) and status in ('draft', 'archived')) or public.is_admin());

-- Child tables inherit visibility from parent property
create policy "property_images_select" on public.property_images
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_images_write" on public.property_images
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_amenities_select" on public.property_amenities
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_amenities_write" on public.property_amenities
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_experiences_select" on public.property_experiences
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_experiences_write" on public.property_experiences
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_rules_select" on public.property_rules
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_rules_write" on public.property_rules
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_pricing_select" on public.property_pricing
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_pricing_write" on public.property_pricing
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_offers_select" on public.property_offers
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_offers_write" on public.property_offers
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_availability_select" on public.property_availability
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_availability_write" on public.property_availability
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "property_blocked_dates_select" on public.property_blocked_dates
  for select to anon, authenticated
  using (public.is_published_property(property_id) or public.owns_property(property_id) or public.is_admin());
create policy "property_blocked_dates_write" on public.property_blocked_dates
  for all to authenticated
  using (public.owns_property(property_id) or public.is_admin())
  with check (public.owns_property(property_id) or public.is_admin());

create policy "listing_approval_history_select" on public.listing_approval_history
  for select to authenticated
  using (public.owns_property(property_id) or public.is_admin());

-- 7. RESERVATIONS & BREAKDOWNS (never accessible to anon; mutations only via RPCs)
create policy "reservations_select_participant_or_admin" on public.reservations
  for select to authenticated
  using (
    guest_user_id = auth.uid()
    or public.owns_host_profile(host_id)
    or public.is_admin()
  );

create policy "reservation_guests_select_participant_or_admin" on public.reservation_guests
  for select to authenticated
  using (
    exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (r.guest_user_id = auth.uid() or public.owns_host_profile(r.host_id) or public.is_admin())
    )
  );

create policy "reservation_breakdowns_select_participant_or_admin" on public.reservation_price_breakdowns
  for select to authenticated
  using (
    exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (r.guest_user_id = auth.uid() or public.owns_host_profile(r.host_id) or public.is_admin())
    )
  );

create policy "reservation_history_select_participant_or_admin" on public.reservation_status_history
  for select to authenticated
  using (
    exists (
      select 1 from public.reservations r
      where r.id = reservation_id
        and (r.guest_user_id = auth.uid() or public.owns_host_profile(r.host_id) or public.is_admin())
    )
  );

-- 8. TRAVELERS (FAVORITES, SAVED SEARCHES, REVIEWS)
create policy "favorites_self" on public.favorites
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "saved_searches_self" on public.saved_searches
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "reviews_public_select" on public.reviews
  for select to anon, authenticated
  using (
    (is_hidden = false and public.is_published_property(property_id))
    or author_user_id = auth.uid()
    or public.is_admin()
  );

create policy "reviews_insert_author" on public.reviews
  for insert to authenticated
  with check (author_user_id = auth.uid() and public.is_published_property(property_id));

create policy "reviews_update_author_or_admin" on public.reviews
  for update to authenticated
  using (author_user_id = auth.uid() or public.is_admin())
  with check (author_user_id = auth.uid() or public.is_admin());

-- 9. COMMUNICATION & NOTIFICATIONS
create policy "conversations_participant" on public.conversations
  for select to authenticated
  using (
    exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = id and cp.user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "conversations_insert_auth" on public.conversations
  for insert to authenticated
  with check (public.is_published_property(property_id));

create policy "conversation_participants_select" on public.conversation_participants
  for select to authenticated
  using (
    user_id = auth.uid()
    or exists (
      select 1 from public.conversation_participants cp2
      where cp2.conversation_id = conversation_id and cp2.user_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "conversation_participants_insert" on public.conversation_participants
  for insert to authenticated
  with check (user_id = auth.uid() or public.is_admin());

create policy "messages_participant_select" on public.messages
  for select to authenticated
  using (
    exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = conversation_id and cp.user_id = auth.uid()
    ) or public.is_admin()
  );

create policy "messages_participant_insert" on public.messages
  for insert to authenticated
  with check (
    sender_user_id = auth.uid()
    and exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = conversation_id and cp.user_id = auth.uid()
    )
  );

create policy "notifications_self" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

create policy "notifications_mark_read_self" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 10. HOST SUBSCRIPTIONS & ADMIN MODERATION
create policy "host_subscriptions_owner_or_admin" on public.host_subscriptions
  for select to authenticated
  using (public.owns_host_profile(host_id) or public.is_admin());

create policy "content_reports_insert_auth" on public.content_reports
  for insert to authenticated
  with check (reporter_user_id = auth.uid());

create policy "content_reports_select_own_or_admin" on public.content_reports
  for select to authenticated
  using (reporter_user_id = auth.uid() or public.is_admin());

create policy "content_reports_admin_update" on public.content_reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "moderation_actions_admin_select" on public.moderation_actions
  for select to authenticated
  using (public.is_admin());

create policy "audit_logs_admin_select" on public.audit_logs
  for select to authenticated
  using (public.is_admin());

create policy "platform_settings_admin_rw" on public.platform_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
