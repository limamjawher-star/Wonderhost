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
  privacy: {title:'Privacy notice — connected test',summary:'Internal test only; not a final privacy policy.',sections:[
    'Connected testing uses Supabase Auth and a hosted database and private file storage. Test profile, reservation, preference, message and support data may persist across devices. The documented beta hosting region is Frankfurt, Germany.',
    'Use synthetic data only. Do not submit real identity documents, payment cards, confidential information or real booking details. External map and image services may receive ordinary network request information.',
    'Operator identity, lawful basis, cross-border authorization, retention, deletion and rights procedures must be finalized before real customer data is accepted. Contact the private in-app support form for test issues.'
  ]},
  terms: {title:'Terms — connected test',summary:'Internal simulation; not a commercial accommodation service.',sections:[
    'Booking requests, acceptance, calendars and messages may persist in the connected test database. Test bookings do not authorize actual stays, payments or deposits.',
    'Use only authorized synthetic listings and photographs. Do not represent test listings or reviews as verified real offers.',
    'Payments, subscriptions and payouts remain inactive. Final rental terms, cancellation, dispute handling and host obligations require review before a real-stay pilot.'
  ]},
  cookies:{title:'Storage notice — connected test',summary:'Browser and hosted storage are used in connected mode.',sections:[
    'Session cookies support authentication. Local storage and IndexedDB may retain device preferences and drafts. Connected account records are stored remotely; clearing browser data does not delete those records.',
    'Do not share test credentials. Use the private support form for test account and data issues.'
  ]}
};
function legalDoc(slug:string) {const copy=getAppMode()==='connected'?CONNECTED_COPY:LEGAL_COPY;return copy[slug]??copy.privacy;}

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
