import test from 'node:test';
import {parseTripSelection,stayHref} from './trip-selection';
import {buildHostReport,monthWindow,nativeAmount,reservationCsv,safeCsv} from './host-report';
import assert from 'node:assert/strict';
import { SEED_PROPERTIES } from '../data/properties';
import { SEED_RESERVATIONS } from '../data/reservations';
import { SEED_REVIEWS } from '../data/reviews';
import type { Property, Reservation, Review } from '../data/types';
import { DEFAULT_FILTER_STATE, filterProperties, sortProperties } from './filters';
import { requiresReReviewOnMaterialEdit } from './lifecycle';
import { movePhoto, removePhotoAt, setCoverPhoto } from './photos';
import { calculateStayQuote, getNightlyRateForDate } from './pricing';
import {
  canAcceptOrConfirmReservation,
  computeHostAnalytics,
  computePropertyRating,
  isReservationEligibleForReview,
} from './reservations';

test('seasonal nightly pricing adjusts mixed regular and seasonal nights', () => {
  const baseProp: Property = {
    ...SEED_PROPERTIES[0],
    baseNightlyMinor: 10000,
    specialOffer: undefined,
    seasonalRates: [
      {
        id: 'sr-summer',
        label: 'Peak Summer',
        startDate: '2027-07-10',
        endDate: '2027-07-15',
        nightlyMinor: 15000,
      },
    ],
  };

  assert.equal(getNightlyRateForDate(baseProp, '2027-07-09'), 10000);
  assert.equal(getNightlyRateForDate(baseProp, '2027-07-10'), 15000);
  assert.equal(getNightlyRateForDate(baseProp, '2027-07-15'), 15000);

  // 2 regular nights (July 8, 9 = 20000) + 2 seasonal nights (July 10, 11 = 30000) = 50000
  const quoteRes = calculateStayQuote({
    property: baseProp,
    checkIn: '2027-07-08',
    checkOut: '2027-07-12',
    adults: 2,
    children: 0,
    blockedDates: [],
    reservations: [],
    todayOverride: '2027-07-01',
  });
  assert.equal(quoteRes.ok, true);
  if (quoteRes.ok) {
    assert.equal(quoteRes.quote.nights, 4);
    assert.equal(quoteRes.quote.baseSubtotalMinor, 50000);
    assert.equal(quoteRes.quote.nightlyRateMinor, 12500);
  }
});

test('canAcceptOrConfirmReservation blocks overlapping accepted reservations while excluding self', () => {
  const confirmed: Reservation = {
    ...SEED_RESERVATIONS[0],
    id: 'res-confirmed-1',
    propertyId: 'prop-1',
    checkIn: '2027-08-10',
    checkOut: '2027-08-14',
    status: 'confirmed',
  };
  const overlappingPending: Reservation = {
    ...SEED_RESERVATIONS[0],
    id: 'res-pending-overlap',
    propertyId: 'prop-1',
    checkIn: '2027-08-12',
    checkOut: '2027-08-16',
    status: 'pending',
  };
  const clearPending: Reservation = {
    ...SEED_RESERVATIONS[0],
    id: 'res-pending-clear',
    propertyId: 'prop-1',
    checkIn: '2027-08-20',
    checkOut: '2027-08-23',
    status: 'pending',
  };

  const blockedCheck = canAcceptOrConfirmReservation({
    reservation: overlappingPending,
    nextStatus: 'accepted',
    blockedDates: [],
    allReservations: [confirmed, overlappingPending],
  });
  assert.equal(blockedCheck.ok, false);

  const clearCheck = canAcceptOrConfirmReservation({
    reservation: clearPending,
    nextStatus: 'accepted',
    blockedDates: [],
    allReservations: [confirmed, clearPending],
  });
  assert.equal(clearCheck.ok, true);
});

