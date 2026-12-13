import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Safety & Trust',
  robots: { index: false, follow: false },
};

export default function SafetyPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 min-h-[65vh] space-y-6">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Trust & Transparency
        </div>
        <h1 className="font-serif-display text-4xl font-bold text-wh-navy">
          Safety and trust
        </h1>
      </div>
      <p className="text-sm text-wh-navy leading-relaxed">
        In this local browser build, account profiles, host submissions, and moderation run locally in browser storage without server-side authentication, identity verification, or payment escrow.
      </p>
      <p className="text-sm text-wh-muted leading-relaxed">
        Never upload personal identity documents or enter payment card details into local preview forms.
      </p>
      <div>
        <Link href="/status" className="text-sm font-semibold text-wh-navy underline">
          Inspect full feature status matrix →
        </Link>
      </div>
    </div>
  );
}
