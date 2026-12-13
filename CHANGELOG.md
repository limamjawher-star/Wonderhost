# Changelog

## Phase 2A — Supabase Database Architecture, Secure Authentication & Multi-User Foundation
- Installed and pinned `@supabase/ssr` (`0.12.7`) and `@supabase/supabase-js` (`2.120.0`).
- Added environment validation (`lib/env.ts`) and explicit operating mode separation (`demo` vs `connected`) with zero silent fallback to fictional data in connected mode.
- Added 8 version-controlled PostgreSQL migrations (`supabase/migrations/202612130001` through `0008`) defining 39 normalized tables, RLS policies, least-privilege grants, GiST `[)` double-booking exclusion constraints, lifecycle triggers, transactional RPCs, and Storage buckets/policies.
- Added Supabase SSR browser/server/middleware clients (`lib/supabase/*`, `middleware.ts`), server-side RBAC guards (`lib/auth/guards.ts`), PKCE callback (`/auth/callback`), and password recovery (`/auth/reset-password`).
- Added typed mode-aware repositories (`lib/repositories/*`) and server API endpoints (`/api/health`, `/api/reservations`, `/api/admin/listings/[id]`).
- Updated sign-in, header navigation, traveler account, property detail booking flow, and `/status` to support connected Supabase sessions while preserving all Phase 1 demo functionality.
- Converted static hero image and registered marketplace photos to Next.js `<Image>` optimization where practical without breaking fallback or local `blob:` preview support.
- Added optional dev-only demo seed script (`scripts/seed-demo.mjs`, `supabase/seed/demo_seed.sql`), SQL RLS/concurrency verification suite (`supabase/tests/rls_and_concurrency_verification.sql`), unit test suite (`lib/phase2a.test.ts`), and Phase 2A architecture/security/setup documentation.

## Phase 1 — Marketplace & SaaS Prototype
- Launched WonderHost vacation rental marketplace with 48 fictional stays across 16 destinations, URL-synced search/filters/sorting, Leaflet map, EN/FR/AR RTL support, 8 currencies, 11-step host onboarding, host workspace, and local admin demo console.
