# Connected deployment and launch gates

The hosted WonderHost project is https://czeogsdqtofndmaclobt.supabase.co. Supply its enabled publishable key in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, set NEXT_PUBLIC_APP_MODE=connected, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SITE_URL to the chosen HTTPS origin at **build time and runtime**. The Dockerfile builds a standalone Next.js deployment. Configure Auth Site URL and exact callback/recovery URLs for the chosen hosting origin. Never use a service-role key in the browser or commit it. Do not expose the local Supabase test stack publicly.

The connected CI job builds and runs the standalone server against a disposable Supabase stack. It uses actual Auth and Storage APIs, separate browser contexts, a private object and real parallel booking transitions. Fixtures are isolated from the hosted database; the test is not a hosted browser certification. Existing local regression tests remain separate. Hosted SQL checks in supabase/tests/connected_operations_verification.sql were executed with rollback-only fixtures.

No production deployment, paid hosting or payments were activated. Vercel Hobby is restricted to personal/noncommercial use; a compatible commercial hosting plan or another permitted hosting provider must be selected before launch. Do not activate public indexing or a live marketplace merely because the SQL tests pass. Hosted Auth email delivery, recovery callbacks, actual hosted Storage, independent hosted browser testing, deployment observability and backup/recovery require verification.

Hosted migration records are in supabase/hosted; the original eight bootstrap migrations were applied as one historical migration. Replay the original bootstrap plus the initial staging hold and subsequent ordered hosted files in a clean disposable environment only. Do not run db push against the existing hosted project until migration history is explicitly reconciled.

## Netlify deployment
The user reports a Netlify deployment. Its URL and deployed commit remain unverified. Link the Wonderhost Git repository to main, use the Next.js adapter and `bun run build`, and set the documented NEXT_PUBLIC variables before building. Verify `/api/health` returns connected mode, configured Supabase, and inactive payments. Keep indexing disabled during certification.

## Reproducible Netlify builds
The failed Netlify deployment used Bun 1.3.12, which ignored lockfile v2, and failed in Next's remote font loader. Netlify and CI are pinned to verified Bun 1.4.5; frozen installs must pass. Cormorant Garamond and Manrope normal variable WOFF2 subsets are locally bundled from Fontsource commit fa8c73271b90ac671cdbeb4524a934487d6a3efa with their OFL licenses. No Google font fetch at build or runtime. If Netlify retains a conflicting dashboard build version, set BUN_VERSION=1.4.5 and BUN_FLAGS=--frozen-lockfile there and retry with cleared cache. No Supabase settings changed.
