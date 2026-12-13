import type { Metadata } from 'next';
import Link from 'next/link';

const LEGAL_COPY: Record<string, { title: string; summary: string; sections: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    summary: 'Draft template for WonderHost demo marketplace.',
    sections: [
      'This local demonstration stores preferences (language, currency), favorites, saved searches, and demo reservation requests exclusively in your browser localStorage.',
      'No personal data is transmitted to external analytics, payment processors, or third-party servers.',
      'Do not enter sensitive identity documents or real payment card numbers into any demo form.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    summary: 'Draft template for WonderHost demo marketplace.',
    sections: [
      'All listings, hosts, guest reviews, prices, and booking requests displayed on WonderHost are fictional demo records.',
      'Submitting a "Request to book" creates a local demo request only and does not form a binding hospitality contract or process any payment.',
      'Provisional host subscription pricing is displayed for evaluation only; billing is inactive.',
    ],
  },
  cookies: {
    title: 'Cookie & Local Storage Policy',
    summary: 'Draft template for WonderHost demo marketplace.',
    sections: [
      'WonderHost uses browser localStorage keys (wh_locale_v1, wh_currency_v1, wh_favorites_v1, wh_demo_reservations_v1) to persist your demo experience across reloads.',
      'You can clear all saved demo state at any time using your browser site-data settings.',
    ],
  },
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = LEGAL_COPY[slug] ?? LEGAL_COPY.privacy;
  return {
    title: `${doc.title} (Draft template)`,
    robots: { index: false, follow: false },
  };
}

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = LEGAL_COPY[slug] ?? LEGAL_COPY.privacy;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 min-h-[65vh] space-y-6">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Legal · Draft template
        </div>
        <h1 className="font-serif-display text-4xl font-bold text-wh-navy">{doc.title}</h1>
        <p className="text-sm text-wh-muted">{doc.summary}</p>
      </div>

      <div className="space-y-4 text-sm text-wh-navy leading-relaxed">
        {doc.sections.map((sec, idx) => (
          <p key={idx}>{sec}</p>
        ))}
      </div>

      <div className="pt-4">
        <Link href="/" className="text-sm font-semibold text-wh-navy underline">
          Return home →
        </Link>
      </div>
    </div>
  );
}
