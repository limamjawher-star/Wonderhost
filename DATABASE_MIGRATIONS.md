# WonderHost Database Migrations

All PostgreSQL schema definitions live in `supabase/migrations/` and must be applied strictly in chronological order:

1. `202612130001_extensions_and_enums.sql`
   - Enables `pgcrypto` and `btree_gist`.
   - Defines enums (`app_role`, `property_status`, `reservation_status`, `cancellation_policy`, `subscription_status`, `moderation_action_type`, `report_status`) and `set_updated_at()`.
2. `202612130002_users_and_roles.sql`
   - Creates `profiles`, `user_roles`, `user_preferences`, `host_profiles`.
   - Creates `current_user_has_role()`, `is_admin()`, `handle_new_user()`, and `activate_host_profile()`.
3. `202612130003_geography_and_catalog.sql`
   - Creates `currencies`, `countries`, `regions`, `cities`, `property_categories`, `amenities`, `experience_categories` and seeds static reference catalogs.
4. `202612130004_properties_and_lifecycle.sql`
   - Creates `properties`, `property_images`, `property_amenities`, `property_experiences`, `property_rules`, `property_pricing`, `property_offers`, `property_availability`, `property_blocked_dates` (GiST `[)` exclusion), `listing_approval_history`.
   - Adds lifecycle and ownership enforcement trigger (`enforce_property_lifecycle_and_ownership()`) and change log trigger.
5. `202612130005_reservations_and_concurrency.sql`
   - Creates `reservations` (with partial GiST exclusion `reservations_no_confirmed_overlap` on `stay_range` for `accepted`/`confirmed` rows and idempotency unique index), `reservation_guests`, `reservation_price_breakdowns`, `reservation_status_history`.
   - Adds `prevent_reservation_tampering()` and atomic RPCs `create_reservation_request()` and `transition_reservation_status()`.
6. `202612130006_travelers_comms_saas_admin.sql`
   - Creates `favorites`, `saved_searches`, `reviews`, `conversations`, `conversation_participants`, `messages`, `notifications`, `subscription_plans` (`billing_active = false`), `host_subscriptions`, `host_storefronts`, `content_reports`, `moderation_actions`, `audit_logs`, `platform_settings`, and `admin_moderate_listing()` RPC.
7. `202612130007_rls_policies.sql`
   - Enables RLS across all 39 public tables, revokes default privileges, applies least-privilege grants, and installs row-level policies.
8. `202612130008_storage_buckets_and_policies.sql`
   - Creates `property-photos-public`, `property-photos-private`, and `avatars` buckets with MIME/size restrictions and owner-scoped `storage.objects` policies.

## Verification
Run `supabase/tests/rls_and_concurrency_verification.sql` inside a transaction in a local or staging PostgreSQL instance (rolled back automatically on completion) to verify RLS isolation, metadata escalation protection, listing lifecycle enforcement, and concurrent overlap prevention.
