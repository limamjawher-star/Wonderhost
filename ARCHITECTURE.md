# WonderHost Architecture (Phase 2A)

## 1. Operating Modes & Separation Boundary
WonderHost strictly separates two operating modes via `lib/env.ts`:
- **Demonstration Mode (`demo`)**: Active when Supabase environment variables are absent or `NEXT_PUBLIC_APP_MODE=demo`. Uses fictional seed catalogs (`/data/*`) and client `localStorage` (`/lib/storage.ts`).
- **Connected Mode (`connected`)**: Active when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are configured (or fails safely with an explicit configuration error if `NEXT_PUBLIC_APP_MODE=connected` without valid credentials). Uses Supabase Auth, PostgreSQL, Row Level Security, Storage, and transactional RPCs. Connected code **never silently falls back to demonstration data** on auth or database errors.

## 2. Layered Code Structure
- `app/`: Next.js 15 App Router pages, layouts, auth routes (`/auth/signin`, `/auth/callback`, `/auth/reset-password`), and server API endpoints (`/api/health`, `/api/reservations`, `/api/admin/listings/[id]`).
- `middleware.ts` & `lib/supabase/middleware.ts`: Refreshes Supabase SSR auth cookies using `supabase.auth.getUser()` and protects `/account`, `/host/dashboard`, `/host/onboarding`, and `/admin` in connected mode.
- `lib/supabase/`: Browser (`client.ts`) and async Next.js 15 cookie-backed SSR (`server.ts`) clients generated against `types/database.ts`.
- `lib/auth/guards.ts`: Server-side `getServerAuthContext()` and `requireRole()` querying `public.user_roles` (never trusting client claims or `user_metadata`).
- `lib/repositories/`: Mode-aware `MarketplaceRepository` interface with `DemoMarketplaceRepository` and `SupabaseMarketplaceRepository`.
- `lib/lifecycle.ts`, `lib/pricing.ts`, `lib/dates.ts`, `lib/reservations.ts`, `lib/storage/media.ts`: Pure domain logic decoupled from UI components and unit-tested with `node:test`.
- `supabase/migrations/`: Version-controlled SQL schema, triggers, RLS policies, atomic RPCs, and Storage buckets.

## 3. State Ownership Matrix

| State / Record | Demo Mode Storage | Connected Mode Storage |
| --- | --- | --- |
| Published listings & pricing | `data/properties.ts` + `localStorage` overrides | PostgreSQL `properties`, `property_pricing`, `property_images` |
| Reservations & price snapshots | `localStorage` (`wh_demo_reservations_v1`) | PostgreSQL `reservations`, `reservation_price_breakdowns`, `reservation_guests` |
| User sessions & roles | `localStorage` (`wh_demo_user_v1`) | Supabase Auth HTTP-only cookies + `public.profiles` & `public.user_roles` |
| Favorites | `localStorage` (`wh_favorites_v1`) | PostgreSQL `favorites` |
| Locale & currency (anonymous) | `localStorage` | `localStorage` (synced to `user_preferences` on sign-in) |
| Saved searches (anonymous) | `localStorage` (`wh_saved_searches_v1`) | `localStorage` / `public.saved_searches` |
| Media files | Static local/Unsplash URLs & `blob:` previews | Supabase Storage (`property-photos-private`, `property-photos-public`, `avatars`) |
