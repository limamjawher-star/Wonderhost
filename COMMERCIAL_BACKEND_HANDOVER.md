# WonderHost commercial backend handover

## Scope
Local functionality only. No project credentials, migrations, payments, SMTP or live listing publication have been activated. Do not import fictional sample users, reviews, photos, rates or reservations into production. Local account switching is not authentication and browser storage is not a security boundary.

## Required before commercial launch
- Dedicated authorized Supabase project; review and execute versioned migrations in a test environment first. Generate database types and verify grants, RLS, storage and role isolation with independent identities.
- Replace browser-local state mutations with authoritative repository operations and server validation. Review all workflows, particularly host CRUD, approval, messaging, reviews, favorites, media and account lifecycle. Use idempotency, transactional inventory locks and server price snapshots; validate blocked dates against accepted stays in the same transaction.
- Use actual verified host inventory, property coordinates (never guessed), image rights, payout and cancellation rules. Review handling of sample/preview disclosure, taxes, FX, local accommodation regulation and consumer rights in each launch jurisdiction.
- Do not enable payment processing, payouts or recurring plans until provider eligibility, identity verification, refunds, reconciliation, webhook integrity and compliance are verified.
- Activate public search indexing only for genuine approved listings after legal and commercial review. Verify privacy and deletion/export requests, support and moderation procedures, monitoring and backups.

## Verification limits
Local browser tests validate representative journeys, not all combinations, independent devices or real concurrent booking transactions. Storage events synchronize ordinary sequential same-origin tab updates; concurrent writes may still conflict. Device quota and offline behavior must be tested separately. Existing translations are not certified exhaustive. See GitHub Actions for actual verification outcomes.
