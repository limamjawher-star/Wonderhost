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
          Wonderful stays. Everywhere.
        </h1>
      </div>
      <p className="text-sm sm:text-base text-wh-navy leading-relaxed">
        WonderHost is an editorial international vacation rental marketplace and host workspace. It showcases calm, photography-first discovery across villas, mountain chalets, riads, beachfront pavilions, and heritage city apartments.
      </p>
      <p className="text-sm text-wh-muted leading-relaxed">
        Properties, hosts, reviews, reference exchange rates, and sample booking requests in this preview are stored locally in your browser without external payments or live reservations.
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
