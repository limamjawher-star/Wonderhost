import type { Metadata } from 'next';
import Link from 'next/link';
import { getEnvValidation } from '@/lib/env';

export const metadata: Metadata = {
  title: 'Feature Status',
  robots: { index: false, follow: false },
};

export default function StatusPage() {
  const env = getEnvValidation();

  const statusRows = [
    {
      feature: 'Operating mode & Supabase configuration',
      status: env.mode === 'connected' && env.supabaseConfigured ? 'Working (connected)' : 'Working (local)',
      notes:
        env.mode === 'connected' && env.supabaseConfigured
          ? 'Connected mode active with Supabase PostgreSQL, Auth SSR, and RLS.'
          : 'Local persistent storage active (IndexedDB + localStorage + sample seed catalog). Hosted Supabase connection not activated.',
    },
    {
      feature: 'Traveler search, category pills, sort & advanced filters',
      status: 'Working (local)',
      notes: 'URL-synchronized filtering and sorting across the full sample catalog and host-submitted listings.',
    },
    {
      feature: 'Property detail, gallery lightbox & quote breakdown',
      status: 'Working (local)',
      notes: 'Calculates nightly subtotal, seasonal rates, discounts, cleaning, taxes, and service fee from central config.',
    },
    {
      feature: 'PostgreSQL schema, RLS, triggers & GiST double-booking prevention',
      status: env.supabaseConfigured ? 'Working (connected)' : 'Requires external setup',
      notes:
        'Version-controlled SQL migrations in supabase/migrations/ covering schema tables, RLS policies, and atomic booking RPCs. Requires a Supabase project to execute.',
    },
    {
      feature: 'Supabase Auth (SSR cookies, PKCE callback, password recovery) & RBAC guards',
      status: env.supabaseConfigured ? 'Working (connected)' : 'Requires external setup',
      notes:
        'Implemented via @supabase/ssr, middleware, /auth/callback, /auth/reset-password, and server guards querying public.user_roles.',
    },
    {
      feature: 'Storage buckets & ownership policies (avatars & property photos)',
      status: env.supabaseConfigured ? 'Working (connected)' : 'Requires external setup',
      notes:
        'Private/public bucket split, MIME/size limits, and path-scoped storage policies prepared in migration 0008.',
    },
    {
      feature: 'Interactive property map',
      status: 'Working (local)',
      notes: 'Leaflet + OpenStreetMap tiles with attribution and approximate coordinates.',
    },
    {
      feature: 'Multi-language (EN / FR / AR with RTL) & multi-currency',
      status: 'Working (local)',
      notes: 'Intl.NumberFormat currency formatting with static reference exchange rates (not live FX).',
    },
    {
      feature: 'Host 11-step onboarding & Host SaaS dashboard',
      status: 'Working (local)',
      notes: 'Full host CRUD, IndexedDB photo upload/reordering, seasonal pricing, calendar blocking, and reservation lifecycle persisted locally; connected sync requires external setup.',
    },
    {
      feature: 'Admin approvals, moderation & audit log',
      status: env.supabaseConfigured ? 'Partial' : 'Local only',
      notes:
        'Full local approval queue, changes-requested workflow, plan/currency config, user moderation, and audit log active; connected admin RPCs require Supabase setup.',
    },
    {
      feature: 'Payments, payouts & host subscription billing',
      status: 'Not implemented',
      notes: 'Billing is inactive ($0 budget). Provisional Free/Pro plan catalog stored in central configuration.',
    },
    {
      feature: 'Transactional emails, messaging realtime & iCal sync',
      status: 'Planned',
      notes: 'Local in-app notifications and messaging threads are active; external email and realtime delivery require hosted infrastructure.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 min-h-[70vh] space-y-6">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Platform Transparency
        </div>
        <h1 className="font-serif-display text-4xl font-bold text-wh-navy">
          WonderHost Feature Status
        </h1>
        <p className="text-sm text-wh-muted">
          Honest classification of local workspace capabilities, database architecture prepared for later activation, and features requiring external infrastructure.
        </p>
      </div>

      <div className="border border-wh-border rounded-2xl overflow-x-auto bg-wh-white">
        <table className="w-full text-start text-sm">
          <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
            <tr>
              <th className="py-3 px-4 text-start">Feature</th>
              <th className="py-3 px-4 text-start">Status</th>
              <th className="py-3 px-4 text-start">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-wh-border">
            {statusRows.map((row) => (
              <tr key={row.feature}>
                <td className="py-3.5 px-4 font-semibold text-wh-navy">{row.feature}</td>
                <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-wh-coral">
                  {row.status}
                </td>
                <td className="py-3.5 px-4 text-xs text-wh-muted leading-relaxed">{row.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <Link href="/search" className="text-sm font-semibold text-wh-navy underline">
          Return to Explore stays →
        </Link>
      </div>
    </div>
  );
}
