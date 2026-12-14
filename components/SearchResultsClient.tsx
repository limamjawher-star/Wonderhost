'use client';

import Link from 'next/link';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { Bookmark, Check, Map as MapIcon, SlidersHorizontal, LayoutGrid } from 'lucide-react';
import { PROPERTY_CATEGORIES } from '@/config/platform';
import type { PropertyCategory } from '@/data/types';
import { useApp } from '@/i18n/context';
import {
  countActiveAdvancedFilters,
  DEFAULT_FILTER_STATE,
  filterProperties,
  filterStateToSearchParams,
  searchParamsToFilterState,
  sortProperties,
  type FilterState,
  type SortOption,
} from '@/lib/filters';
const FiltersModal = dynamic(() => import('./FiltersModal').then((mod) => mod.FiltersModal), { ssr: false });
import { PropertyCard } from './PropertyCard';
import { StayComparison,useStayComparison } from './StayComparison';
import { useConnectedDiscovery } from './useConnectedDiscovery';
import { SearchBar, type SearchBarValues } from './SearchBar';

const DynamicPropertyMap = dynamic(
  () => import('./PropertyMap').then((mod) => mod.PropertyMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-[520px] rounded-2xl border border-wh-border bg-wh-cream flex items-center justify-center text-sm text-wh-muted">
        Loading map...
      </div>
    ),
  }
);

const PAGE_SIZE = 12;

