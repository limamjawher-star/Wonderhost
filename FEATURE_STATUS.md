# WonderHost Feature Status

| Feature | Classification | Notes |
| --- | --- | --- |
| Public marketplace, search, filters, sorting, URL sync | **Working (demo)** | URL-synced discovery across 48 fictional stays; connected discovery repository implemented via `SupabaseMarketplaceRepository`. |
| Property detail, gallery lightbox, availability calendar, quote math | **Working (demo)** | Single central pricing/date logic in `lib/pricing.ts` and `lib/dates.ts` using property local timezones. |
| Interactive property map | **Working (demo)** | Leaflet + OpenStreetMap tiles with attribution. |
| Multi-language (EN / FR / AR with RTL) & multi-currency | **Working (demo)** | Static demo exchange rates via `Intl.NumberFormat` (never presented as live FX). Syncs `user_preferences` in connected mode. |
| Favorites, saved searches, local messages | **Working (demo)** | Persisted in `localStorage` in demo mode; `favorites` syncs to PostgreSQL in connected mode when signed in. |
| Demo vs Connected operating mode separation (`lib/env.ts`, `lib/repositories/`) | **Working (demo)** | Explicit separation with zero silent fallback to fictional data when connected mode is active. |
| PostgreSQL schema, migrations & GiST `[)` double-booking constraint | **Requires external setup** | 8 SQL migrations authored in `supabase/migrations/` (39 tables, triggers, `create_reservation_request`, `transition_reservation_status`). Requires a hosted/local Supabase Postgres instance to execute. |
| Supabase Auth SSR, PKCE `/auth/callback`, `/auth/reset-password`, middleware & RBAC guards | **Requires external setup** | Implemented with `@supabase/ssr` and `lib/auth/guards.ts` reading `public.user_roles`. Active once `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` are configured. |
| Storage buckets & path-scoped ownership policies | **Requires external setup** | `property-photos-public`, `property-photos-private`, and `avatars` defined in migration `0008` with MIME/size validation in `lib/storage/media.ts`. |
| Transactional reservation API (`POST /api/reservations`) | **Requires external setup** | Authenticated server route calling atomic PostgreSQL `create_reservation_request` RPC. |
| Admin moderation API (`PATCH /api/admin/listings/[id]`) | **Requires external setup** | Server-side `admin` role verification via `requireRole('admin')` + `admin_moderate_listing` RPC. |
| Host 11-step onboarding & Host SaaS dashboard | **Partial** | Full demo UI working locally; connected multi-step host CRUD and availability sync UI scheduled for Phase 2B. |
| Admin console UI in connected mode | **Partial** | Access-gated on `admin` role in connected mode; full server-backed moderation queue UI scheduled for Phase 2B. |
| Messaging inbox, notifications & realtime updates | **Planned** | PostgreSQL tables (`conversations`, `messages`, `notifications`) created in migration `0006`; realtime UI integration scheduled for Phase 2B. |
| Payments, payouts & host Pro subscription billing | **Not implemented** | Billing is strictly inactive ($0 budget). Provisional prices stored in `config/platform.ts` and `subscription_plans` (`billing_active = false`). |
| Email notifications & iCal calendar sync | **Planned** | Requires external email provider and scheduled sync workers in a later phase. |

## Phase 3 recovery — 2026-12-13

The saved repository includes local registration, seasonal rates, local review eligibility, notifications, photo ordering and IndexedDB helpers. These are implemented locally, not certified as multi-user services. Recovery changes enforce a 365-night maximum, valid guest counts, currency-aware price search, minimum stays and occupied-night blocking safeguards; consolidate generated duplicate routes; restore the correct host storefront and update customer-facing preview terminology. Regression tests added. Hosted database, payments, email and real cross-device isolation remain unverified/inactive. See GitHub Actions for actual check results; browser workflows still require verification.

### Local persistence hardening

IndexedDB operations now close their connections and report write success only after transaction completion. Photo processing rejects unreadable images and storage failures instead of silently reporting success. The verification workflow includes a production-server HTTP smoke test. This check does not replace interactive browser testing or cross-device security certification.

### Local marketplace workflow consolidation

Account-scoped saved items and recent views; local actor checks for hosting, moderation, reservations and conversations; pending requests no longer consume inventory; seasonal validation, expiring offers, currency-aware host reports and all-step onboarding validation implemented. Local browser storage is not a security boundary. No hosted service enabled. Interactive workflows and cross-tab concurrency require further certification.

### Interactive browser verification

The production verification pipeline now includes a Chromium local workflow covering account switching, saved items, reservation creation/host acceptance/traveler cancellation, admin approval and mobile search overflow. Results are recorded in GitHub Actions. This is not a live multi-user security test or exhaustive certification of every UI control.

### Performance, PWA and SEO foundation

