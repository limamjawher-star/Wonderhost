# Connected mode readiness audit

Source-only fixes before hosted activation: preserve authoritative guest IDs in reservation results; reject missing prices and failed related-table reads; require a verified profile and database role; use authenticated account email for the reservation API. Added a mock repository regression test. No Supabase project or credentials were changed.

## Remaining activation blockers
- Connected host onboarding, listing CRUD, host/admin inventory visibility, messages and reviews need real repository operations.
- Public listing data currently omits amenities, experiences, rules and seasonal rates; map coordinate null handling, pagination and safe public availability data require review.
- Client connected session hydration must be checked for stale sessions, private state clearing and authorization lookup errors. Server-side guards cannot replace RLS.
- Execute migrations and SQL tests in a dedicated staging environment; validate role/grant, storage visibility, transactional booking locks and immutable price snapshots with independent identities.
- Existing seed/catalog data is fictional and must never be imported as genuine production accommodation inventory. Payments and payouts stay disabled.

This is not hosted security certification. Mock tests do not prove database policies or concurrency. Activation requires the selected project's identity, environment configuration and successful staging checks.
