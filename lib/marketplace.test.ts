import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_PROPERTIES } from '../data/properties';
import { SEED_RESERVATIONS, SEED_BLOCKED_DATES } from '../data/reservations';
import { calculateStayQuote } from './pricing';
import { convertMinorUnits, formatMoney } from './currency';
import { diffNights, hasBlockedOverlap } from './dates';
import {
  DEFAULT_FILTER_STATE,
  filterProperties,
  sortProperties,
  searchParamsToFilterState,
  filterStateToSearchParams,
} from './filters';
import { canTransitionReservationStatus, computeHostAnalytics } from './reservations';
import { onboardingStepSchemas } from './schemas';

test('seed dataset contains 48 properties across target statuses', () => {
  assert.equal(SEED_PROPERTIES.length, 48);
  const published = SEED_PROPERTIES.filter((p) => p.status === 'published');
  const pending = SEED_PROPERTIES.filter((p) => p.status === 'pending_review');
  assert.equal(published.length, 44);
  assert.equal(pending.length, 2);
});

test('pricing quote calculates nights x nightly + cleaning + taxes + service fee accurately', () => {
  const prop = SEED_PROPERTIES[0]; // $165/night = 16500 minor, minStay 2, maxGuests 6
  const res = calculateStayQuote({
    property: prop,
    checkIn: '2027-05-10',
    checkOut: '2027-05-13',
    adults: 2,
    children: 0,
    blockedDates: [],
    reservations: [],
    todayOverride: '2027-05-01',
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.quote.nights, 3);
    assert.equal(res.quote.baseSubtotalMinor, 49500);
    assert.equal(res.quote.discountMinor, 0);
    assert.equal(res.quote.cleaningFeeMinor, prop.cleaningFeeMinor);
    assert.equal(res.quote.taxesMinor, Math.round(49500 * 0.08));
    assert.equal(res.quote.serviceFeeMinor, Math.round(49500 * 0.1));
    assert.equal(
      res.quote.totalMinor,
      49500 + prop.cleaningFeeMinor + res.quote.taxesMinor + res.quote.serviceFeeMinor
    );
  }
});

test('pricing quote rejects past dates, min stay violations, max guest violations, and blocked dates', () => {
  const prop = SEED_PROPERTIES[0]; // minStay 2, maxGuests 6
  const past = calculateStayQuote({
    property: prop,
    checkIn: '2026-01-01',
    checkOut: '2026-01-04',
    adults: 2,
    children: 0,
    blockedDates: [],
    reservations: [],
    todayOverride: '2026-12-13',
  });
  assert.equal(past.ok, false);
  if (!past.ok) assert.equal(past.errorCode, 'PAST_DATE');

  const minStay = calculateStayQuote({
    property: prop,
    checkIn: '2027-05-10',
    checkOut: '2027-05-11',
    adults: 2,
    children: 0,
    blockedDates: [],
    reservations: [],
    todayOverride: '2027-05-01',
  });
  assert.equal(minStay.ok, false);
  if (!minStay.ok) assert.equal(minStay.errorCode, 'MIN_STAY');

  const tooMany = calculateStayQuote({
    property: prop,
    checkIn: '2027-05-10',
    checkOut: '2027-05-14',
    adults: 5,
    children: 3,
    blockedDates: [],
    reservations: [],
    todayOverride: '2027-05-01',
  });
  assert.equal(tooMany.ok, false);
  if (!tooMany.ok) assert.equal(tooMany.errorCode, 'MAX_GUESTS');

  const blocked = calculateStayQuote({
    property: prop,
    checkIn: '2027-05-10',
    checkOut: '2027-05-14',
    adults: 2,
    children: 0,
    blockedDates: [{ id: 'b1', propertyId: prop.id, date: '2027-05-12', reason: 'Owner' }],
    reservations: [],
    todayOverride: '2027-05-01',
  });
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.errorCode, 'DATES_UNAVAILABLE');
});

test('dates and overlap helpers prevent double booking', () => {
  assert.equal(diffNights('2027-06-01', '2027-06-05'), 4);
  const existing = SEED_RESERVATIONS[0];
  assert.equal(
    hasBlockedOverlap(
      existing.propertyId,
      existing.checkIn,
      existing.checkOut,
      SEED_BLOCKED_DATES,
      SEED_RESERVATIONS
    ),
    true
  );
});

test('currency conversion and formatting work across USD, EUR, and TND', () => {
  const eurMinor = convertMinorUnits(10000, 'USD', 'EUR');
  assert.equal(eurMinor, 9200);
  const formatted = formatMoney(10000, 'USD', 'en');
  assert.ok(formatted.includes('100'));
  const formattedTnd = formatMoney(10000, 'TND', 'fr');
  assert.ok(formattedTnd.length > 0);
});

test('filters and sorting narrow results and round-trip URL params', () => {
  const state = {
    ...DEFAULT_FILTER_STATE,
    destination: 'Ain Draham',
    category: 'chalet' as const,
    sort: 'price_asc' as const,
  };
  const qs = filterStateToSearchParams(state);
  const parsed = searchParamsToFilterState(new URLSearchParams(qs));
  assert.equal(parsed.destination, 'Ain Draham');
  assert.equal(parsed.category, 'chalet');
  assert.equal(parsed.sort, 'price_asc');

  const results = sortProperties(filterProperties(SEED_PROPERTIES, parsed), parsed.sort);
  assert.ok(results.length >= 2);
  assert.ok(results.every((p) => p.city === 'Ain Draham' && p.category === 'chalet'));
  assert.ok(results[0].baseNightlyMinor <= results[1].baseNightlyMinor);
});

test('reservation status state machine enforces valid transitions and host analytics computes metrics', () => {
  assert.equal(canTransitionReservationStatus('pending', 'accepted'), true);
  assert.equal(canTransitionReservationStatus('pending', 'completed'), false);
  assert.equal(canTransitionReservationStatus('accepted', 'confirmed'), true);
  assert.equal(canTransitionReservationStatus('cancelled', 'confirmed'), false);

  const analytics = computeHostAnalytics('host-1', SEED_PROPERTIES, SEED_RESERVATIONS);
  assert.ok(analytics.totalProperties >= 4);
  assert.ok(analytics.totalRevenueMinor > 0);
});

test('host onboarding zod schemas validate each step strictly', () => {
  const invalidTitle = onboardingStepSchemas[2].safeParse({
    title: 'Hi',
    bedrooms: 2,
    beds: 2,
    bathrooms: 1,
  });
  assert.equal(invalidTitle.success, false);

  const validPricing = onboardingStepSchemas[7].safeParse({
    nightlyUsd: 120,
    cleaningFeeUsd: 40,
  });
  assert.equal(validPricing.success, true);
});


test('TND conversion uses millimes without truncating the third decimal',()=>{
  assert.equal(convertMinorUnits(10000,'USD','TND'),312000);
  assert.equal(convertMinorUnits(312000,'TND','USD'),10000);
  const parts=new Intl.NumberFormat('fr-TN',{style:'currency',currency:'TND',minimumFractionDigits:3,maximumFractionDigits:3}).format(1.001);
  assert.equal(formatMoney(1001,'TND','fr','TND'),parts);
});
