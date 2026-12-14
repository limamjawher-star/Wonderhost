import { TUNISIA_DESTINATIONS, normalizeMarketText, normalizeMarketTerm } from '@/config/tunisia-market';
import type {
  AmenityKey,
  BlockedDate,
  ExperienceTag,
  Property,
  PropertyCategory,
  Reservation,
} from '@/data/types';
import { AMENITIES, EXPERIENCE_TAGS, PROPERTY_CATEGORIES } from '@/config/platform';
import { diffNights, getTodayIsoInTimezone, hasBlockedOverlap, MAX_STAY_NIGHTS } from './dates';
import { convertMinorUnits } from './currency';
import { activeOfferDiscount, getEffectiveNightlyMinor } from './pricing';

export type SortOption =
  | 'recommended'
  | 'price_asc'
  | 'price_desc'
  | 'rating_desc'
  | 'newest';

export interface FilterState {
  destination: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  infants: number;
  category: PropertyCategory | 'all';
  experience: ExperienceTag | '';
  minPriceUsd: number | null;
  maxPriceUsd: number | null;
  minBedrooms: number;
  minBathrooms: number;
  minGuests: number;
  amenities: AmenityKey[];
  instantBookOnly: boolean;
  accessibleOnly: boolean;
  selectOnly: boolean;
  sort: SortOption;
}

export const DEFAULT_FILTER_STATE: FilterState = {
  destination: '',
  checkIn: '',
  checkOut: '',
  adults: 1,
  children: 0,
  infants: 0,
  category: 'all',
  experience: '',
  minPriceUsd: null,
  maxPriceUsd: null,
  minBedrooms: 0,
  minBathrooms: 0,
  minGuests: 0,
  amenities: [],
  instantBookOnly: false,
  accessibleOnly: false,
  selectOnly: false,
  sort: 'recommended',
};

export function searchParamsToFilterState(params: URLSearchParams): FilterState {
  const numOrNull = (val: string | null) => {
    if (!val) return null;
    const n = Number(val);
    return Number.isFinite(n) && n >= 0 ? n : null;
  };
  const numOrDefault = (val: string | null, fallback: number) => {
    if (!val) return fallback;
    const n = Number(val);
    return Number.isSafeInteger(n) && n >= 0 ? Math.min(n, 100) : fallback;
  };

  const amenitiesParam = params.get('amenities');
  const amenities = amenitiesParam
    ? Array.from(new Set(amenitiesParam.split(',').filter((value): value is AmenityKey => AMENITIES.some(item => item.id === value))))
    : [];

  const category = PROPERTY_CATEGORIES.find(item => item.id === params.get('category'))?.id ?? 'all';
  const experience = EXPERIENCE_TAGS.find(item => item.id === params.get('experience'))?.id ?? '';
  const sorts: SortOption[] = ['recommended', 'price_asc', 'price_desc', 'rating_desc', 'newest'];
  const sort = sorts.find(value => value === params.get('sort')) ?? 'recommended';

  return {
    destination: params.get('destination') ?? '',
    checkIn: params.get('checkIn') ?? '',
    checkOut: params.get('checkOut') ?? '',
    adults: Math.max(1, numOrDefault(params.get('adults'), 1)),
    children: numOrDefault(params.get('children'), 0),
    infants: numOrDefault(params.get('infants'), 0),
    category,
    experience,
    minPriceUsd: numOrNull(params.get('minPrice')),
    maxPriceUsd: numOrNull(params.get('maxPrice')),
    minBedrooms: numOrDefault(params.get('bedrooms'), 0),
    minBathrooms: numOrDefault(params.get('bathrooms'), 0),
    minGuests: numOrDefault(params.get('minGuests'), 0),
    amenities,
    instantBookOnly: params.get('instant') === '1',
    accessibleOnly: params.get('accessible') === '1',
    selectOnly: params.get('select') === '1',
    sort,
  };
}

export function filterStateToSearchParams(state: FilterState): string {
  const params = new URLSearchParams();
  if (state.destination.trim()) params.set('destination', state.destination.trim());
  if (state.checkIn) params.set('checkIn', state.checkIn);
  if (state.checkOut) params.set('checkOut', state.checkOut);
  if (state.adults > 1) params.set('adults', String(state.adults));
  if (state.children > 0) params.set('children', String(state.children));
  if (state.infants > 0) params.set('infants', String(state.infants));
  if (state.category && state.category !== 'all') params.set('category', state.category);
  if (state.experience) params.set('experience', state.experience);
  if (state.minPriceUsd !== null) params.set('minPrice', String(state.minPriceUsd));
  if (state.maxPriceUsd !== null) params.set('maxPrice', String(state.maxPriceUsd));
  if (state.minBedrooms > 0) params.set('bedrooms', String(state.minBedrooms));
  if (state.minBathrooms > 0) params.set('bathrooms', String(state.minBathrooms));
  if (state.minGuests > 0) params.set('minGuests', String(state.minGuests));
  if (state.amenities.length > 0) params.set('amenities', state.amenities.join(','));
  if (state.instantBookOnly) params.set('instant', '1');
  if (state.accessibleOnly) params.set('accessible', '1');
  if (state.selectOnly) params.set('select', '1');
  if (state.sort && state.sort !== 'recommended') params.set('sort', state.sort);
  return params.toString();
}

