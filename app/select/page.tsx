'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { PropertyCard } from '@/components/PropertyCard';
import { useApp } from '@/i18n/context';

export default function SelectCollectionPage() {
  const { t, publishedProperties } = useApp();

  const selectStays = useMemo(
    () => publishedProperties.filter((p) => p.selected),
    [publishedProperties]
  );

  return (
    <div className="bg-wh-white min-h-[70vh]">
      <section className="bg-wh-cream border-b border-wh-border py-12">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-3 max-w-3xl">
          <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
            {t('selectBadge')}
          </div>
          <h1 className="font-serif-display text-4xl sm:text-5xl font-bold text-wh-navy">
            Architecture, light, and a sense of place.
          </h1>
          <p className="text-sm sm:text-base text-wh-muted leading-relaxed">
            Every stay in WonderHost Select is curated in our sample catalog for architectural integrity and tranquil surroundings.
          </p>
          <div className="pt-2">
            <Link
              href="/search?select=1"
              className="inline-flex px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
            >
              Filter Select stays in Search
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
          {selectStays.map((prop, idx) => (
            <PropertyCard key={prop.id} property={prop} priority={idx < 4} />
          ))}
        </div>
      </section>
    </div>
  );
}