test('review eligibility and dynamic property rating computation', () => {
  const completedRes = SEED_RESERVATIONS.find((r) => r.status === 'completed');
  assert.ok(completedRes, 'Seed dataset should include a completed reservation');

  const eligibleBefore = isReservationEligibleForReview(
    completedRes,
    SEED_REVIEWS,
    completedRes.guestEmail,
    completedRes.guestId
  );
  assert.equal(eligibleBefore, true);

  const newReview: Review = {
    id: 'rev-test-1',
    propertyId: completedRes.propertyId,
    reservationId: completedRes.id,
    userId: completedRes.guestId,
    authorName: completedRes.guestName,
    authorLocation: 'Tunis, Tunisia',
    rating: 5,
    date: '2026-12-13',
    comment: 'Exceptional stay with clean architecture and responsive hosting.',
  };

  const eligibleAfter = isReservationEligibleForReview(
    completedRes,
    [newReview, ...SEED_REVIEWS],
    completedRes.guestEmail,
    completedRes.guestId
  );
  assert.equal(eligibleAfter, false);

  const ratingStats = computePropertyRating(
    completedRes.propertyId,
    [newReview, ...SEED_REVIEWS],
    4.5,
    1
  );
  assert.ok(ratingStats.reviewCount >= 1);
  assert.ok(ratingStats.rating > 0 && ratingStats.rating <= 5);
});

test('computeHostAnalytics reports $0 collected revenue honestly alongside reservation quote value', () => {
  const analytics = computeHostAnalytics('host-4', SEED_PROPERTIES, SEED_RESERVATIONS);
  assert.equal(analytics.collectedRevenueMinor, 0);
  assert.ok(analytics.pendingRequests >= 1);
  const host1Analytics = computeHostAnalytics('host-1', SEED_PROPERTIES, SEED_RESERVATIONS);
  assert.equal(host1Analytics.collectedRevenueMinor, 0);
  assert.ok(host1Analytics.reservationValueMinor > 0);
  assert.equal(host1Analytics.totalRevenueMinor, host1Analytics.reservationValueMinor);
});

test('photo ordering helpers move, promote cover, and remove items cleanly', () => {
  const list = ['a.jpg', 'b.jpg', 'c.jpg'];
  assert.deepEqual(movePhoto(list, 1, 0), ['b.jpg', 'a.jpg', 'c.jpg']);
  assert.deepEqual(setCoverPhoto(list, 2), ['c.jpg', 'a.jpg', 'b.jpg']);
  assert.deepEqual(removePhotoAt(list, 1), ['a.jpg', 'c.jpg']);
});

test('material edits to published properties require re-review', () => {
  const changed = requiresReReviewOnMaterialEdit(
    'published',
    { title: 'Villa A', categorySlug: 'villa', cityName: 'Tunis', countryName: 'Tunisia', maxGuests: 4 },
    { title: 'Villa B', categorySlug: 'villa', cityName: 'Tunis', countryName: 'Tunisia', maxGuests: 4 }
  );
  assert.equal(changed, true);

  const minorOnly = requiresReReviewOnMaterialEdit(
    'published',
    { title: 'Villa A', categorySlug: 'villa', cityName: 'Tunis', countryName: 'Tunisia', maxGuests: 4 },
    { title: 'Villa A', categorySlug: 'villa', cityName: 'Tunis', countryName: 'Tunisia', maxGuests: 4 }
  );
  assert.equal(minorOnly, false);
});


test('quotes reject overlong stays and invalid guest counts before calculating prices', () => {
  const property = SEED_PROPERTIES[0];
  const input = { property, checkIn: '2027-01-01', checkOut: '2028-01-02', adults: 2, children: 0, blockedDates: [], reservations: [], todayOverride: '2026-12-01' };
  const result = calculateStayQuote(input);
  assert.equal(result.ok, false);
  if (!result.ok) assert.equal(result.errorCode, 'MAX_STAY');
  const invalid = calculateStayQuote({ ...input, checkOut: '2027-01-04', adults: 2, children: -1 });
  assert.equal(invalid.ok, false);
  const boundary = calculateStayQuote({ ...input, checkOut: '2028-01-01' });
  assert.equal(boundary.ok, true);
  if (boundary.ok) assert.ok(boundary.quote.baseSubtotalMinor > 0);
});

