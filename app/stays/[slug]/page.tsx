import type { Metadata } from 'next';
import { getAppMode } from '@/lib/env';
import { SEED_PROPERTIES } from '@/data/properties';
import { PropertyDetailClient } from '@/components/PropertyDetailClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const prop = getAppMode()==='connected'?undefined:SEED_PROPERTIES.find((p) => p.slug === slug && p.status === 'published');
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
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <PropertyDetailClient slug={slug} />;
}
