'use client';

import React, { useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  Building2,
  Compass,
  Home,
  Hotel,
  Mountain,
  Tent,
  Trees,
  Waves,
} from 'lucide-react';
import {
  EXPERIENCE_TAGS,
  PROPERTY_CATEGORIES,
} from '@/config/platform';
import type { Property, PropertyCategory } from '@/data/types';
import { useApp } from '@/i18n/context';
import { PropertyCard } from './PropertyCard';
import { SearchBar } from './SearchBar';
import { StayImage } from './StayImage';
import { activeOfferDiscount } from '@/lib/pricing';
import { TUNISIA_DESTINATIONS } from '@/config/tunisia-market';
import { TUNISIA_EDITORIAL } from '@/config/tunisia-editorial';
import { convertMinorUnits } from '@/lib/currency';

function CategoryIcon({ category }: { category: PropertyCategory }) {
  const cls = 'w-5 h-5 text-wh-navy';
  switch (category) {
    case 'villa':
      return <Home className={cls} strokeWidth={1.7} />;
    case 'apartment':
      return <Building2 className={cls} strokeWidth={1.7} />;
    case 'chalet':
      return <Mountain className={cls} strokeWidth={1.7} />;
    case 'boutique_hotel':
      return <Hotel className={cls} strokeWidth={1.7} />;
    case 'cabin':
      return <Trees className={cls} strokeWidth={1.7} />;
    case 'beachfront':
      return <Waves className={cls} strokeWidth={1.7} />;
    case 'unique_stay':
      return <Tent className={cls} strokeWidth={1.7} />;
    case 'guesthouse':
    default:
      return <Compass className={cls} strokeWidth={1.7} />;
  }
}

function StayRowSection({
  title,
  subtitle,
  href,
  items,
  priorityFirstRow = false,
}: {
  title: string;
  subtitle?: string;
  href: string;
  items: Property[];
  priorityFirstRow?: boolean;
}) {
  const { t } = useApp();
  if (items.length === 0) return null;

  return (
    <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-wh-navy tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-sm text-wh-muted mt-1 max-w-2xl">{subtitle}</p>
          )}
        </div>
        <Link
          href={href}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-wh-navy hover:text-wh-coral transition-colors whitespace-nowrap shrink-0"
        >
          <span>{t('sectionViewAll')}</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
        {items.slice(0, 4).map((prop, idx) => (
          <PropertyCard
            key={prop.id}
            property={prop}
            priority={priorityFirstRow && idx === 0}
          />
        ))}
      </div>
    </section>
  );
}

