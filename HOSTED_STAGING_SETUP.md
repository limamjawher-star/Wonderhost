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
