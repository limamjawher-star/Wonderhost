import type { Metadata } from 'next';
import { getAppMode } from '@/lib/env';
import { SEED_PROPERTIES } from '@/data/properties';
import { isTunisiaStay } from '@/config/tunisia-market';
import { PropertyDetailClient } from '@/components/PropertyDetailClient';
import {parseTripSelection} from '@/lib/trip-selection';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const prop = getAppMode()==='connected'?undefined:SEED_PROPERTIES.find((p) => p.slug === slug && p.status === 'published' && isTunisiaStay(p));
  if (!prop) {
    return {
      title: 'Stay details',
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `${prop.title} in ${prop.city}`,
    description: prop.description.slice(0, 155),
    robots: { index: false, follow: false },
    openGraph: {
      title: `${prop.title} — ${prop.city}, ${prop.country}`,
      description: prop.description.slice(0, 155),
    },
  };
}

export default async function StayDetailPage({
  params,searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams:Promise<Record<string,string|string[]|undefined>>;
}) {
  const { slug } = await params;
  const trip=parseTripSelection(await searchParams);
  return <PropertyDetailClient key={slug+JSON.stringify(trip)} slug={slug} initialTrip={trip} />;
}
