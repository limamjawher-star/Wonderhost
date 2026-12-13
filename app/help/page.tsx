import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Help & Cancellation Information',
  robots: { index: false, follow: false },
};

export default function HelpPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 min-h-[65vh] space-y-8">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Support Center
        </div>
        <h1 className="font-serif-display text-4xl font-bold text-wh-navy">
          Help & cancellation information
        </h1>
      </div>

      <section className="space-y-2">
        <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
          How booking requests work
        </h2>
        <p className="text-sm text-wh-muted leading-relaxed">
          Selecting dates and submitting a booking request validates capacity, minimum stay, and blocked dates, then stores a local reservation request in your browser. No real payment or external reservation is made.
        </p>
      </section>

      <section id="cancellation" className="space-y-2 pt-4 border-t border-wh-border">
        <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
          Cancellation policies
        </h2>
        <ul className="space-y-2 text-sm text-wh-navy">
          <li>· <strong>Flexible:</strong> Cancel up to 24 hours before check-in.</li>
          <li>· <strong>Moderate:</strong> Cancel up to 5 days before check-in.</li>
          <li>· <strong>Strict:</strong> 50% notice window up to 14 days before check-in.</li>
        </ul>
      </section>

      <div className="pt-2">
        <Link href="/account/trips" className="text-sm font-semibold text-wh-navy underline">
          Manage your requests in Trips →
        </Link>
      </div>
    </div>
  );
}
