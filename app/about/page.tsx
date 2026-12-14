import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'About WonderHost',
  robots: { index: false, follow: false },
};

export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 min-h-[65vh] space-y-6">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          About WonderHost
        </div>
        <h1 className="font-serif-display text-4xl sm:text-5xl font-bold text-wh-navy">
          Wonderful stays across Tunisia.
        </h1>
      </div>
      <p className="text-sm sm:text-base text-wh-navy leading-relaxed">
        WonderHost is an Tunisia-focused vacation rental marketplace and host workspace. It connects local travelers and Tunisians living abroad with villas, chalets, guesthouses and apartments in Tunisia.
      </p>
      <p className="text-sm text-wh-muted leading-relaxed">
        This is an internal test. Demo data is fictional; connected test records can be stored remotely. Payments and real stays are not enabled.
      </p>
      <div className="flex gap-4 pt-2">
        <Link href="/search" className="px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold">
          Explore stays
        </Link>
        <Link href="/status" className="px-5 py-2.5 rounded-full border border-wh-border text-wh-navy text-xs font-semibold">
          Feature status
        </Link>
      </div>
    </div>
  );
}
