import type { BlockedDate, Property, Reservation, ReservationStatus, Review } from '@/data/types';
import { hasBlockedOverlap, eachNight, diffNights, MAX_STAY_NIGHTS } from './dates';
import { convertMinorUnits } from './currency';

export const ALLOWED_RESERVATION_TRANSITIONS: Record<
  ReservationStatus,
  ReservationStatus[]
> = {
  pending: ['accepted', 'declined', 'cancelled'],
  accepted: ['confirmed', 'completed', 'cancelled'],
  confirmed: ['completed', 'cancelled'],
  declined: [],
  completed: [],
  cancelled: [],
};

export function canTransitionReservationStatus(
  from: ReservationStatus,
  to: ReservationStatus
): boolean {
  return ALLOWED_RESERVATION_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canAcceptOrConfirmReservation(params: {
  reservation: Reservation;
  nextStatus: ReservationStatus;
  blockedDates: BlockedDate[];
  allReservations: Reservation[];
}): { ok: true } | { ok: false; reason: string } {
  const { reservation, nextStatus, blockedDates, allReservations } = params;
  if (!canTransitionReservationStatus(reservation.status, nextStatus)) {
    return {
      ok: false,
      reason: `Cannot transition reservation from ${reservation.status} to ${nextStatus}.`,
    };
  }
  if (nextStatus === 'accepted' || nextStatus === 'confirmed') {
    const nights = diffNights(reservation.checkIn, reservation.checkOut);
    if (nights <= 0 || nights > MAX_STAY_NIGHTS) return { ok: false, reason: 'Invalid reservation dates.' };
    const overlap = hasBlockedOverlap(
      reservation.propertyId,
      reservation.checkIn,
      reservation.checkOut,
      blockedDates,
      allReservations,
      reservation.id
    );
    if (overlap) {
      return {
        ok: false,
        reason: 'Selected nights overlap with a blocked date or another active reservation.',
      };
    }
  }
  return { ok: true };
}

export function isReservationEligibleForReview(
  reservation: Reservation,
  existingReviews: Review[],
  userEmail?: string,
  userId?: string
): boolean {
  if (reservation.status !== 'completed') return false;
  if (userEmail || userId) {
    const matchesGuest =
      reservation.guestId ? Boolean(userId && reservation.guestId === userId) : Boolean(userEmail && reservation.guestEmail.toLowerCase() === userEmail.toLowerCase());
    if (!matchesGuest) return false;
  }
  return !existingReviews.some(
    (rev) => rev.reservationId && rev.reservationId === reservation.id
  );
}

export function computePropertyRating(
  propertyId: string,
  reviews: Review[],
  fallbackRating: number,
  fallbackCount: number
): { rating: number; reviewCount: number } {
  const propReviews = reviews.filter((r) => r.propertyId === propertyId);
  if (propReviews.length === 0) {
    return { rating: fallbackRating, reviewCount: fallbackCount };
  }
  const sum = propReviews.reduce((acc, r) => acc + r.rating, 0);
  return {
    rating: Number((sum / propReviews.length).toFixed(2)),
    reviewCount: propReviews.length,
  };
}

export interface HostAnalytics {
  totalProperties: number;
  publishedProperties: number;
  pendingProperties: number;
  activeReservations: number;
  pendingRequests: number;
  upcomingCheckIns: number;
  upcomingCheckOuts: number;
  totalRevenueMinor: number; // Alias for total reservation value (pre-payout quote total)
  reservationValueMinor: number;
  collectedRevenueMinor: number; // Explicitly $0 since payments are inactive
  bookedNights: number;
  occupancyPercent: number;
  averageNightlyRateMinor: number;
  perProperty: Array<{
    propertyId: string;
    title: string;
    status: Property['status'];
    reservationsCount: number;
    nights: number;
    revenueMinor: number;
    occupancyPercent: number;
  }>;
}

export function computeHostAnalytics(
  hostId: string,
  properties: Property[],
  reservations: Reservation[],
  todayIso: string = new Date().toISOString().slice(0, 10)
): HostAnalytics {
  const hostProps = properties.filter((p) => p.hostId === hostId);
  const propIds = new Set(hostProps.map((p) => p.id));
  const hostReservations = reservations.filter((r) => propIds.has(r.propertyId));

  const valueStatuses: ReservationStatus[] = ['accepted', 'confirmed', 'completed'];
  const activeStatuses: ReservationStatus[] = ['pending', 'accepted', 'confirmed'];

  const monthPrefix = todayIso.slice(0, 7);
  const monthDays = new Date(Date.UTC(Number(todayIso.slice(0,4)), Number(todayIso.slice(5,7)), 0)).getUTCDate();
  const monthlyNights = (r: Reservation) => eachNight(r.checkIn, r.checkOut).filter((day) => day.startsWith(monthPrefix)).length;
  let reservationValueMinor = 0;
  let bookedNights = 0;
  let nightlyWeightedSum = 0;
  let activeReservations = 0;
  let pendingRequests = 0;
  let upcomingCheckIns = 0;
  let upcomingCheckOuts = 0;

  for (const r of hostReservations) {
    if (r.status === 'pending') pendingRequests += 1;
    if (activeStatuses.includes(r.status)) {
      activeReservations += 1;
      if (r.checkIn >= todayIso) upcomingCheckIns += 1;
      if (r.checkOut >= todayIso) upcomingCheckOuts += 1;
    }
    if (valueStatuses.includes(r.status)) {
      reservationValueMinor += convertMinorUnits(r.totalMinor - r.taxesMinor - r.serviceFeeMinor, r.currencyCode, 'USD');
      const count = monthlyNights(r);
      bookedNights += count;
      nightlyWeightedSum += convertMinorUnits(r.nightlyRateMinor, r.currencyCode, 'USD') * count;
    }
  }

  const publishedCount = hostProps.filter((p) => p.status === 'published').length;
  const pendingPropCount = hostProps.filter((p) => p.status === 'pending_review').length;
  const capacityNights = Math.max(1, hostProps.length * monthDays);
  const occupancyPercent = Math.min(100, Math.round((bookedNights / capacityNights) * 100));
  const averageNightlyRateMinor =
    bookedNights > 0
      ? Math.round(nightlyWeightedSum / bookedNights)
      : hostProps.length > 0
      ? Math.round(
          hostProps.reduce((sum, p) => sum + convertMinorUnits(p.baseNightlyMinor, p.currencyCode, 'USD'), 0) / hostProps.length
        )
      : 0;

  const perProperty = hostProps.map((p) => {
    const pRes = hostReservations.filter(
      (r) => r.propertyId === p.id && valueStatuses.includes(r.status)
    );
    const nights = pRes.reduce((acc, r) => acc + monthlyNights(r), 0);
    const revenueMinor = pRes.reduce(
      (acc, r) => acc + convertMinorUnits(r.totalMinor - r.taxesMinor - r.serviceFeeMinor, r.currencyCode, 'USD'),
      0
    );
    return {
      propertyId: p.id,
      title: p.title,
      status: p.status,
      reservationsCount: pRes.length,
      nights,
      revenueMinor,
      occupancyPercent: Math.min(100, Math.round((nights / monthDays) * 100)),
    };
  });

  return {
    totalProperties: hostProps.length,
    publishedProperties: publishedCount,
    pendingProperties: pendingPropCount,
    activeReservations,
    pendingRequests,
    upcomingCheckIns,
    upcomingCheckOuts,
    totalRevenueMinor: reservationValueMinor,
    reservationValueMinor,
    collectedRevenueMinor: 0,
    bookedNights,
    occupancyPercent,
    averageNightlyRateMinor,
    perProperty,
  };
}