test('destination suggestions and mixed currency pricing match correctly', () => {
  const p = { ...SEED_PROPERTIES[0], specialOffer: undefined, baseNightlyMinor: 10000, currencyCode: 'USD' as const };
  const eur = { ...p, id: 'mixed-currency', baseNightlyMinor: 10000, currencyCode: 'EUR' as const };
  assert.equal(filterProperties([p], { ...DEFAULT_FILTER_STATE, destination: p.city + ', ' + p.country }).length, 1);
  assert.equal(filterProperties([p], { ...DEFAULT_FILTER_STATE, destination: p.city + ', Invalid country' }).length, 0);
  assert.deepEqual(sortProperties([eur, p], 'price_asc').map(x => x.id), [p.id, eur.id]);
  assert.deepEqual(filterProperties([p, eur], { ...DEFAULT_FILTER_STATE, maxPriceUsd: 105 }).map(x => x.id), [p.id]);
});


test('local account collections and identity checks do not leak between profiles', async () => {
  const { getLocalCollection, matchesGuest, sameGuest, mayTransitionLocalReservation } = await import('./local-access');
  const a = { id: 'a', email: 'a@example.com', name: 'A', role: 'traveler' as const, preferredLocale: 'en' as const, preferredCurrency: 'USD' as const, isDemoAccount: false };
  const b = { ...a, id: 'b', email: 'b@example.com' };
  const collections = { 'account:a': { favorites: ['stay-a'], savedSearches: [], recentlyViewed: [] } };
  assert.deepEqual(getLocalCollection(collections, b).favorites, []);
  assert.deepEqual(getLocalCollection(collections, a).favorites, ['stay-a']);
  assert.equal(matchesGuest({ guestId: 'b', guestEmail: a.email }, a), false);
  assert.equal(sameGuest({}, {}), false);
  const booking = { ...SEED_RESERVATIONS[0], guestId: a.id, guestEmail: a.email, checkIn: '2027-08-01', checkOut: '2027-08-05' };
  assert.equal(mayTransitionLocalReservation(booking, 'cancelled', b, '2027-07-01'), false);
  assert.equal(mayTransitionLocalReservation(booking, 'cancelled', a, '2027-07-01'), true);
  assert.equal(mayTransitionLocalReservation(booking, 'completed', { ...a, hostId: booking.hostId }, '2027-07-01'), false);
});

test('seasonal dates cannot overlap and expired offers do not discount bookings', async () => {
  const { validateSeasonalRates, activeOfferDiscount } = await import('./pricing');
  const rate = { id: 'r', label: 'Peak', startDate: '2027-01-01', endDate: '2027-01-05', nightlyMinor: 12000 };
  assert.equal(validateSeasonalRates([rate, {...rate, id: 'r2', startDate: '2027-01-05', endDate: '2027-01-10'}]), false);
  assert.equal(validateSeasonalRates([rate, {...rate, id: 'r2', startDate: '2027-01-06', endDate: '2027-01-10'}]), true);
  assert.equal(activeOfferDiscount({...SEED_PROPERTIES[0], specialOffer: { label: 'Expired', discountPercent: 30, validUntil: '2026-01-01' }}, '2027-01-01'), 0);
});


test('search rejects invalid URL enum values and fractional counts, and normalizes destination accents', async () => {
  const { searchParamsToFilterState, getDestinationSuggestions } = await import('./filters');
  const parsed = searchParamsToFilterState(new URLSearchParams('category=bad&sort=bad&experience=bad&adults=2.5&amenities=wifi,wifi,bad'));
  assert.equal(parsed.category, 'all');
  assert.equal(parsed.sort, 'recommended');
  assert.equal(parsed.experience, '');
  assert.equal(parsed.adults, 1);
  assert.deepEqual(parsed.amenities, ['wifi']);
  const property = { ...SEED_PROPERTIES[0], city: 'São Paulo', country: 'Brazil' };
  assert.equal(filterProperties([property], {...DEFAULT_FILTER_STATE, destination: 'Sao Paulo, Brazil'}).length, 1);
  assert.equal(getDestinationSuggestions([property], 'Sao Paulo, Brazil').length, 1);
});