export function HomeClient() {
  const { t, publishedProperties, recentlyViewed, hydrated, appMode, connectedError } = useApp();
  const destinationPhotos = useMemo(()=>new Map(publishedProperties.filter(p=>!p.isDemo && p.images.length>0).map(p=>[p.city,p])),[publishedProperties]);

  const [showAllDestinations,setShowAllDestinations]=React.useState(false);
  const featuredDestinations=useMemo(()=>[...TUNISIA_DESTINATIONS].sort((a,b)=>Number(Boolean(TUNISIA_EDITORIAL[b.city]))-Number(Boolean(TUNISIA_EDITORIAL[a.city]))),[]);
  const recentlyViewedProps = useMemo(() => {
    if (recentlyViewed.length === 0) return [];
    const byId = new Map(publishedProperties.map((p) => [p.id, p]));
    return recentlyViewed
      .map((id) => byId.get(id))
      .filter((p): p is Property => Boolean(p))
      .slice(0, 4);
  }, [publishedProperties, recentlyViewed]);

  const exceptional = useMemo(
    () => publishedProperties.filter((p) => p.selected).slice(0, 4),
    [publishedProperties]
  );

  const weekend = useMemo(
    () =>
      publishedProperties
        .filter((p) => convertMinorUnits(p.baseNightlyMinor,p.currencyCode,'USD') <= 19500 && !p.selected)
        .slice(0, 4),
    [publishedProperties]
  );

  const romantic = useMemo(
    () =>
      publishedProperties
        .filter((p) => p.experienceTags.includes('romantic'))
        .slice(0, 4),
    [publishedProperties]
  );

  const nature = useMemo(
    () =>
      publishedProperties
        .filter((p) => p.experienceTags.includes('nature'))
        .slice(0, 4),
    [publishedProperties]
  );

  const beachfront = useMemo(
    () =>
      publishedProperties
        .filter((p) => p.category === 'beachfront' || p.experienceTags.includes('beach'))
        .slice(0, 4),
    [publishedProperties]
  );

  const remoteWork = useMemo(
    () =>
      publishedProperties
        .filter((p) => p.experienceTags.includes('remote_work') && (p.wifiMbps ?? 0) >= 90)
        .slice(0, 4),
    [publishedProperties]
  );

  const lastMinute = useMemo(
    () => publishedProperties.filter((p) => activeOfferDiscount(p) > 0).slice(0, 4),
    [publishedProperties]
  );

  return (
    <div className="bg-wh-white">
      {/* Full-width Hero */}
      <section className="relative w-full min-h-[520px] lg:min-h-[580px] flex items-center">
        <div className="absolute inset-0 overflow-hidden bg-wh-navy">
          <Image
            src="/images/stays/hero-villa.jpg"
            alt="Sunlit Mediterranean cliffside villa overlooking turquoise sea"
            fill
            priority
            sizes="100vw"
            referrerPolicy="no-referrer"
            className="object-cover object-center"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/25"
            aria-hidden="true"
          />
        </div>

        <div className="relative z-10 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-8">
          <div className="max-w-2xl space-y-3">
            <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-bold text-wh-white leading-[1.08] tracking-tight [text-wrap:balance]">
              {t('heroHeadline')}
            </h1>
            <p className="text-base sm:text-lg text-wh-white/90 leading-relaxed max-w-xl">
              {t('heroSubtitle')}
            </p>
          </div>

          <SearchBar variant="hero" />

          <div className="pt-1">
            <Link
              href="/search"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-wh-white text-wh-navy text-sm font-semibold hover:bg-wh-cream transition-colors"
            >
              <span>{t('heroCta')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {hydrated && appMode==='connected' && connectedError && <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8"><div role="alert" className="rounded-xl border border-wh-border p-5 space-y-3"><p className="font-semibold">{t('catalogUnavailable')}</p><Link href="/search" className="text-sm font-semibold underline">{t('searchButton')}</Link></div></section>}
      {hydrated && appMode==='connected' && !connectedError && !publishedProperties.length && <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8"><div className="rounded-2xl border border-wh-border bg-wh-cream p-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"><div><h2 className="font-serif-display text-2xl font-semibold">{t('localBetaTitle')}</h2><p className="text-sm text-wh-muted mt-1">{t('localBetaBody')}</p></div><Link href="/host" className="rounded-full bg-wh-navy text-white px-5 py-3 text-sm font-semibold shrink-0">{t('becomeHostCta')}</Link></div></section>}
      {/* Category tiles */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-12 pb-6">
        <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-wh-navy mb-5">
          {t('sectionCategoriesTitle')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {PROPERTY_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/search?category=${cat.id}`}
              className="flex flex-col items-start gap-2.5 p-4 rounded-xl border border-wh-border bg-wh-white hover:bg-wh-cream hover:border-wh-navy/30 transition-colors"
            >
              <CategoryIcon category={cat.id} />
              <span className="text-sm font-medium text-wh-navy leading-snug">
                {t(cat.labelKey as never)}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Local trip shortcuts */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-4"><div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{([{key:'familyTrip',href:'/search?adults=2&children=2',icon:Home},{key:'summerTrip',href:'/search?category=beachfront',icon:Waves},{key:'returnHomeTrip',href:'/search?experience=remote_work',icon:Compass}] as const).map(item=><Link key={item.key} href={item.href} className="rounded-xl border border-wh-border px-4 py-3 flex items-center gap-3 text-sm font-semibold hover:bg-wh-cream"><item.icon className="w-5 h-5 shrink-0"/>{t(item.key)}<ArrowRight className="w-4 h-4 ms-auto"/></Link>)}</div></section>
      {/* Experience discovery chips */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 border-b border-wh-border">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-wh-muted mb-3">
          {t('sectionExperiencesTitle')}
        </h2>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {EXPERIENCE_TAGS.map((tag) => (
            <Link
              key={tag.id}
              href={`/search?experience=${tag.id}`}
              className="px-4 py-2 rounded-full bg-wh-cream hover:bg-wh-navy hover:text-wh-white text-xs font-medium text-wh-navy border border-wh-border transition-colors whitespace-nowrap shrink-0"
            >
              {t(tag.labelKey as never)}
            </Link>
          ))}
        </div>
      </section>

      {/* Recently viewed stays */}
      {recentlyViewedProps.length > 0 && (
        <StayRowSection
          title={t('sectionRecentlyViewedTitle')}
          href="/search"
          items={recentlyViewedProps}
        />
      )}

      {/* Exceptional stays */}
      <StayRowSection
        title={t('sectionExceptionalTitle')}
        subtitle={t('sectionExceptionalSub')}
        href="/select"
        items={exceptional}
        priorityFirstRow
      />

      {/* Popular destinations */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-10 border-t border-wh-border">
        <div className="flex items-end justify-between gap-4 mb-6">
          <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-wh-navy tracking-tight">
            {t('sectionDestinationsTitle')}
          </h2>
          <Link
            href="/search"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-wh-navy hover:text-wh-coral transition-colors whitespace-nowrap"
          >
            <span>{t('sectionViewAll')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {(showAllDestinations?featuredDestinations:featuredDestinations.slice(0,8)).map((dest) => (
            <Link
              key={dest.city}
              href={`/search?destination=${encodeURIComponent(dest.city)}`}
              className="group block"
            >
              <div className="rounded-2xl overflow-hidden bg-wh-cream border border-wh-border aspect-[4/3]">
                {TUNISIA_EDITORIAL[dest.city] ? <StayImage src={TUNISIA_EDITORIAL[dest.city].src} alt={TUNISIA_EDITORIAL[dest.city].alt} category="beachfront" aspectClass="aspect-[4/3]"/> : destinationPhotos.get(dest.city) ? <StayImage src={destinationPhotos.get(dest.city)!.images[0]} alt={destinationPhotos.get(dest.city)!.title} category={destinationPhotos.get(dest.city)!.category} aspectClass="aspect-[4/3]"/> :
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-wh-navy group-hover:bg-wh-navy group-hover:text-white transition-colors"><Compass className="w-8 h-8" strokeWidth={1.5} aria-hidden="true"/><span className="text-xs">{t('destinationExplore')}</span></div>}
              </div>
              <div className="pt-2.5">
                <div className="font-serif-display text-lg font-semibold text-wh-navy leading-tight">
                  {dest.city}
                </div>
                <div className="text-xs text-wh-muted">{dest.region} · Tunisia</div>
                {TUNISIA_EDITORIAL[dest.city]&&<div className="text-[10px] text-wh-muted">Destination photo · {TUNISIA_EDITORIAL[dest.city].credit} · {TUNISIA_EDITORIAL[dest.city].license}</div>}
              </div>
            </Link>
          ))}
        </div>
        <button type="button" aria-expanded={showAllDestinations} onClick={()=>setShowAllDestinations(v=>!v)} className="mt-6 rounded-full border border-wh-border px-5 py-2.5 text-sm font-semibold hover:bg-wh-cream">{t(showAllDestinations?'fewerDestinations':'moreDestinations')}</button>
        <details className="mt-4 text-xs text-wh-muted"><summary className="cursor-pointer">{t('photoCredits')}</summary><p className="mt-2">Editorial photography: {Object.entries(TUNISIA_EDITORIAL).map(([city,photo],i)=><React.Fragment key={city}>{i>0?' · ':''}<a href={photo.source} className="underline" target="_blank" rel="noreferrer">{city} — {photo.credit}</a> (<a href={photo.licenseUrl} target="_blank" rel="noreferrer" className="underline">{photo.license}</a>)</React.Fragment>)}. Destination photos are not accommodation photos.</p></details>
      </section>

      {/* Weekend escapes */}
      <StayRowSection
        title={t('sectionWeekendTitle')}
        href="/search?sort=price_asc"
        items={weekend}
      />

      {/* Romantic retreats */}
      <StayRowSection
        title={t('sectionRomanticTitle')}
        href="/search?experience=romantic"
        items={romantic}
      />

      {/* Nature escapes */}
      <StayRowSection
        title={t('sectionNatureTitle')}
        href="/search?experience=nature"
        items={nature}
      />

      {/* Beachfront */}
      <StayRowSection
        title={t('sectionBeachfrontTitle')}
        href="/search?category=beachfront"
        items={beachfront}
      />

      {/* Remote working stays */}
      <StayRowSection
        title={t('sectionRemoteWorkTitle')}
        href="/search?experience=remote_work"
        items={remoteWork}
      />

      {/* Last-minute escapes (only real configured offers) */}
      <StayRowSection
        title={t('sectionLastMinuteTitle')}
        href="/search?experience=last_minute"
        items={lastMinute}
      />

      {/* Become a WonderHost block */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12">
        <div className="rounded-2xl bg-wh-cream border border-wh-border overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center space-y-4">
            <span className="text-xs font-semibold tracking-wider text-wh-coral uppercase">
              {t('becomeHostEyebrow')}
            </span>
            <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-wh-navy [text-wrap:balance]">
              {t('becomeHostTitle')}
            </h2>
            <p className="text-sm sm:text-base text-wh-muted max-w-xl leading-relaxed">
              {t('becomeHostBody')}
            </p>
            <div className="pt-2">
              <Link
                href="/host"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-wh-navy hover:bg-wh-navy/90 text-wh-white text-sm font-semibold transition-colors"
              >
                <span>{t('becomeHostCta')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 min-h-[260px]">
            <StayImage
              src="/images/stays/riad.jpg"
              alt="Illustrative accommodation courtyard"
              category="guesthouse"
              aspectClass="aspect-[4/3] lg:h-full lg:aspect-auto"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
