# WonderHost Roadmap

## Phase 1 — Completed
- Public editorial marketplace, 48 fictional stays across 16 destinations, URL-synced search & filters.
- Leaflet + OpenStreetMap interactive map, 5-photo gallery lightbox, quote calculator, local demo accounts, host 11-step onboarding & dashboard, admin moderation demo, EN/FR/AR RTL, 8 currencies.

## Phase 2A — Source implementation completed; hosted verification pending
- Normalized 39-table PostgreSQL schema with 8 version-controlled migrations in `supabase/migrations/`.
- Row Level Security across all public tables + least-privilege `REVOKE`/`GRANT` model.
- Transactional reservation creation (`create_reservation_request`) and status transitions (`transition_reservation_status`) with GiST `[)` overlap exclusion and idempotency keys.
- Supabase Auth SSR (`@supabase/ssr`), middleware session refresh, PKCE `/auth/callback`, `/auth/reset-password`, and server-side RBAC guards (`public.user_roles`).
- Storage buckets (`property-photos-public`, `property-photos-private`, `avatars`) with MIME/size validation and owner path confinement.
- Strict Demo vs Connected operating mode separation (`NEXT_PUBLIC_APP_MODE`).

## Phase 2B — Postponed until local application completion
- Connected host onboarding persistence (saving drafts/photos directly to `properties` + `property_images` + `property-photos-private`).
- Connected Host SaaS calendar blocking, dynamic pricing editor, and reservation management UI.
- Connected Admin moderation console UI backed by `/api/admin/listings/[id]` and `audit_logs`.
- Real-time guest-host messaging inbox (`conversations` / `messages`) and in-app notifications.

## Phase 3 — Local application completion (current)
- Recover the interrupted generation, fix build and workflow defects, verify traveler, host and moderation journeys, preserve the visual identity and retain honest preview disclosures.
- Keep hosted backend integration, payments and external services inactive.

## Later phases
- Advanced reservation/pricing and host management; traveler experience, responsive UX, performance and accessibility; complete functional certification.
- Hosted Supabase connection and security testing after local completion.
- Transactional email, iCal sync, live FX and compliant payments/payouts only when authorized.

## Performance, PWA and SEO foundation
- Install metadata and static offline fallback; network-only navigation with no private data caching.
- On-demand filters, reduced image preloading and responsive image sizes; prevent indexing sample catalog.
- Verify with production build, existing browser workflows and targeted PWA checks. Real-device install, advanced offline functionality and performance measurements are separate certification steps.

## Functional certification and cleanup
- Verify the standalone deployment output, existing traveler/host/admin journeys and real transport interruption recovery.
- Remove unused development packages and duplicate assets; preserve the original public photography.
- Measure production bundle and browser performance separately from field Core Web Vitals. Keep indexing and hosted services inactive.

## Final local certification
- Complete representative onboarding, messaging, review and persistence browser tests; keep design unchanged.
- See COMMERCIAL_BACKEND_HANDOVER.md for the explicit gates before hosted integration and public launch.