test('half-open availability checks protect long existing stays and reject malformed reservation dates', async () => {
  const { hasBlockedOverlap } = await import('./dates');
  const reservation = { ...SEED_RESERVATIONS[0], status: 'accepted' as const, checkIn: '2027-01-01', checkOut: '2028-03-01' };
  assert.equal(hasBlockedOverlap(reservation.propertyId, '2027-12-01', '2027-12-05', [], [reservation]), true);
  assert.equal(hasBlockedOverlap(reservation.propertyId, '2028-03-01', '2028-03-05', [], [reservation]), false);
  assert.equal(canAcceptOrConfirmReservation({ reservation: {...reservation, status:'pending', checkIn:'2027-03-05', checkOut:'2027-03-01'}, nextStatus:'accepted', blockedDates:[], allReservations:[] }).ok, false);
});


test('listing submission checks drafts, unsafe photo schemes and real timezones', async () => {
 const { listingSubmissionError, isListingPhoto, isValidTimezone } = await import('./schemas');
 assert.ok(listingSubmissionError({...SEED_PROPERTIES[0], description:''}));
 assert.ok(listingSubmissionError({...SEED_PROPERTIES[0], timezone:'Unknown/City'}));
 assert.equal(isValidTimezone('Europe/Paris'),true);
 assert.equal(isListingPhoto('javascript:alert(1)'),false);
 assert.equal(isListingPhoto('https://example.com/photo.jpg'),true);
 assert.equal(isListingPhoto('/images/stays/chalet.jpg'),true);
});

test('host reports isolate ownership, clip month nights, keep native currencies and sanitize exports',()=>{
 const prop={...SEED_PROPERTIES[0],id:'report-home',hostId:'report-host',status:'published' as const};
 const base={...SEED_RESERVATIONS[0],propertyId:prop.id,hostId:prop.hostId,status:'confirmed' as const,checkIn:'2027-01-30',checkOut:'2027-02-03',totalMinor:40000,taxesMinor:1000,serviceFeeMinor:2000,nightlyRateMinor:10000,currencyCode:'USD' as const};
 const second={...base,id:'second',checkIn:'2027-02-05',checkOut:'2027-02-07',currencyCode:'EUR' as const,totalMinor:24000};
 const report=buildHostReport(prop.hostId,[prop],[base,second,{...base,id:'foreign',hostId:'different-host'},{...base,id:'pending',status:'pending'}],'2027-02');
 assert.ok(report);assert.equal(report.booked,4);assert.equal(report.capacity,28);assert.equal(report.occupancy,14);assert.equal(report.rows[0].arrivals,1);assert.equal(report.currencies.length,2);assert.equal(report.currencies.find(r=>r.currency==='USD')?.quoteMinor,0);assert.equal(report.currencies.find(r=>r.currency==='EUR')?.quoteMinor,21000);assert.equal(monthWindow('2028-02')?.days,29);assert.equal(monthWindow('2027-13'),null);assert.equal(nativeAmount(12345,'TND'),'12.345');assert.ok(safeCsv([['=HYPERLINK("x")']]).startsWith('"\'=HYPERLINK'));assert.ok(!reservationCsv([{...base,guestEmail:'private@example.test'}]).includes('private@example.test'));
});

test('trip selection carries valid dates and guests while rejecting malformed URL values',()=>{const trip=parseTripSelection({checkIn:'2027-02-01',checkOut:'2027-02-05',adults:'2',children:'1',infants:'0'});assert.equal(trip.checkIn,'2027-02-01');assert.equal(trip.children,1);assert.equal(stayHref('garden-villa',trip),'/stays/garden-villa?checkIn=2027-02-01&checkOut=2027-02-05&adults=2&children=1&infants=0');const bad=parseTripSelection({checkIn:'2027-02-30',checkOut:'2027-03-05',adults:'-2',children:['1','2'],infants:'999'});assert.equal(bad.checkIn,'');assert.equal(bad.adults,2);assert.equal(bad.children,0);assert.equal(bad.infants,0);});