Adds install metadata, branded PNG icons and an offline fallback that caches no account or reservation responses. Search indexing remains intentionally disabled and the sitemap contains no fictional offers. Filters load on demand, image preloads are reduced and responsive image sizes improved; expired offers are excluded from discovery. PWA browser and SEO checks are included in CI; actual device installation and real-world performance remain to be measured. No hosting, database, billing or new runtime dependency activated.

### Certification and repository cleanup

The unused Gemini SDK and Firebase CLI dependencies were removed; the lock graph was pruned with its remaining pinned resolutions preserved. Six byte-identical image copies under src/assets/images were removed, leaving all public photographs unchanged. CI checks references, frozen installation and the real standalone production server. Offline testing now interrupts actual transport and checks the service-worker response. Certification is limited to the executed suites; no claim of production multi-user security or real-device install.

Discovery hardening: sanitized query enums and counts, accent-insensitive destination matching, direct interval availability checks, invalid date rejection, and text-only Leaflet popup content. The discovery browser suite checks filters, map, localization, currency persistence and mobile overflow, and records a local navigation/resource timing snapshot (not field Core Web Vitals).

Final local certification increment: shared draft validation, timezone and photo checks, unique listing IDs, unknown map locations excluded, validated message success handling and sequential same-origin tab refresh. Backend handover documents commercial blockers. No hosted service activated; simultaneous cross-tab writes remain unsupported.

### Hosted connected account foundation

Hosted migrations harden RLS, conversations, reviews, inventory and indexes. Connected session hydration now fails closed, clears old-account records, defers auth callbacks and scopes saved searches/favorites to authenticated database users. No production deployment or booking activation. Browser sign-in, storage uploads, complete host CRUD, connected messaging/reviews UI and real concurrency certification remain pending.

Connected host profile activation and owner-scoped profile edits use the verified hosted RPC and restricted column grants. Host listing creation and booking remain gated; no production activation or hosted browser validation claimed.

Connected operational integration branch: catalog/owner inventory queries, private signed photo URLs, uploads with orphan cleanup, atomic listing submission, host edits, moderation, date blocks, booking transitions, inbox and reviews use Supabase. Real authenticated browser and actual storage object testing remain release gates. Existing local UI retained; no paid service activation.

A separate disposable connected CI stack and four-browser verification script are added; results must be checked before declaring connected UI certification. Platform-neutral Docker standalone deployment configuration added; no live deployment or commercial launch.

## Connected operational upgrade — 2026-12-13
Netlify production readiness independently passed: public HTTP 200, unauthenticated account/host/admin HTTP 307 to sign-in, connected health true, payments inactive. PRs 8–10 passed connected verification, including real Auth/Storage on disposable stack and concurrent booking acceptance. This does not certify hosted email delivery. Added persisted in-app notifications, private authenticated support inbox, review reports/admin resolution and audit read access; hosted rollback tests passed. UI branch requires CI verification. User suspension/role management, full platform settings, subscription billing, email and calendar sync remain incomplete. No change to existing design or paid services.

### Unified operations, administration and host upgrade
Adds database notification/support/review moderation, administrator-only account and host marketplace suspension, verified status and allowlisted marketplace rules, atomic owner calendar date ranges, native-currency month reports and CSV export without guest contact information. Listing review remains mandatory and payments remain inactive. Suspended accounts retain access to support and read access to existing database records; suspension is not an Auth ban. Restoring hosting does not automatically republish listings. Browser and regression CI must pass before merging. Host reports use current non-archived portfolio and loaded reservations, not reconstructed historic inventory or collected revenue. No new dependencies or paid services.

### Traveler comparison
Search and favorites now support selecting up to three published stays, comparing original-currency prices, date-specific estimates, capacity, reviews, cancellation and amenities. Selection is page-local and only uses current visible published inventory. Comparison is not a booking guarantee. EN/FR/AR controls included. Loading and connected catalog error states distinguish initial loading from genuinely empty results. No homepage redesign or new dependencies.

Search and comparison links now retain validated date and guest selection into the booking form, including return after sign-in. Invalid date ranges are discarded. Property detail distinguishes loading from not-found. No new dependencies.

## Editorial refresh and pilot verification

The homepage uses the existing villa photograph and four locally served CC0
destination images. Source links and credit information remain in
`config/tunisia-editorial.ts`. Sample stays are identified in their metadata.
The request-only pilot keeps payments and payouts disabled.

Run `bun test lib/security.test.ts` for request validation regressions.
Against a production demo build at 127.0.0.1:3000, use
`node scripts/verify-responsive.mjs` with the same PLAYWRIGHT_MODULE setting
as the other browser suites. This checks route rendering, JS errors and
horizontal overflow in English and Arabic. Connected CI uses disposable
local Supabase fixtures. A deployed release must independently report
the matching revision through /api/health.

Demo galleries and host avatars use optimized local versions of the existing
Unsplash images. Each name in public/images/demo maps to its original URL
at https://images.unsplash.com/ followed by the filename without .jpg.
These assets are illustrative and are never attached to real host listings.
