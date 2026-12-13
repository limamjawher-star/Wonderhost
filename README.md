# WonderHost

**Wonderful stays. Everywhere.**

WonderHost is an editorial international vacation rental marketplace and host management SaaS built with Next.js 15 App Router, strict TypeScript, Tailwind CSS, Zod, Leaflet + OpenStreetMap, and a Phase 2A Supabase PostgreSQL / Auth / RLS / Storage backend architecture.

> **Budget & Operating Modes ($0 additional expenditure):**
> - **Demonstration Mode (`NEXT_PUBLIC_APP_MODE=demo` or unset credentials):** Runs locally with 48 fictional stays, demo exchange rates, and `localStorage` state. No real bookings, payments, or external services.
> - **Connected Mode (`NEXT_PUBLIC_APP_MODE=connected` with Supabase credentials):** Connects to Supabase PostgreSQL, Supabase Auth SSR, Row Level Security, Storage buckets, and transactional booking RPCs. Never silently falls back to demonstration data.

## Key Capabilities
- **Marketplace:** Editorial discovery homepage, search bar with destination autocomplete and guest steppers, URL-synced `/search` with collapsible sticky search pill, pinned category/sort/filter toolbar, Leaflet + OpenStreetMap map view, and 4-column responsive property grid.
- **Property Detail & Booking:** 5-photo gallery with keyboard/swipe lightbox, interactive availability calendar in the property's local timezone, live itemized quote breakdown, and transactional booking submission (`POST /api/reservations` + `create_reservation_request` RPC in connected mode).
- **Localization & Currency:** English (default), French, and Arabic (with automatic RTL layout switching) plus 8 currencies formatted with `Intl.NumberFormat` using static demo exchange rates.
- **Backend & Security Foundation (Phase 2A):** 8 version-controlled PostgreSQL migrations (`supabase/migrations/`), RLS across 39 tables, server-side role verification (`public.user_roles`), GiST `[)` double-booking prevention, PKCE auth callback, password recovery, and owner-scoped Storage policies.
- **Payments & Billing:** Inactive ($0 budget). Provisional Free ($0/mo) and Pro ($9.99/mo or $99/yr) tiers are stored in `config/platform.ts` and `subscription_plans` (`billing_active = false`).

## Documentation Index
- `FEATURE_STATUS.md` — Honest classification of every feature (`Working (demo)`, `Working (connected)`, `Demo only`, `Requires external setup`, `Partial`, `Planned`, `Not implemented`).
- `ARCHITECTURE.md` — System boundaries, operating modes, repository pattern, and Next.js SSR integration.
- `DATA_MODEL.md` — Normalized 39-table PostgreSQL domain schema, constraints, triggers, and RPCs.
- `SUPABASE_SETUP.md` — Step-by-step free-tier Supabase project provisioning guide.
- `DATABASE_MIGRATIONS.md` — Migration execution order, idempotency, and verification scripts.
- `SECURITY.md` — Threat boundaries, RLS matrix, role elevation protections, and Storage rules.
- `ROADMAP.md` & `CHANGELOG.md` — Phase 1, Phase 2A, and upcoming Phase 2B plans.
