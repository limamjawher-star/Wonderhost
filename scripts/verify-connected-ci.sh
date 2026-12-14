#!/usr/bin/env bash
set -euo pipefail
# Disposable local Supabase only. Never link or push to a hosted project.
CLI=(npx --yes supabase@2.79.0)
if [ ! -f supabase/config.toml ]; then "${CLI[@]}" init; fi
"${CLI[@]}" start > /tmp/wh-supabase-start.log 2>&1 || { tail -60 /tmp/wh-supabase-start.log; exit 1; }
trap '"${CLI[@]}" stop --no-backup >/dev/null 2>&1 || true' EXIT
"${CLI[@]}" status -o env > /tmp/wh-local-env
set -a
source /tmp/wh-local-env
set +a
[[ "$DB_URL" == postgres*127.0.0.1* || "$DB_URL" == postgres*localhost* ]] || exit 1
psql "$DB_URL" -v ON_ERROR_STOP=1 <<'SQL'
revoke all on all tables in schema public from public,anon,authenticated;
revoke execute on all functions in schema public from public,anon,authenticated;
update storage.buckets set public=false where id in ('property-photos-public','property-photos-private','avatars');
SQL
for migration in wonderhost_security_hardening_staging_slice wonderhost_connected_account_and_communication wonderhost_private_helpers_and_policy_optimization wonderhost_connected_listing_and_private_media wonderhost_connected_booking_and_host_edits wonderhost_publication_media_review_privacy wonderhost_release_verified_staging_rpc_grants wonderhost_notifications_review_reports_support wonderhost_advanced_admin_controls wonderhost_atomic_host_calendar_ranges; do
 psql "$DB_URL" -v ON_ERROR_STOP=1 -f "supabase/hosted/$migration.sql" >/dev/null
done
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/connected_operations_verification.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/connected_support_verification.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/connected_host_admin_verification.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/hosted/wonderhost_tnd_millimes_and_market_guard.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/hosted/wonderhost_calendar_subscription_links.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/hosted/wonderhost_calendar_import_snapshot.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/hosted/wonderhost_scheduled_calendar_jobs.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/hosted/wonderhost_request_only_pilot.sql
psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/connected_request_only_pilot_verification.sql
export NEXT_PUBLIC_APP_MODE=connected
export NEXT_PUBLIC_SUPABASE_URL="$API_URL"
export NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="${ANON_KEY:-${PUBLISHABLE_KEY:-}}"
export NEXT_PUBLIC_SITE_URL=http://127.0.0.1:3000
export WH_LOCAL_SERVICE_KEY="${SERVICE_ROLE_KEY:-${SECRET_KEY:-}}"
test -n "$NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"
test -n "$WH_LOCAL_SERVICE_KEY"
rm -rf .next
env -u WH_LOCAL_SERVICE_KEY -u SERVICE_ROLE_KEY -u SECRET_KEY -u DB_URL bun run build
cp -r public .next/standalone/public
mkdir -p .next/standalone/.next
cp -r .next/static .next/standalone/.next/static
env -u WH_LOCAL_SERVICE_KEY -u SERVICE_ROLE_KEY -u SECRET_KEY -u DB_URL HOSTNAME=127.0.0.1 PORT=3000 node .next/standalone/server.js >/tmp/wh-connected-server.log 2>&1 &
server_pid=$!
trap 'kill "$server_pid" 2>/dev/null || true; "${CLI[@]}" stop --no-backup >/dev/null 2>&1 || true' EXIT
for attempt in $(seq 1 45); do curl -fsS http://127.0.0.1:3000/api/health > /tmp/wh-connected-health && break; sleep 1; done
grep -q '"mode":"connected"' /tmp/wh-connected-health
node scripts/verify-connected-browser.mjs