export function SearchResultsClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    t,
    hydrated,
    appMode,
    connectedError,
    platformSettings,
    publishedProperties,
    blockedDates,
    reservations,
    saveSearch,
    savedSearches,
    setCompactHeaderSearchActive,
    setHeaderSearchValue,
    expandSearchRequestSeq,
  } = useApp();

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const searchBarSentinelRef = useRef<HTMLDivElement>(null);

  const filters = useMemo(
    () => searchParamsToFilterState(new URLSearchParams(searchParams.toString())),
    [searchParams]
  );

  // Update URL params cleanly on any filter/sort change
  const updateFilters = (next: FilterState) => {
    const qs = filterStateToSearchParams(next);
    setVisibleCount(PAGE_SIZE);
    router.replace(qs ? `/search?${qs}` : '/search', { scroll: false });
  };

  // Sticky header collapse behavior without layout jump
  useEffect(() => {
    setHeaderSearchValue(filters.destination);
  }, [filters.destination, setHeaderSearchValue]);

  useEffect(() => {
    const onScroll = () => {
      const collapsed = window.scrollY > 85;
      setCompactHeaderSearchActive(collapsed);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      setCompactHeaderSearchActive(false);
    };
  }, [setCompactHeaderSearchActive]);

  useEffect(() => {
    if (expandSearchRequestSeq > 0) {
      setCompactHeaderSearchActive(false);
    }
  }, [expandSearchRequestSeq, setCompactHeaderSearchActive]);

  const remote = useConnectedDiscovery(appMode==='connected',filterStateToSearchParams(filters));
  const localFiltered = useMemo(() => {
    const list = filterProperties(
      platformSettings.allowInstantBooking?publishedProperties:publishedProperties.map(p=>({...p,instantBook:false})),
      filters,
      blockedDates,
      reservations
    );
    return sortProperties(list, filters.sort);
  }, [publishedProperties, filters, blockedDates, reservations,platformSettings.allowInstantBooking]);

  const connected=appMode==='connected';
  const filtered=connected?remote.items:localFiltered;
  const total=connected?remote.total:filtered.length;
  const visibleStays=connected?filtered:filtered.slice(0,visibleCount);
  const comparisonProperties=useMemo(()=>Array.from(new Map([...publishedProperties,...remote.items].map(p=>[p.id,p])).values()),[publishedProperties,remote.items]);
  const comparison=useStayComparison(comparisonProperties);

  const activeAdvancedCount = countActiveAdvancedFilters(filters);
  const currentQueryString = searchParams.toString();
  const isSearchAlreadySaved = savedSearches.some(
    (s) => s.queryString === currentQueryString
  );

  const handleSearchBarSubmit = (values: SearchBarValues) => {
    updateFilters({
      ...filters,
      destination: values.destination,
      checkIn: values.checkIn,
      checkOut: values.checkOut,
      adults: values.adults,
      children: values.children,
      infants: values.infants,
    });
  };

  const handleSaveSearch = () => {
    const label = filters.destination
      ? `${filters.destination}${filters.category !== 'all' ? ` · ${filters.category}` : ''}`
      : filters.category !== 'all'
      ? `All · ${filters.category}`
      : t('resultsHeadingWorldwide');
    saveSearch({
      label,
      queryString: currentQueryString,
      destination: filters.destination || undefined,
      category: filters.category !== 'all' ? filters.category : undefined,
    });
  };

  return (
    <div className="bg-wh-white min-h-[75vh]">
      {/* Reserved space search bar block (prevents layout jump on scroll collapse) */}
      <div
        ref={searchBarSentinelRef}
        className="border-b border-wh-border bg-wh-white"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-5">
          <SearchBar
            key={`${filters.destination}|${filters.checkIn}|${filters.checkOut}|${filters.adults}|${filters.children}|${filters.infants}`}
            variant="results"
            initialValues={{
              destination: filters.destination,
              checkIn: filters.checkIn,
              checkOut: filters.checkOut,
              adults: filters.adults,
              children: filters.children,
              infants: filters.infants,
            }}
            onSearch={handleSearchBarSubmit}
          />
        </div>
      </div>

      {/* Results Editorial Heading matching screenshot 1 */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pt-8 pb-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
              {t('resultsEyebrow')}
            </div>
            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-[42px] font-semibold text-wh-navy leading-tight">
              {filters.destination
                ? t('resultsHeadingIn', { destination: filters.destination })
                : t('resultsHeadingWorldwide')}
            </h1>
            <p className="text-sm text-wh-muted leading-relaxed">
              {t('resultsSubtitle')}
            </p>
            <p className="text-xs font-medium text-wh-navy pt-1 tabular-nums">
              {connected&&remote.error?t('catalogUnavailable'):connected&&remote.loading&&remote.items.length===0?'…':t('resultsAvailableCount', { count: total })}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveSearch}
            className="inline-flex items-center gap-2 text-sm font-medium text-wh-navy hover:text-wh-coral underline underline-offset-4 self-start md:self-center whitespace-nowrap cursor-pointer"
          >
            {isSearchAlreadySaved ? (
              <Check className="w-4 h-4 text-wh-success" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span>{isSearchAlreadySaved ? t('searchSaved') : t('saveThisSearch')}</span>
          </button>
        </div>
      </section>

      {/* Pinned Filter Toolbar matching screenshots 1 & 2 */}
      <div className="sticky top-16 md:top-[72px] z-30 bg-wh-white border-y border-wh-border">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-3.5 flex flex-wrap lg:flex-nowrap items-center justify-between gap-3">
          {/* Left: Filters button + Category pills */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar w-full lg:w-auto lg:flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setFiltersOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-wh-navy/30 bg-wh-white hover:border-wh-navy text-xs sm:text-[13px] font-semibold text-wh-navy transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>{t('filtersButton')}</span>
              {activeAdvancedCount > 0 && (
                <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-wh-coral text-wh-white text-[11px] font-bold tabular-nums">
                  {activeAdvancedCount}
                </span>
              )}
            </button>

            <div className="h-6 w-px bg-wh-border shrink-0" aria-hidden="true" />

            <button
              type="button"
              onClick={() => updateFilters({ ...filters, category: 'all' })}
              className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.category === 'all'
                  ? 'bg-wh-navy text-wh-white'
                  : 'bg-wh-cream text-wh-navy hover:bg-wh-border/60'
              }`}
            >
              {t('cat_all')}
            </button>

            {PROPERTY_CATEGORIES.map((cat) => {
              const active = filters.category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    updateFilters({
                      ...filters,
                      category: active ? 'all' : (cat.id as PropertyCategory),
                    })
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-wh-navy text-wh-white'
                      : 'bg-wh-cream text-wh-navy hover:bg-wh-border/60'
                  }`}
                >
                  {t(cat.labelKey as never)}
                </button>
              );
            })}
          </div>

          {/* Right: Sort dropdown + Map toggle pill */}
          <div className="flex items-center gap-2.5 shrink-0 ms-auto">
            <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-wh-muted">
              <span className="hidden sm:inline">{t('sortByLabel')}</span>
              <select
                aria-label={t('sortByLabel')}
                value={filters.sort}
                onChange={(e) =>
                  updateFilters({ ...filters, sort: e.target.value as SortOption })
                }
                className="px-4 py-2 rounded-full border border-wh-border bg-wh-white text-wh-navy text-xs sm:text-sm font-medium focus:outline-none focus:border-wh-navy cursor-pointer"
              >
                <option value="recommended">{t('sortRecommended')}</option>
                <option value="price_asc">{t('sortPriceAsc')}</option>
                <option value="price_desc">{t('sortPriceDesc')}</option>
                <option value="rating_desc">{t('sortRatingDesc')}</option>
                <option value="newest">{t('sortNewest')}</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              aria-pressed={showMap}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-wh-navy hover:bg-wh-navy/90 text-wh-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {showMap ? (
                <>
                  <LayoutGrid className="w-4 h-4" />
                  <span>{t('hideMapButton')}</span>
                </>
              ) : (
                <>
                  <MapIcon className="w-4 h-4" />
                  <span>{t('mapButton')}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Results Content: Map or 4/3/2/1 Grid */}
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8">
        <StayComparison comparison={comparison} dates={filters}/>
        {(!hydrated || (connected&&remote.loading&&remote.items.length===0)) ? <p role="status" className="py-16 text-center text-sm text-wh-muted">{t('resultsHeadingWorldwide')}…</p> : connected&&remote.error ? <div role="alert" className="py-12 text-center space-y-3"><p>{remote.error}</p><button type="button" onClick={remote.retry} className="rounded-full border px-4 py-2">Retry</button></div> : !connected&&connectedError && !publishedProperties.length ? <p role="alert" className="py-16 text-center text-sm text-wh-muted">{connectedError}</p> : filtered.length === 0 ? (
          <div className="py-16 text-center max-w-md mx-auto space-y-4">
            <h2 className="font-serif-display text-3xl font-semibold text-wh-navy">
              {connected&&!connectedError&&!publishedProperties.length?t('localBetaTitle'):t('emptyResultsTitle')}
            </h2>
            <p className="text-sm text-wh-muted leading-relaxed">
              {connected&&!connectedError&&!publishedProperties.length?t('localBetaBody'):t('emptyResultsBody')}
            </p>
            <button
              type="button"
              onClick={() => updateFilters(DEFAULT_FILTER_STATE)}
              className="px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold cursor-pointer"
            >
              {t('clearFilters')}
            </button>
            {connected&&!connectedError&&!publishedProperties.length&&<Link href="/host" className="block text-sm font-semibold underline underline-offset-4">{t('becomeHostCta')}</Link>}
          </div>
        ) : showMap ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {visibleStays.map((prop) => (
                <PropertyCard key={prop.id} property={prop} comparison={comparison.control(prop.id)} trip={filters} />
              ))}
            </div>
            <div className="lg:col-span-6 lg:sticky lg:top-[152px]">
              <DynamicPropertyMap properties={filtered} heightClass="h-[540px]" />
              {connected&&remote.nextOffset!==null&&<p className="text-xs text-wh-muted mt-2">Map shows loaded results. Load more to see additional stays.</p>}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-x-6 gap-y-10">
            {visibleStays.map((prop, idx) => (
              <PropertyCard key={prop.id} property={prop} priority={idx === 0} comparison={comparison.control(prop.id)} trip={filters} />
            ))}
          </div>
        )}

        {/* Pagination / Count footer matching screenshot 3 */}
        {total > 0 && (!connected||!remote.error) && (
          <div className="pt-12 pb-4 flex flex-col items-center gap-4">
            <p className="text-sm text-wh-muted tabular-nums">
              {t('resultsShownOfTotal', {
                shown: visibleStays.length,
                total,
              })}
            </p>
            {(connected?remote.nextOffset!==null:visibleStays.length < total) && (
              <button
                type="button"
                disabled={connected&&remote.loading}
                onClick={() => connected?void remote.more():setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-6 py-2.5 rounded-full border border-wh-navy text-sm font-semibold text-wh-navy hover:bg-wh-navy hover:text-wh-white transition-colors cursor-pointer"
              >
                {t('loadMore')}
              </button>
            )}
          </div>
        )}
      </div>

      {filtersOpen && <FiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        filters={filters}
        onApply={updateFilters}
      />}
    </div>
  );
}
