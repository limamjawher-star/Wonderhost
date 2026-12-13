# WonderHost Supabase Setup Guide

Follow these 12 steps to connect WonderHost to a free-tier Supabase project ($0 cost). Until these variables are configured, WonderHost continues operating safely in local Demonstration Mode.

## 1. Create Supabase Project
1. Sign in to [supabase.com](https://supabase.com) and create a new free-tier project (e.g., `wonderhost-dev`).
2. Wait for the PostgreSQL database to finish provisioning.
3. From **Project Settings → API** (or **Data API / API Keys**), note:
   - Project URL (`NEXT_PUBLIC_SUPABASE_URL`)
   - Publishable / anon key (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`)
   - Service role key (`SUPABASE_SERVICE_ROLE_KEY`, keep strictly server-side for CLI seeding only)

## 2. Authentication Setup
1. In the Supabase Dashboard, open **Authentication → URL Configuration**.
2. Set **Site URL** to `http://localhost:3000` (or your production domain).
3. Add **Redirect URLs**:
   - `http://localhost:3000/auth/callback`
   - `http://localhost:3000/auth/reset-password`
   - Add your deployed domain equivalents (`https://yourdomain.com/auth/callback`, `https://yourdomain.com/auth/reset-password`).
4. Under **Authentication → Providers → Email**, keep Email/Password enabled and confirm email verification behavior matches your environment.

## 3. Database Setup & Migrations
1. Run the 8 SQL migrations in `supabase/migrations/` in exact numeric order (`0001` through `0008`), either via the Supabase CLI (`supabase db push` / `supabase migration up`) or by executing each file in the Supabase SQL Editor.
2. See `DATABASE_MIGRATIONS.md` for the full file sequence and verification steps.

## 4. Storage Setup
1. Migration `202612130008_storage_buckets_and_policies.sql` automatically provisions the three buckets (`property-photos-public`, `property-photos-private`, `avatars`) with MIME (`image/jpeg`, `image/png`, `image/webp`) and file size caps (`5 MiB` / `2 MiB`).
2. Verify in **Storage → Policies** that `storage.objects` policies match owner-scoped paths (`{user_id}/...`).

## 5. Environment Configuration
1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
2. Fill in:
   ```env
   NEXT_PUBLIC_APP_MODE=connected
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```
3. Restart the Next.js server (`npm run dev` or `npm run build && npm run start`). Check `GET /api/health` to confirm `mode: "connected"` and `supabaseConfigured: true`.

## 6. Optional Demo Seed (Development Only)
1. To load non-production country/region/city geography catalogs, execute `supabase/seed/demo_seed.sql` in a non-production database.
2. Optionally seed fictional demo host/traveler accounts and sample listings in development using:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-demo.mjs
   ```
   Do **not** run demo seeds in production.

## 7. Creating an Admin User
1. Register a real user through `/auth/signin` (Sign Up). By security design, new sign-ups receive only the `traveler` role.
2. In the Supabase SQL Editor (running as database owner), grant the `admin` role explicitly to that user's UUID:
   ```sql
   insert into public.user_roles (user_id, role, granted_by)
   values ('YOUR_AUTH_USER_UUID', 'admin', 'YOUR_AUTH_USER_UUID')
   on conflict (user_id, role) do nothing;
   ```

## 8. Local Verification Checklist
- Run TypeScript & unit tests: `npx tsc --noEmit` and `npx --yes tsx --test lib/marketplace.test.ts lib/phase2a.test.ts`.
- In a staging/local Postgres database, execute `supabase/tests/rls_and_concurrency_verification.sql` to verify RLS isolation, role escalation rejection, lifecycle triggers, and GiST double-booking exclusion.
- Confirm `GET /api/health` returns `{ status: "ok", mode: "connected", paymentsActive: false }`.
- Sign up, verify email callback redirect to `/auth/callback`, test password recovery via `/auth/reset-password`, and create a reservation via `/api/reservations`.

## 9. Production Readiness Checklist
- Ensure `NEXT_PUBLIC_APP_MODE=connected` and `NEXT_PUBLIC_SITE_URL` matches your HTTPS origin.
- Confirm `SUPABASE_SERVICE_ROLE_KEY` is never prefixed with `NEXT_PUBLIC_` and never bundled into the web app.
- Verify no fictional `is_demo = true` listings exist in production unless intentionally testing staging.
- Confirm email rate limits and SMTP settings in Supabase Auth before public launch.

## 10. Troubleshooting
- **503 `SUPABASE_NOT_CONFIGURED`**: Check that `NEXT_PUBLIC_SUPABASE_URL` is a valid `https://...` URL and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is non-empty.
- **Auth redirect loops on `/account` or `/admin`**: Confirm `Site URL` and `Redirect URLs` in Supabase Auth include `/auth/callback` and cookies are allowed on `NEXT_PUBLIC_SITE_URL`.
- **`exclusion constraint "reservations_no_confirmed_overlap"` error (409)**: Expected protection when overlapping dates already have an `accepted` or `confirmed` reservation.

## 11. Security Warnings
- Never paste `SUPABASE_SERVICE_ROLE_KEY` into client components, `.env.example`, Git commits, or browser-accessible variables.
- Never disable RLS on any table in `public` or grant `UPDATE` directly on `public.reservations` to `authenticated`.
- Never trust `user_metadata` for authorization roles.

## 12. Next Steps
- Phase 2B will connect the multi-step host onboarding UI, host calendar editor, real-time messaging inbox, and full connected admin console directly to the tables and RPCs provisioned in Phase 2A.
