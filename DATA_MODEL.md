# WonderHost Data Model (Phase 2A)

WonderHost's PostgreSQL schema spans **39 tables** organized across 8 version-controlled migrations in `supabase/migrations/`:

## 1. Identity, Roles & Host Profiles (`0002_users_and_roles.sql`)
- `profiles` (1:1 with `auth.users`): email, full name, avatar URL, phone, bio.
- `user_roles`: normalized role grants (`traveler`, `host`, `admin`) with `unique (user_id, role)`. `handle_new_user()` assigns `'traveler'` only and ignores `raw_user_meta_data` role claims.
- `user_preferences`: persisted `preferred_locale` (`en`, `fr`, `ar`) and `preferred_currency`.
- `host_profiles`: host storefront identity, bio, languages, response metrics, and `is_demo` flag; activated via `activate_host_profile()` RPC (grants `'host'`, never `'admin'`).

## 2. Geography & Catalogs (`0003_geography_and_catalog.sql`)
- `currencies` (with `is_demo_rate = true` transparency), `countries`, `regions`, `cities`.
- `property_categories`, `amenities`, `experience_categories`.

## 3. Properties & Listing Lifecycle (`0004_properties_and_lifecycle.sql`)
- `properties`: slug, category, city/region/country, timezone, coordinates, capacity, cancellation policy, instant book, `status` (`draft`, `pending_review`, `changes_requested`, `approved`, `published`, `rejected`, `suspended`, `archived`), `selected`, `is_demo`.
- `property_images`: bucket ID (`property-photos-public` | `property-photos-private` | `external-demo`), `storage_path`, `public_url`, ordering.
- `property_amenities`, `property_experiences`, `property_rules`, `property_pricing`, `property_offers`, `property_availability`.
- `property_blocked_dates`: host blocks with GiST `[)` `daterange` exclusion (`property_blocked_dates_no_overlap`).
- `listing_approval_history`: immutable status transition audit trail.
- **Trigger `enforce_property_lifecycle_and_ownership()`**: blocks hosts from self-approving/publishing unapproved listings and forces re-review (`pending_review`) if material fields change on an `approved` or `published` property.

## 4. Reservations & Double-Booking Prevention (`0005_reservations_and_concurrency.sql`)
- `reservations`: includes generated `stay_range daterange generated always as (daterange(check_in, check_out, '[)')) stored`, idempotency key `unique (guest_user_id, property_id, idempotency_key)`, and partial GiST exclusion constraint `reservations_no_confirmed_overlap` on `(property_id WITH =, stay_range WITH &&) WHERE (status IN ('accepted', 'confirmed'))`.
- `reservation_guests`, `reservation_price_breakdowns` (immutable financial snapshot), `reservation_status_history`.
- **Trigger `prevent_reservation_tampering()`**: blocks direct client `UPDATE` mutations to financial or ownership fields; all transitions must go through `create_reservation_request()` or `transition_reservation_status()`.

## 5. Travelers, Communications, SaaS & Admin (`0006_travelers_comms_saas_admin.sql`)
- Traveler engagement: `favorites`, `saved_searches`, `reviews` (restricted to completed-stay guests).
- Communications (Phase 2B ready): `conversations`, `conversation_participants`, `messages`, `notifications`.
- Host SaaS: `subscription_plans` (`billing_active = false`), `host_subscriptions`, `host_storefronts`.
- Governance & Moderation: `content_reports`, `moderation_actions`, `audit_logs`, `platform_settings`, and `admin_moderate_listing()` RPC.