import { readOrderedPages } from './repositories/supabase-repository';
import { nativeMoney } from './host-report';

test('ordered REST pagination reads beyond the default cap and rejects partial failures', async () => {
  const data=Array.from({length:1201},(_,i)=>i);
  const result=await readOrderedPages(async (from,to)=>({data:data.slice(from,to+1),error:null}),200);
  assert.deepEqual(result.data,data);
  const failure=await readOrderedPages(async (from,to)=>from===200?{data:null,error:{code:'FAIL',message:'test'}}:{data:data.slice(from,to+1),error:null},200);
  assert.equal(failure.data,null);
  assert.equal(failure.error?.code,'FAIL');
});

test('native currency report formatting respects French and Arabic locale',()=>{
  assert.equal(nativeMoney(12345,'EUR','fr'),new Intl.NumberFormat('fr-TN',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2}).format(123.45));
  assert.equal(nativeMoney(12345,'EUR','ar'),new Intl.NumberFormat('ar-TN',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:2}).format(123.45));
});


import {isTunisiaStay, marketProperties, TUNISIA_DESTINATIONS} from '../config/tunisia-market';
test('Tunisia market never exposes foreign fixture properties',()=>{
 const local=marketProperties(SEED_PROPERTIES);
 assert.equal(local.length,8);
 assert.ok(local.every(isTunisiaStay));
 assert.equal(isTunisiaStay({...local[0],country:'France'}),false);
 assert.equal(isTunisiaStay({...local[0],timezone:'Europe/Paris'}),false);
 assert.equal(TUNISIA_DESTINATIONS.length,15);
});

import { getDestinationSuggestions, filterProperties as filterLocal, DEFAULT_FILTER_STATE as LOCAL_FILTERS } from './filters';
test('local destination suggestions work without inventory and Arabic aliases match local stays',()=>{
 const empty=getDestinationSuggestions([], 'جربة');
 assert.equal(empty[0]?.city,'Djerba');assert.equal(empty[0]?.count,0);
 const local=marketProperties(SEED_PROPERTIES);
 assert.ok(filterLocal(local,{...LOCAL_FILTERS,destination:'عين دراهم'}).length>0);
 assert.ok(filterLocal(local,{...LOCAL_FILTERS,destination:'Aïn Draham'}).length>0);
 assert.equal(filterLocal(local,{...LOCAL_FILTERS,destination:'Bali'}).length,0);
});

import {majorToMinor,minorToMajor} from './currency';
test('native millime entry roundtrips without FX conversion',()=>{
 assert.equal(majorToMinor(150.501,'TND'),150501);
 assert.equal(minorToMajor(150501,'TND'),150.501);
 assert.throws(()=>majorToMinor(-1,'TND'));
});

import { PILOT_REVIEW_CHECKS,pilotReviewReason } from './property-review';
import { buildBusyCalendar } from './ical-export';
test('pilot review requires every attestation',()=>{
 const ids=PILOT_REVIEW_CHECKS.map(c=>c.id);
 assert.equal(pilotReviewReason(ids.slice(0,-1)),null);
 assert.match(pilotReviewReason(ids)??'',/Not a verified-property certification/);
});
test('iCal groups contiguous days, excludes invalid dates and emits only busy events',()=>{
 const result=buildBusyCalendar('test-property',['2027-01-02','2027-01-01','2027-01-02','2027-01-05','bad'],'2027-01-01','2027-01-06',new Date('2026-12-14T10:00:00Z'));
 assert.equal((result.match(/BEGIN:VEVENT/g)??[]).length,2);
 assert.ok(result.includes('DTSTART;VALUE=DATE:20270101\r\nDTEND;VALUE=DATE:20270103'));
 assert.ok(result.includes('SUMMARY:Unavailable'));
 assert.ok(!result.includes('ATTENDEE'));
});

