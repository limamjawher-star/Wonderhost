# WonderHost — Tunisia-first beta readiness

Baseline: d7d3e1d2a0cfd17bc3f2a15e6d914ca0a11dd921 (reviewed 2026-12-14). This is an engineering release plan, not a commercial or legal certification.

## Scope

- Initial supply in Tunisia; travelers in Tunisia and abroad. Do not restrict eligible travelers by nationality. Keep global architecture and international currency display for future expansion.
- French, Arabic (RTL), English; TND authoritative booking currency for Tunisia. EUR/other currency displays must be clearly indicative unless a real payment quote is available.
- Proposed beta: invite-only, synthetic data and test accounts initially; no online charges, subscriptions or payouts. Before real stays or real personal data, satisfy legal, privacy and operational gates. No new paid services authorized.

## P0: stop-ship items

- [ ] Restore green main verification. Prior run 49166993870 passed lint, types, unit tests, build, route smoke, local booking, PWA, comparison and guest carryover; mobile home navigation timed out waiting for load. Branch adjusts the specific navigation to DOM readiness and still requires successful response, hydration, visible body, mobile overflow assertion. Report unavailable load timing as null. Verify actual run; investigate persistent slow resources separately.
- [ ] Define a market flag separate from demo/connected mode. Enforce Tunisia supply on server and UI in beta, with admin/host validation and database safeguards. Preserve global market data model. No automatic publication of fictional listings.
- [ ] Correct TND accounting: ISO 4217 uses three minor digits; current application and DB currency catalog both use two. Inventory all money columns, RPCs, seed values, conversions, filters, inputs, exports, and historic quote snapshots. Migrate in a backed-up disposable environment first, rescale existing TND amounts exactly once if needed, test 1.001 TND and full quote parity. Never change exponent alone against existing monetary rows.
- [ ] Replace generic estimated 8% tax and provisional 10% service fee with legally reviewed, explicit pricing rules; no charge or invented tax in simulation. Test client/server quote equality, cancellation and refund rules before real bookings.
- [ ] Reconcile hosted migration history with checked-in SQL; do not replay bootstrap or hosted patches blindly. Verify rollback and backups. Keep staging and commercial deployment credentials/data separate.
- [ ] Review INPDP authorization and other applicable privacy requirements before collecting real data (hosted project documented in Frankfurt; Tunisian Law 2004-63 arts. 51–52). Determine rental/registration, tax and marketplace legal obligations with Tunisian counsel/ONTT. GDPR scope for EU-targeted service must be assessed.
- [ ] Replace draft local-only legal copy with accurate connected-beta notices; obtain operator identity, real support contact, privacy/retention/delete process, rental terms, rules and cancellation/dispute process before real users. No identity-document uploads during synthetic beta.
- [ ] Test hosted Auth sign-up/sign-in/recovery, separate traveler/host/admin identities, storage upload and signed image expiry, authorization and suspension, cross-device booking acceptance race, cancellation, blocked date race, notifications and support. Do not interpret config health as DB connectivity.
- [ ] Protect real beta with invitations/access control, no indexing, rate limits, monitoring, support escalation and operational runbook. No payments activated.

## P1: market UX and reliability

- Tunisia destinations: Tunis/La Marsa/Sidi Bou Said, Hammamet/Nabeul, Sousse/Monastir, Mahdia, Djerba/Zarzis, Tabarka/Ain Draham, Tozeur. Verify local city/governorate mapping, search aliases in French/Arabic, Africa/Tunis timezone, local and international phone input (+216 plus overseas numbers).
- Add inventory-backed destination sections and real approved photos; no fake ratings, verification badges, or availability. Prioritize family capacity, parking, AC, Wi-Fi, kitchen, accessible options, late arrival and long-stay requests.
- Replace catalog caps (200 properties, 1000 availability rows) with server pagination and property/date scoped reads. Fail closed when availability cannot be determined; booking RPC is authoritative. Review all other capped relations. Solve expiring private signed media without exposing drafts.
- Reuse shared notification access rules after checking connected suspension behavior. Split oversized context gradually with parity tests. Test FR/AR translation, mobile 360–430 px, desktop, low-bandwidth/slow devices; maintain current visual identity.
- Add in-app reliable booking receipts and email after deliverability/recovery is tested. iCal conflict handling and scheduling before scaling multi-channel hosts.

## Beta progression

1. Internal simulation: synthetic accounts and listings only; exercise full traveler/host/admin workflow, no money or personal identity documents.
2. Closed real-stay pilot only after P0, legal/privacy approvals and support readiness: proposed 10–20 hosts, 30–50 verified listings, 50–100 invited travelers; request-to-book, clear direct settlement only if legally reviewed and agreed. No platform-held funds. Track request-to-accept, response time, cancellation, incidents, completed stays and feedback.
3. Public Tunisia rollout only after reliable operations and payment-provider due diligence if monetization is enabled. Verify provider licensing, merchant eligibility, local and international cards, refund, reconciliation and marketplace settlement; do not assume gateway equals split payouts. International rollout is a separate country-by-country gate.

## References

- Source: config/platform.ts, lib/currency.ts, lib/pricing.ts, lib/repositories/supabase-repository.ts, app/legal/[slug]/page.tsx, netlify.toml, HOSTED_STAGING_SETUP.md, FEATURE_STATUS.md.
- Verification: https://github.com/limamjawher-star/Wonderhost/actions/runs/49166993870 and https://github.com/limamjawher-star/Wonderhost/actions/runs/49166993820
- Tunisian data protection law: https://legislation-securite.tn/latest-laws/loi-organique-n-2004-63-du-27-juillet-2004-portant-sur-la-protection-des-donnees-a-caractere-personnel/
- Ministry of Tourism: https://www.tourisme.gov.tn/fr/e-services/procedures-administratives/
- No live site certification in this review: direct website and health endpoint were inaccessible from the review environment. No database mutation or payment activation performed.
