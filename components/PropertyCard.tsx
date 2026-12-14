'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Heart, Star } from 'lucide-react';
import type { Property } from '@/data/types';
import { useApp } from '@/i18n/context';
import { activeOfferDiscount, getEffectiveNightlyMinor, calculateStayQuote } from '@/lib/pricing';
import { nativeMoney } from '@/lib/host-report';
import { StayImage } from './StayImage';
import {stayHref,type TripSelection} from '@/lib/trip-selection';

interface PropertyCardProps {
  property: Property;
  priority?: boolean;
  trip?:TripSelection;
  comparison?: {selected:boolean;disabled:boolean;label:string;removeLabel:string;onToggle:()=>void};
}

export function PropertyCard({ property, priority = false, comparison, trip }: PropertyCardProps) {
  const { t, locale, currency, formatPrice, isFavorite, toggleFavorite, blockedDates, reservations } = useApp();
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const fav = isFavorite(property.id);
  const images = property.images.length > 0 ? property.images : [''];
  const effectiveMinor = getEffectiveNightlyMinor(property);
  const offerPercent = activeOfferDiscount(property);
  const quote = trip?.checkIn && trip.checkOut ? calculateStayQuote({property,checkIn:trip.checkIn,checkOut:trip.checkOut,adults:trip.adults,children:trip.children,blockedDates,reservations}) : null;

  const goPrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((idx) => (idx === 0 ? images.length - 1 : idx - 1));
  };

  const goNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setActiveIndex((idx) => (idx + 1) % images.length);
  };

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 36) {
      if (dx < 0) setActiveIndex((idx) => (idx + 1) % images.length);
      else setActiveIndex((idx) => (idx === 0 ? images.length - 1 : idx - 1));
    }
    touchStartX.current = null;
  };

  const bedroomWord =
    property.bedrooms === 1 ? t('bedroomSingular') : t('bedroomPlural');

  return (
    <article className="wh-stay-card group flex flex-col p-2">
      <div
        className="relative rounded-xl overflow-hidden bg-wh-cream"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <Link href={stayHref(property.slug,trip)} className="block">
          <StayImage
            src={images[activeIndex % images.length]}
            alt={`${property.title} in ${property.city}, ${property.country}`}
            category={property.category}
            priority={priority}
            aspectClass="aspect-[4/3]"
            className="group-hover:scale-[1.02] transition-transform duration-300"
          />
        </Link>

        {property.isDemo && <span className="absolute top-3 start-3 rounded-full bg-wh-white/95 px-2.5 py-1 text-[10px] font-semibold text-wh-navy">{t('demoListingBadge')}</span>}
        {/* Favorite button top-right; stops propagation so clicking never opens property */}
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleFavorite(property.id);
          }}
          aria-label={fav ? `Remove ${property.title} from favorites` : `Save ${property.title} to favorites`}
          aria-pressed={fav}
          className="absolute top-3 end-3 z-10 w-11 h-11 rounded-full bg-wh-white/95 hover:bg-wh-white flex items-center justify-center shadow-sm transition-transform active:scale-95 cursor-pointer"
        >
          <Heart
            className={`w-4 h-4 transition-colors ${
              fav ? 'fill-wh-coral text-wh-coral' : 'text-wh-navy'
            }`}
            strokeWidth={1.9}
          />
        </button>

        {/* Carousel arrows on hover */}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute start-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-wh-white/90 hover:bg-wh-white text-wh-navy flex items-center justify-center shadow-sm cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="opacity-100 md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity absolute end-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-wh-white/90 hover:bg-wh-white text-wh-navy flex items-center justify-center shadow-sm cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {/* Indicator dots */}
            <div className="absolute bottom-2.5 inset-x-0 flex items-center justify-center gap-1.5 pointer-events-none">
              {images.map((_, idx) => (
                <span
                  key={idx}
                  className={`rounded-full transition-all ${
                    idx === activeIndex
                      ? 'w-2 h-2 bg-wh-white'
                      : 'w-1.5 h-1.5 bg-wh-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Editorial unboxed metadata matching reference screenshots */}
      <Link href={stayHref(property.slug,trip)} className="px-3 pt-4 pb-3 block space-y-1.5 focus-visible:outline-2 focus-visible:outline-wh-navy rounded-lg">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-base sm:text-lg font-bold text-wh-navy leading-snug line-clamp-2">
            {property.title}
          </h3>
          {property.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-wh-navy shrink-0 pt-1 tabular-nums">
              <Star className="w-3.5 h-3.5 fill-wh-navy text-wh-navy" />
              <span>{property.rating.toFixed(2)}</span>
              <span className="text-wh-muted">({property.reviewCount})</span>
            </span>
          )}
        </div>

        <p className="text-[13px] text-wh-muted truncate">
          {property.city}, {property.country}
          {property.selected && (
            <span className="text-wh-navy font-medium"> · {t('selectBadge')}</span>
          )}
        </p>

        <p className="text-[13px] text-wh-muted truncate">
          {property.bedrooms} {bedroomWord} · {t('upToGuests', { count: property.maxGuests })}
        </p>

        <div className="pt-3 mt-2 border-t border-wh-border flex items-baseline gap-2 flex-wrap">
          <p className="text-sm text-wh-navy tabular-nums">
            <span className="text-wh-muted">{t('fromPrice')} </span>
            <span className="font-bold text-[15px]">
              {nativeMoney(effectiveMinor, property.currencyCode, locale)}
            </span>
            <span className="text-wh-muted"> {t('perNight')}</span>
          </p>
          {offerPercent > 0 && (
            <span className="text-xs font-semibold text-wh-coral">
              {t('offerOff', { percent: offerPercent })}
            </span>
          )}
        </div>
        {quote?.ok ? <div className="border-t border-wh-border mt-2 pt-2"><p className="text-sm font-bold text-wh-navy tabular-nums">{nativeMoney(quote.quote.totalMinor,property.currencyCode,locale)}</p><p className="text-xs text-wh-muted">{t('stayTotalEstimate',{count:quote.quote.nights})}</p>{currency!==property.currencyCode&&<p className="text-xs text-wh-muted">≈ {formatPrice(quote.quote.totalMinor,property.currencyCode)} · {t('indicativeFx')}</p>}</div> : quote&&!quote.ok ? <p className="text-xs text-wh-muted">{t('stayTotalUnavailable')}</p> : currency!==property.currencyCode && <p className="text-xs text-wh-muted">≈ {formatPrice(effectiveMinor,property.currencyCode)} · {t('indicativeFx')}</p>}
      </Link>
      {comparison && <button type="button" aria-pressed={comparison.selected} aria-label={(comparison.selected?comparison.removeLabel:comparison.label)+': '+property.title} disabled={comparison.disabled} onClick={comparison.onToggle} className="mx-3 mb-3 self-start rounded-lg border border-wh-border px-3 py-1.5 text-xs font-medium text-wh-navy aria-pressed:bg-wh-navy aria-pressed:text-wh-white disabled:opacity-40">{comparison.selected?'✓ ':''}{comparison.label}</button>}
    </article>
  );
}