function normalizeDestination(value: string): string {
  return normalizeMarketTerm(value);
}

export function filterProperties(
  properties: Property[],
  filters: FilterState,
  blockedDates: BlockedDate[] = [],
  reservations: Reservation[] = []
): Property[] {
  const destinationTerms = filters.destination.split(',').map(normalizeDestination).filter(Boolean);
  const requestedGuests = Math.max(
    filters.minGuests,
    filters.adults + filters.children
  );
  const hasDateRange = Boolean(filters.checkIn) && Boolean(filters.checkOut);
  const requestedNights = hasDateRange ? diffNights(filters.checkIn, filters.checkOut) : 0;

  return properties.filter((p) => {
    if (p.status !== 'published') return false;

    if (destinationTerms.length) {
      const hay = [p.city,p.region,p.country,p.title].map(normalizeMarketText).join(' ');
      if (!destinationTerms.every((term) => hay.includes(term))) return false;
    }

    if (filters.category !== 'all' && p.category !== filters.category) return false;
    if (filters.experience === 'last_minute' ? activeOfferDiscount(p) <= 0 : filters.experience && !p.experienceTags.includes(filters.experience)) return false;
    if (filters.selectOnly && !p.selected) return false;

    const effectiveUsd = convertMinorUnits(getEffectiveNightlyMinor(p), p.currencyCode, 'USD') / 100;
    if (filters.minPriceUsd !== null && effectiveUsd < filters.minPriceUsd) return false;
    if (filters.maxPriceUsd !== null && effectiveUsd > filters.maxPriceUsd) return false;

    if (p.bedrooms < filters.minBedrooms) return false;
    if (p.bathrooms < filters.minBathrooms) return false;
    if (requestedGuests > 1 && p.maxGuests < requestedGuests) return false;

    if (filters.amenities.length > 0) {
      const hasAll = filters.amenities.every((a) => p.amenities.includes(a));
      if (!hasAll) return false;
    }

    if (filters.instantBookOnly && !p.instantBook) return false;
    if (filters.accessibleOnly && p.accessibilityFeatures.length === 0) return false;

    if (hasDateRange) {
      if (requestedNights <= 0 || requestedNights > MAX_STAY_NIGHTS || requestedNights < p.minStayNights || filters.checkIn < getTodayIsoInTimezone(p.timezone)) return false;
      if (hasBlockedOverlap(p.id, filters.checkIn, filters.checkOut, blockedDates, reservations)) {
        return false;
      }
    }

    return true;
  });
}

export function sortProperties(properties: Property[], sort: SortOption): Property[] {
  const copy = [...properties];
  switch (sort) {
    case 'price_asc':
      return copy.sort((a, b) => convertMinorUnits(getEffectiveNightlyMinor(a), a.currencyCode, 'USD') - convertMinorUnits(getEffectiveNightlyMinor(b), b.currencyCode, 'USD'));
    case 'price_desc':
      return copy.sort((a, b) => convertMinorUnits(getEffectiveNightlyMinor(b), b.currencyCode, 'USD') - convertMinorUnits(getEffectiveNightlyMinor(a), a.currencyCode, 'USD'));
    case 'rating_desc':
      return copy.sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    case 'newest':
      return copy.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    case 'recommended':
    default:
      return copy.sort((a, b) => {
        if (a.selected !== b.selected) return a.selected ? -1 : 1;
        return b.rating * Math.log10(b.reviewCount + 2) - a.rating * Math.log10(a.reviewCount + 2);
      });
  }
}

export function getDestinationSuggestions(
  properties: Property[],
  query: string
): Array<{ label: string; city: string; region: string; country: string; count: number }> {
  const published = properties.filter((p) => p.status === 'published');
  const map = new Map<string, { label: string; city: string; region: string; country: string; count: number }>();

  for (const p of published) {
    const key = `${p.city}|${p.country}`;
    const existing = map.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      map.set(key, {
        label: `${p.city}, ${p.country}`,
        city: p.city,
        region: p.region,
        country: p.country,
        count: 1,
      });
    }
  }

  // A destination is a geographic suggestion, not a claim of available inventory.
  for (const dest of TUNISIA_DESTINATIONS) {
    const key=dest.city+'|Tunisia';
    if(!map.has(key))map.set(key,{label:dest.city+', Tunisia',city:dest.city,region:dest.region,country:'Tunisia',count:0});
  }
  const terms = query.split(',').map(normalizeDestination).filter(Boolean);
  const items = Array.from(map.values());
  if (!terms.length) return items.slice(0, 8);
  return items
    .filter((item) => {
      const hay = normalizeMarketText(item.label + ' ' + item.region);
      return terms.every(term => hay.includes(term));
    })
    .slice(0, 8);
}

export function countActiveAdvancedFilters(filters: FilterState): number {
  let count = 0;
  if (filters.minPriceUsd !== null || filters.maxPriceUsd !== null) count += 1;
  if (filters.minBedrooms > 0) count += 1;
  if (filters.minBathrooms > 0) count += 1;
  if (filters.minGuests > 0) count += 1;
  if (filters.instantBookOnly) count += 1;
  if (filters.accessibleOnly) count += 1;
  if (filters.selectOnly) count += 1;
  if (filters.experience) count += 1;
  count += filters.amenities.length;
  return count;
}
