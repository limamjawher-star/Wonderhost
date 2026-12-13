import { PRICING_FEES } from '@/config/platform';
import type { BlockedDate, CurrencyCode, Property, Reservation, SeasonalRate } from '@/data/types';
import { eachNight, diffNights, getTodayIsoInTimezone, hasBlockedOverlap, isPastDate, MAX_STAY_NIGHTS, parseIsoDateUtc } from './dates';

export type BookingValidationErrorCode =
  | 'SELECT_DATES'
  | 'PAST_DATE'
  | 'CHECKOUT_BEFORE_IN'
  | 'MIN_STAY'
  | 'MAX_STAY'
  | 'MAX_GUESTS'
  | 'DATES_UNAVAILABLE';

export interface StayQuoteBreakdown {
  nights: number;
  nightlyRateMinor: number;
  baseSubtotalMinor: number;
  discountMinor: number;
  discountedSubtotalMinor: number;
  cleaningFeeMinor: number;
  taxesMinor: number;
  serviceFeeMinor: number;
  totalMinor: number;
  hasSeasonalRates: boolean;
  currencyCode: CurrencyCode;
}

export type StayQuoteResult =
  | { ok: true; quote: StayQuoteBreakdown }
  | {
      ok: false;
      errorCode: BookingValidationErrorCode;
      meta?: { minNights?: number; maxGuests?: number; maxNights?: number };
    };

export function validateSeasonalRates(rates: SeasonalRate[]): boolean {
  const sorted = [...rates].sort((a, b) => a.startDate.localeCompare(b.startDate));
  return sorted.every((r, i) => Boolean(r.label.trim()) && Boolean(parseIsoDateUtc(r.startDate)) && Boolean(parseIsoDateUtc(r.endDate)) && r.startDate <= r.endDate && Number.isSafeInteger(r.nightlyMinor) && r.nightlyMinor > 0 && (i === 0 || sorted[i-1].endDate < r.startDate));
}

export function activeOfferDiscount(property: Property, today = getTodayIsoInTimezone(property.timezone)): number {
  const offer = property.specialOffer;
  return offer && parseIsoDateUtc(offer.validUntil) && offer.validUntil >= today && Number.isFinite(offer.discountPercent) && offer.discountPercent > 0 && offer.discountPercent <= 60 ? offer.discountPercent : 0;
}

export function getNightlyRateForDate(property: Property, dateIso: string): number {
  const seasonal = property.seasonalRates ?? [];
  for (const rule of seasonal) {
    if (rule.startDate && rule.endDate && dateIso >= rule.startDate && dateIso <= rule.endDate) {
      return rule.nightlyMinor;
    }
  }
  return property.baseNightlyMinor;
}

export function getEffectiveNightlyMinor(property: Property, dateIso?: string): number {
  const base = dateIso ? getNightlyRateForDate(property, dateIso) : property.baseNightlyMinor;
  return Math.round(base * (1 - activeOfferDiscount(property) / 100));
}

export function calculateStayQuote(params: {
  property: Property;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  blockedDates: BlockedDate[];
  reservations: Reservation[];
  todayOverride?: string;
}): StayQuoteResult {
  const { property, checkIn, checkOut, adults, children, blockedDates, reservations, todayOverride } =
    params;

  if (!checkIn || !checkOut) {
    return { ok: false, errorCode: 'SELECT_DATES' };
  }

  const todayIso = todayOverride ?? getTodayIsoInTimezone(property.timezone);
  if (isPastDate(checkIn, todayIso)) {
    return { ok: false, errorCode: 'PAST_DATE' };
  }

  const nights = diffNights(checkIn, checkOut);
  if (nights <= 0) {
    return { ok: false, errorCode: 'CHECKOUT_BEFORE_IN' };
  }

  if (nights > MAX_STAY_NIGHTS) {
    return { ok: false, errorCode: 'MAX_STAY', meta: { maxNights: MAX_STAY_NIGHTS } };
  }

  if (nights < property.minStayNights) {
    return {
      ok: false,
      errorCode: 'MIN_STAY',
      meta: { minNights: property.minStayNights },
    };
  }

  const guestCount = adults + children;
  if (!Number.isInteger(adults) || !Number.isInteger(children) || adults < 1 || children < 0 || guestCount > property.maxGuests) {
    return {
      ok: false,
      errorCode: 'MAX_GUESTS',
      meta: { maxGuests: property.maxGuests },
    };
  }

  if (hasBlockedOverlap(property.id, checkIn, checkOut, blockedDates, reservations)) {
    return { ok: false, errorCode: 'DATES_UNAVAILABLE' };
  }

  const nightDates = eachNight(checkIn, checkOut);
  let baseSubtotalMinor = 0;
  let hasSeasonalRates = false;
  for (const d of nightDates) {
    const rate = getNightlyRateForDate(property, d);
    if (rate !== property.baseNightlyMinor) hasSeasonalRates = true;
    baseSubtotalMinor += rate;
  }

  const avgNightlyRateMinor = Math.round(baseSubtotalMinor / nights);
  const discountMinor = Math.round(baseSubtotalMinor * activeOfferDiscount(property, todayIso) / 100);
  const discountedSubtotalMinor = baseSubtotalMinor - discountMinor;
  const cleaningFeeMinor = property.cleaningFeeMinor;
  const taxesMinor = Math.round(discountedSubtotalMinor * PRICING_FEES.estimatedTaxRate);
  const serviceFeeMinor = Math.round(discountedSubtotalMinor * PRICING_FEES.serviceFeeRate);
  const totalMinor =
    discountedSubtotalMinor + cleaningFeeMinor + taxesMinor + serviceFeeMinor;

  return {
    ok: true,
    quote: {
      nights,
      nightlyRateMinor: avgNightlyRateMinor,
      baseSubtotalMinor,
      discountMinor,
      discountedSubtotalMinor,
      cleaningFeeMinor,
      taxesMinor,
      serviceFeeMinor,
      totalMinor,
      hasSeasonalRates,
      currencyCode: property.currencyCode,
    },
  };
}