import {rankDiscovery,validateDiscoveryDates} from './server-discovery';
test('connected ranking shares local filter semantics and rejects dates beyond calendar horizon',()=>{
 const filter={...LOCAL_FILTERS,destination:'عين دراهم',sort:'price_asc' as const};
 const local=marketProperties(SEED_PROPERTIES);
 assert.deepEqual(rankDiscovery(local,filter,[],true).map(p=>p.id),sortProperties(filterLocal(local,filter),filter.sort).map(p=>p.id));
 assert.equal(validateDiscoveryDates({...filter,checkIn:'2027-12-15',checkOut:'2027-12-16'},'2026-12-14'),false);
});

import {parseCalendarSnapshot} from './ical-import';
test('iCal snapshot merges dates, clips horizon and never accepts recurring or empty snapshots',()=>{
 const wrap=(body:string)=>'BEGIN:VCALENDAR\r\nVERSION:2.0\r\n'+body+'\r\nEND:VCALENDAR';
 const event=(a:string,b:string)=>'BEGIN:VEVENT\r\nDTSTART;VALUE=DATE:'+a+'\r\nDTEND;VALUE=DATE:'+b+'\r\nEND:VEVENT';
 const input=wrap(event('20270101','20270104')+'\r\n'+event('20270103','20270106'));
 assert.deepEqual(parseCalendarSnapshot(input,'2027-01-02'),[{start:'2027-01-02',end:'2027-01-06'}]);
 assert.throws(()=>parseCalendarSnapshot(input.replace('END:VEVENT','RRULE:FREQ=DAILY\r\nEND:VEVENT'),'2027-01-02'));
 assert.throws(()=>parseCalendarSnapshot(wrap(event('20260101','20260102')),'2027-01-02'));
 assert.throws(()=>parseCalendarSnapshot(input.replace('20270101','20270230'),'2027-01-02'));
});

import {parseRemoteCalendarUrl,isPublicIPv4} from './remote-calendar-policy';
test('remote calendar allowlist rejects SSRF and credential tricks',()=>{
 assert.equal(parseRemoteCalendarUrl('https://www.airbnb.com/calendar/ical/123456.ics?s=example123').hostname,'www.airbnb.com');
 assert.equal(parseRemoteCalendarUrl('https://ical.booking.com/v1/export?key=example123').hostname,'ical.booking.com');
 for(const bad of ['https://127.0.0.1/','http://www.airbnb.com/calendar/ical/123.ics?s=example123','https://www.airbnb.com.evil.test/calendar/ical/123.ics?s=example123','https://user@www.airbnb.com/calendar/ical/123.ics?s=example123','https://www.airbnb.com:8443/calendar/ical/123.ics?s=example123','https://www.airbnb.com/calendar/ical/123.ics?s=example123&redirect=evil','https://ical.booking.com/v1/export?key=example123&key=example456'])assert.throws(()=>parseRemoteCalendarUrl(bad));
 for(const ip of ['127.0.0.1','10.2.3.4','172.16.0.1','192.168.1.2','169.254.169.254','100.64.0.1','192.0.2.1','198.51.100.1','203.0.113.1','224.1.1.1','::1'])assert.equal(isPublicIPv4(ip),false);
 assert.equal(isPublicIPv4('8.8.8.8'),true);
});

import {encryptCalendarUrl,decryptCalendarUrl} from './calendar-job-crypto';
test('calendar credentials are encrypted and bound to property',()=>{
 const key='a'.repeat(64),url='https://www.airbnb.com/calendar/ical/12345.ics?s=example123';
 const encrypted=encryptCalendarUrl(url,'property-a',key);
 assert.ok(!encrypted.includes('example123'));
 assert.equal(decryptCalendarUrl(encrypted,'property-a',key),url);
 assert.throws(()=>decryptCalendarUrl(encrypted,'property-b',key));
 assert.throws(()=>decryptCalendarUrl(encrypted,'property-a','b'.repeat(64)));
});
