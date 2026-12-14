# WonderHost hosted staging setup

## Provisioned project
- Project: WonderHost
- Project reference: czeogsdqtofndmaclobt
- Region: eu-central-1 (Frankfurt)
- Organization: existing free organization
- Project URL: https://czeogsdqtofndmaclobt.supabase.co
- Source baseline: 348496d1e1a883706e79abcb7e50aacadce31ff2

## Migration history
The eight checked-in Phase 2A migration files (202612130001 through 202612130008) were executed in order as a single hosted migration, version 20261213192009, named wonderhost_initial_schema_staging_hold. The transaction also executed the following staging restrictions:

```sql
revoke all on all tables in schema public from public, anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;
update storage.buckets set public = false
where id in ('property-photos-public', 'property-photos-private', 'avatars');
```

Do not replay the eight bootstrap files on this hosted project. Reconcile migration history explicitly before using a CLI push; future corrective migrations must be tracked. Keep the application in its existing local mode until authorization is certified.

## Verified database inspection
- 39 public tables, all 39 with RLS enabled.
- 64 public-schema RLS policies and 12 storage policies.
- Three storage buckets, all private during staging.
- Reservation exclusion constraint exists.
- Zero direct table grants to anon, authenticated or PUBLIC.
- Zero properties, reservations or auth users. No fictional seed records imported.
- Security advisor: btree_gist extension installed in public (one warning).
- Performance advisor: 22 unindexed foreign keys, 25 auth initialization-plan findings, 9 multiple-permissive-policy findings, 1 duplicate-index finding, 33 unused-index notices (new empty database; do not drop essential indexes based on these notices).
- No real authentication flows, role isolation, or concurrent reservations certified yet.

## Release gates
Before restoring any app grants, fix and test recursive and self-join conversation participant policies, enforce completed-stay review eligibility and protected moderation fields, review user/host privileged column writes, ensure public listing reads do not depend on an inaccessible admin function, protect draft media from public bucket delivery, coordinate blocked inventory and reservation transactions, and verify authenticated ownership under separate identities. Review exact grants and RPCs, rather than restoring broad access blindly. Configure the eventual hosting environment and auth callback URLs only after staging tests pass. Never commit private keys or database passwords. Payments, SMTP, billing, and live publishing remain inactive.

The database schema is deployed, not commercially certified. The application is not yet connected. No existing page design was modified.

## Subsequent applied migrations
- 20261213192336 `wonderhost_security_hardening_staging_slice` (see `supabase/hosted/wonderhost_security_hardening_staging_slice.sql`). Adds 22 FK indexes, fixes conversation/review policies and booking guards; narrow staged grants.
- `wonderhost_connected_account_and_communication` (see `supabase/hosted/wonderhost_connected_account_and_communication.sql`). Adds saved search grants, limited host profile access and atomic conversation initiation.
- Rollback-scoped SQL tests passed for participant isolation, invalid writes, role escalation and sequential booking overlap/adjacency. Simultaneous independent connections, real Auth and storage API tests remain pending. No sample records imported. Booking and listing write RPCs remain held. The initial blanket hold is superseded only by explicit grants in the subsequent SQL files. Do not use CLI push until migration histories are reconciled.

- `wonderhost_private_helpers_and_policy_optimization`: six privileged functions moved to a private schema with invoker wrappers, btree_gist moved to extensions, redundant standalone index removed, nine overlapping SELECT/write policies split. Latest advisors report zero security lints and zero performance warnings; 49 unused-index INFO notices retained pending real workload. Retested host activation, role escalation, favorites, saved searches, anonymous catalog, atomic conversation creation and unauthorized message rejection under rollback-scoped SQL identities. No actual Auth token exchange or deployed UI certified.

## Operational integration
Applied connected listing/private media, booking/host edits, publication/review privacy and verified staging RPC release migrations. All exact SQL in supabase/hosted. Hosted rollback suite passed for listing submission, ownership, moderation, storage metadata RLS, seasonal quote, own/overlapping/blocked bookings, idempotency, messages and completed-stay review privacy. Booking and moderation RPCs enabled for authenticated actors; no direct booking or listing writes. All test rows rolled back. Advisors: zero security/performance warnings; 40 unused-index INFO notices. Actual hosted Auth/Storage and deployment remain release gates.

## Operations, administration and host upgrade
Three additional hosted migrations: wonderhost_notifications_review_reports_support, wonderhost_advanced_admin_controls, wonderhost_atomic_host_calendar_ranges. Exact SQL in supabase/hosted and replayed by disposable CI. Hosted rollback tests in connected_support_verification.sql and connected_host_admin_verification.sql passed. Do not replay on hosted project. Existing admin roles require out-of-band provisioning; no public promotion path. Account suspension blocks marketplace writes via database triggers, not Auth login; support and notification read remain available. No automatic republishing on host restoration. Payments and mandatory moderation unchanged.


## Hosted migration inventory (read-only verification, 2026-12-14)

The connected project reported these actual applied versions:

| Version | Name |
|---|---|
| 20261213192009 | wonderhost_initial_schema_staging_hold |
| 20261213192336 | wonderhost_security_hardening_staging_slice |
| 20261213192509 | wonderhost_connected_account_and_communication |
| 20261213192650 | wonderhost_private_helpers_and_policy_optimization |
| 20261213193441 | wonderhost_connected_listing_and_private_media |
| 20261213193540 | wonderhost_connected_booking_and_host_edits |
| 20261213193944 | wonderhost_publication_media_review_privacy |
| 20261213194106 | wonderhost_release_verified_staging_rpc_grants |
| 20261213203421 | wonderhost_notifications_review_reports_support |
| 20261213204037 | wonderhost_advanced_admin_controls |
| 20261213204208 | wonderhost_atomic_host_calendar_ranges |

Do not run db push: names and timestamps are verified, not statement-level schema parity. Preserve existing applied versions. Reconstruct an exact canonical migration baseline in a disposable database; compare schema, function definitions, grants, RLS and storage policies against hosted read-only introspection before changing migration history. The current bootstrap/patch CI replay remains the safe verification path.
