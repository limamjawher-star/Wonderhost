import type { Metadata } from 'next';
import Link from 'next/link';

const LEGAL_COPY: Record<string, { title: string; summary: string; sections: string[] }> = {
  privacy: {
    title: 'Privacy Policy',
    summary: 'Draft template for the WonderHost preview.',
    sections: [
      'This preview stores preferences, favorites, saved searches, account records and sample reservation requests in your browser using local storage and IndexedDB.',
      'Payments and external account services are inactive. External image, map and font providers may receive normal network request information when their resources are loaded.',
      'Do not enter sensitive identity documents or real payment card numbers into any preview form.',
    ],
  },
  terms: {
    title: 'Terms of Service',
    summary: 'Draft template for the WonderHost preview.',
    sections: [
      'The supplied sample listings, host profiles, reviews and prices are fictional. Locally created records are stored on this device only and do not represent live marketplace offers.',
      'Submitting a "Request to book" creates a local request only and does not form a binding hospitality contract or process any payment.',
      'Provisional host subscription pricing is displayed for evaluation only; billing is inactive.',
    ],
  },
  cookies: {
    title: 'Cookie & Local Storage Policy',
    summary: 'Draft template for the WonderHost preview.',
    sections: [
      'WonderHost uses browser local storage and IndexedDB to preserve your preferences and local workspace records across reloads.',
      'You can clear saved local records at any time using your browser site-data settings.',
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
