'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import { Heart } from 'lucide-react';
import { PropertyCard } from '@/components/PropertyCard';
import { StayComparison,useStayComparison } from '@/components/StayComparison';
import { useApp } from '@/i18n/context';

export default function FavoritesPage() {
  const { t, appMode, publishedProperties, favorites } = useApp();

  const savedStays = useMemo(
    () => publishedProperties.filter((p) => favorites.includes(p.id)),
    [publishedProperties, favorites]
  );

  const comparison=useStayComparison(publishedProperties);
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 min-h-[65vh]">
      <div className="space-y-2 pb-8 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          {t('navFavorites')}
        </div>
        <h1 className="font-serif-display text-4xl font-semibold text-wh-navy">
          {t('favoritesTitle')}
        </h1>
        <p className="text-sm text-wh-muted tabular-nums">
          {savedStays.length} {savedStays.length === 1 ? 'stay' : 'stays'} · {t(appMode === 'connected' ? 'connectedFavoritesSubtitle' : 'favoritesSubtitle')}
        </p>
      </div>

      <div className="pt-4"><StayComparison comparison={comparison}/></div>
      {savedStays.length === 0 ? (
        <div className="py-16 text-center max-w-md mx-auto space-y-4">
          <div className="w-12 h-12 rounded-full bg-wh-cream mx-auto flex items-center justify-center text-wh-navy">
            <Heart className="w-5 h-5" />
          </div>
          <p className="text-sm text-wh-muted leading-relaxed">{t('favoritesEmpty')}</p>
          <Link
            href="/search"
            className="inline-flex px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold"
          >
            {t('navExplore')}
          </Link>
        </div>
      ) : (
        <div className="pt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
          {savedStays.map((prop) => (
            <PropertyCard key={prop.id} property={prop} comparison={comparison.control(prop.id)} />
          ))}
        </div>
      )}
    </div>
  );
}
