# WonderHost Security Architecture

## 1. Threat Model & Operating Mode Honesty
- **Demonstration Mode (`demo`)**: Runs locally in browser `localStorage`. Local demo accounts and demo admin mode provide **no** real authentication, authorization, or double-booking guarantees and are explicitly labeled as demo-only.
- **Connected Mode (`connected`)**: Enforces Supabase Auth HTTP-only SSR cookies (`supabase.auth.getUser()`), PostgreSQL Row Level Security across all 39 tables, server-side role verification, and database-level concurrency locking.

## 2. Authentication & Role Escalation Prevention
- **No Trust in Client Metadata**: `handle_new_user()` in `0002_users_and_roles.sql` always inserts only `'traveler'` into `public.user_roles`, ignoring any role field inside `raw_user_meta_data`.
- **Privilege Separation**: `activate_host_profile()` allows an authenticated traveler to create a `host_profiles` row and gain `'host'` only. Granting `'admin'` requires direct SQL/service-role administration inside the Supabase project.
- **Server Guards**: `getServerAuthContext()` and `requireRole()` in `lib/auth/guards.ts` verify sessions via `supabase.auth.getUser()` (never `getSession()` alone) and query `public.user_roles` directly.
- **Open Redirect Prevention**: `/auth/callback` validates `next` via `isSafeInternalRedirectPath()`, rejecting protocol-relative (`//`), external scheme (`https://`), and backslash paths.

## 3. Row Level Security & Least-Privilege Grants
- RLS is enabled on all 39 tables (`0007_rls_policies.sql`) after revoking default schema privileges from `anon` and `authenticated`.
- Anonymous visitors (`anon`) can read only `published` properties, their public metadata/pricing/reviews, and static reference catalogs.
- Draft, `pending_review`, `rejected`, and `suspended` properties are readable only by their owning host or a verified `admin`.
- Direct `UPDATE` mutations on `public.reservations` by ordinary users are blocked by `prevent_reservation_tampering()`; bookings and status changes must execute inside `create_reservation_request()` and `transition_reservation_status()`.
- `enforce_property_lifecycle_and_ownership()` prevents hosts from self-approving listings and automatically resets `status` to `'pending_review'` if material fields change after approval.

## 4. Concurrency & Double-Booking Integrity
- `reservations` defines a stored generated `daterange(check_in, check_out, '[)')` (`stay_range`) with partial GiST exclusion `exclude using gist (property_id with =, stay_range with &&) where (status in ('accepted', 'confirmed'))`.
- `create_reservation_request()` acquires `FOR UPDATE` on the target `properties` row, checks local-timezone dates, blocked ranges, and overlapping confirmed/accepted stays, and supports idempotency keys via `unique (guest_user_id, property_id, idempotency_key)`.

## 5. Media Storage Security
- `0008_storage_buckets_and_policies.sql` enforces strict bucket separation:
  - `property-photos-private` (private, 5 MiB limit, JPEG/PNG/WebP only)
  - `property-photos-public` (public read for published listings, 5 MiB limit, JPEG/PNG/WebP only)
  - `avatars` (2 MiB limit, JPEG/PNG/WebP only)
- Write/delete policies require `{auth.uid()}/...` path ownership matching `public.owns_property(...)` for property photos.
- Client upload helper (`lib/storage/media.ts`) validates MIME types, sizes, filenames, and path traversal before uploading.

## 6. Secrets & Key Hygiene
- Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are exposed to browser code.
- `SUPABASE_SERVICE_ROLE_KEY` is strictly server-only (used exclusively by optional CLI seed scripts, never imported by Next.js client or API routes).
