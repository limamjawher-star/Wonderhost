import type { Metadata } from 'next';
import Link from 'next/link';
import { getAppMode } from '@/lib/env';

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

const CONNECTED_COPY: typeof LEGAL_COPY = {
  privacy: {title:'Privacy notice — connected pilot',summary:'Interim test disclosure, not a final commercial privacy policy.',sections:[
    'Connected mode uses Supabase Auth, a hosted database and private file storage. Account profiles, preferences, reservation requests, messages, reviews and support inquiries may persist across devices. The documented database hosting region is Frankfurt, Germany.',
    'Use synthetic test data only. Do not submit identity documents, payment cards, private calendar credentials to support, or real booking details. Authorized test hosts may use the dedicated private calendar integration; external image and map services may receive normal network request information.',
    'Clearing browser storage does not delete hosted records. Contact the private in-app support form for test account or data issues. Operator identity, lawful basis, retention, deletion and cross-border data requirements must be finalized before accepting real customer data.'
  ]},
  terms: {title:'Terms — connected pilot',summary:'Internal testing, not an active commercial accommodation service.',sections:[
    'Connected booking requests, host acceptance, calendars and messages may persist in the hosted test database. Test reservations do not authorize real stays, deposits or payments. Instant booking is disabled.',
    'Use only authorized synthetic listings and photographs. Do not represent internal review or test listings as independently verified real accommodation.',
    'Payments, subscriptions and payouts are disabled. Final rental terms, cancellation, dispute handling, host obligations and operator details require review before real stays are accepted.'
  ]},
  cookies: {title:'Cookie and storage notice — connected pilot',summary:'Browser and hosted storage are used in connected mode.',sections:[
    'Authentication session cookies support sign-in. Local storage and IndexedDB may retain device preferences and drafts. Connected account records are stored remotely; clearing browser data does not delete those records.',
    'Do not share test credentials. Use the private in-app support form for account or data issues.'
  ]}
};
function legalDoc(slug:string){const copy=getAppMode()==='connected'?CONNECTED_COPY:LEGAL_COPY;return copy[slug]??copy.privacy;}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = legalDoc(slug);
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
  const doc = legalDoc(slug);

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
