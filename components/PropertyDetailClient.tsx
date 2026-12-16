'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BedDouble,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  Share2,
  ShieldAlert,
  Star,
  Users,
  Wifi,
  X,
} from 'lucide-react';
import { AMENITIES } from '@/config/platform';
import type { Property, Reservation } from '@/data/types';
import { useApp } from '@/i18n/context';
import { nativeMoney } from '@/lib/host-report';
import { getTodayIsoInTimezone, getUnavailableNightsSet } from '@/lib/dates';
import { calculateStayQuote, getEffectiveNightlyMinor } from '@/lib/pricing';
import { isReservationEligibleForReview } from '@/lib/reservations';
import { bookingRequestSchema, reviewSubmissionSchema } from '@/lib/schemas';
import { PropertyCard } from './PropertyCard';
import { canUseNextImage, StayImage } from './StayImage';
import {stayHref,type TripSelection} from '@/lib/trip-selection';

const DynamicPropertyMap = dynamic(
  () => import('./PropertyMap').then((mod) => mod.PropertyMap),
  { ssr: false }
);

function buildCalendarMonthDays(year: number, monthIndex: number) {
  const firstDay = new Date(Date.UTC(year, monthIndex, 1));
  const startWeekday = firstDay.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const cells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < startWeekday; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const iso = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ iso, day: d });
  }
  return cells;
}

export function PropertyDetailClient({ slug,initialTrip }: { slug: string;initialTrip?:TripSelection }) {
  const {
    appMode,
    hydrated,
    connectedError,
    t,
    publishedProperties,
    platformSettings,
    hosts,
    reviews,
    blockedDates,
    reservations,
    formatPrice,
    locale,
    currency,
    isFavorite,
    toggleFavorite,
    recordPropertyView,
    user,
    addDemoReservation,
    addReview,
    reportReview,
    sendMessage,
    pushToast,
  } = useApp();

  const property: Property | undefined = useMemo(
    () => publishedProperties.find((p) => p.slug === slug),
    [publishedProperties, slug]
  );

  useEffect(() => {
    if (property?.id) {
      recordPropertyView(property.id);
    }
  }, [property?.id, recordPropertyView]);

  const host = useMemo(
    () => hosts.find((h) => h.id === property?.hostId) ?? null,
    [hosts, property?.hostId]
  );

  const propReviews = useMemo(
    () => (property ? reviews.filter((r) => r.propertyId === property.id) : []),
    [reviews, property]
  );

  const eligibleReviewReservation = useMemo(() => {
    if (!property || !user) return null;
    return (
      reservations.find(
        (r) =>
          r.propertyId === property.id &&
          isReservationEligibleForReview(r, reviews, user.email, user.id)
      ) ?? null
    );
  }, [property, reservations, reviews, user]);

  const similarStays = useMemo(() => {
    if (!property) return [];
    return publishedProperties
      .filter(
        (p) =>
          p.status === 'published' &&
          p.id !== property.id &&
          (p.city === property.city || p.category === property.category)
      )
      .slice(0, 4);
  }, [publishedProperties, property]);

  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const [checkIn, setCheckIn] = useState(initialTrip?.checkIn ?? '');
  const [checkOut, setCheckOut] = useState(initialTrip?.checkOut ?? '');
  const [adults, setAdults] = useState(initialTrip?.adults ?? 2);
  const [children, setChildren] = useState(initialTrip?.children ?? 0);
  const [infants, setInfants] = useState(initialTrip?.infants ?? 0);
  const [guestNameInput, setGuestNameInput] = useState<string | null>(null);
  const [messageToHost, setMessageToHost] = useState('');
  const [formError, setFormError] = useState('');
  const [bookingBusy,setBookingBusy]=useState(false);
  const bookingAttempt=useRef<{fingerprint:string;key:string}|null>(null);
  const [confirmedReservation, setConfirmedReservation] = useState<Reservation | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [contactHostOpen, setContactHostOpen] = useState(false);
  const [hostMsgText, setHostMsgText] = useState('');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewLocation, setReviewLocation] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  const [calMonthOffset, setCalMonthOffset] = useState(0);

  const guestName = guestNameInput ?? user?.name ?? '';
  const guestEmail = user?.email ?? '';

  useEffect(() => {
    if (!lightboxOpen || !property) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight')
        setLightboxIdx((i) => (i + 1) % property.images.length);
      if (e.key === 'ArrowLeft')
        setLightboxIdx((i) => (i === 0 ? property.images.length - 1 : i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxOpen, property]);

  const unavailableSet = useMemo(() => {
    if (!property) return new Set<string>();
    return getUnavailableNightsSet(property.id, blockedDates, reservations);
  }, [property, blockedDates, reservations]);

  const todayIso = useMemo(
    () => getTodayIsoInTimezone(property?.timezone ?? 'UTC'),
    [property?.timezone]
  );

  const quoteResult = useMemo(() => {
    if (!property) return null;
    if (!checkIn && !checkOut) return null;
    return calculateStayQuote({
      property,
      checkIn,
      checkOut,
      adults,
      children,
      blockedDates,
      reservations,
    });
  }, [property, checkIn, checkOut, adults, children, blockedDates, reservations]);

  if(!hydrated) return <div role="status" className="max-w-[1440px] mx-auto px-4 py-20 text-center text-sm text-wh-muted">{t('navExplore')}…</div>;
  if (!property) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-20 text-center space-y-4">
        <h1 className="font-serif-display text-4xl font-semibold text-wh-navy">
          Stay not found
        </h1>
        <p className="text-sm text-wh-muted">
          {connectedError && appMode==='connected'?connectedError:'This property may have been removed or is not yet published.'}
        </p>
        <Link
          href="/search"
          className="inline-flex px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold"
        >
          {t('navExplore')}
        </Link>
      </div>
    );
  }

  const fav = isFavorite(property.id);
  const effectiveNightly = getEffectiveNightlyMinor(property);
  const gallery =
    property.images.length >= 5
      ? property.images.slice(0, 5)
      : [...property.images, ...property.images, ...property.images].slice(0, 5);

  const getValidationMessage = (): string => {
    if (!quoteResult || quoteResult.ok) return '';
    switch (quoteResult.errorCode) {
      case 'SELECT_DATES':
        return t('errSelectDates');
      case 'PAST_DATE':
        return t('errPastDate');
      case 'CHECKOUT_BEFORE_IN':
        return t('errCheckOutBeforeIn');
      case 'MIN_STAY':
        return t('errMinStay', { nights: quoteResult.meta?.minNights ?? property.minStayNights });
      case 'MAX_STAY':
        return t('errMaxStay', { nights: quoteResult.meta?.maxNights ?? 365 });
      case 'MAX_GUESTS':
        return t('errMaxGuests', { max: quoteResult.meta?.maxGuests ?? property.maxGuests });
      case 'DATES_UNAVAILABLE':
        return t('errDatesUnavailable');
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      pushToast(t('linkCopied'), 'success');
    } catch {
      pushToast(window.location.href, 'info');
    }
  };

  const handleCalendarDayClick = (iso: string) => {
    if (iso < todayIso || (unavailableSet.has(iso) && (!checkIn || Boolean(checkOut) || iso <= checkIn))) return;
    setConfirmedReservation(null);
    setFormError('');
    if (!checkIn || (checkIn && checkOut) || iso <= checkIn) {
      setCheckIn(iso);
      setCheckOut('');
    } else {
      setCheckOut(iso);
    }
  };

  const handleRequestBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!user || user.status === 'suspended') { setFormError('Please sign in to request a reservation.'); return; }
    if (user.hostId === property.hostId) { setFormError('You cannot reserve your own property.'); return; }
    const q = calculateStayQuote({
      property,
      checkIn,
      checkOut,
      adults,
      children,
      blockedDates,
      reservations,
    });
    if (!q.ok) {
      const msg = (() => {
        switch (q.errorCode) {
          case 'SELECT_DATES':
            return t('errSelectDates');
          case 'PAST_DATE':
            return t('errPastDate');
          case 'CHECKOUT_BEFORE_IN':
            return t('errCheckOutBeforeIn');
          case 'MIN_STAY':
            return t('errMinStay', { nights: property.minStayNights });
          case 'MAX_STAY':
            return t('errMaxStay', { nights: q.meta?.maxNights ?? 365 });
          case 'MAX_GUESTS':
            return t('errMaxGuests', { max: property.maxGuests });
          case 'DATES_UNAVAILABLE':
            return t('errDatesUnavailable');
        }
      })();
      setFormError(msg);
      return;
    }

    const parsed = bookingRequestSchema.safeParse({
      checkIn,
      checkOut,
      adults,
      children,
      infants,
      guestName: guestName.trim() || user.name,
      guestEmail: user.email,
      messageToHost: messageToHost.trim() || undefined,
    });

    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Invalid booking details.');
      return;
    }

    if (appMode === 'connected') {
      if (bookingBusy) return;
      if (!user) {
        setFormError('Please sign in before submitting a reservation request.');
        return;
      }

      const fingerprint=JSON.stringify([user.id,property.id,checkIn,checkOut,adults,children,infants]);
      if(bookingAttempt.current?.fingerprint!==fingerprint)bookingAttempt.current={fingerprint,key:crypto.randomUUID()};
      setBookingBusy(true);
      try {
        const res = await fetch('/api/reservations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            propertyId: property.id,
            checkIn,
            checkOut,
            adults,
            children,
            infants,
            guestName: parsed.data.guestName,
            guestEmail: parsed.data.guestEmail,
            messageToHost: parsed.data.messageToHost,
            idempotencyKey: bookingAttempt.current.key,
          }),
        });
        const payload = (await res.json()) as { reservation?: Reservation; error?: string };
        if (!res.ok || !payload.reservation) {
          setFormError(payload.error ?? 'Unable to create reservation request.');
          return;
        }
        const persisted: Reservation = {
          ...payload.reservation,
          propertySlug: property.slug,
          propertyTitle: property.title,
        };
        addDemoReservation(persisted);
        setConfirmedReservation(persisted);
        pushToast(t('connectedBookingTitle'), 'success');
      } catch {
        setFormError('Network error submitting reservation request.');
      } finally { setBookingBusy(false); }
      return;
    }

    const newRes: Reservation = {
      id: `res-${Date.now()}`,
      propertyId: property.id,
      propertySlug: property.slug,
      propertyTitle: property.title,
      guestId: user?.id,
      guestName: parsed.data.guestName,
      guestEmail: parsed.data.guestEmail,
      hostId: property.hostId,
      checkIn,
      checkOut,
      adults,
      children,
      infants,
      nightlyRateMinor: q.quote.nightlyRateMinor,
      nights: q.quote.nights,
      discountMinor: q.quote.discountMinor,
      cleaningFeeMinor: q.quote.cleaningFeeMinor,
      taxesMinor: q.quote.taxesMinor,
      serviceFeeMinor: q.quote.serviceFeeMinor,
      totalMinor: q.quote.totalMinor,
      currencyCode: property.currencyCode,
      status: property.instantBook && platformSettings.allowInstantBooking ? 'confirmed' : 'pending',
      messageToHost: parsed.data.messageToHost,
      createdAt: new Date().toISOString().slice(0, 10),
      isDemoRequest: true,
    };

    if (!addDemoReservation(newRes)) { setFormError('Unable to save reservation. Refresh availability or check your account.'); return; }
    setConfirmedReservation(newRes);
    pushToast(t('bookingConfirmedTitle'), 'success');
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eligibleReviewReservation) return;
    setReviewError('');
    const parsed = reviewSubmissionSchema.safeParse({
      rating: reviewRating,
      authorLocation: reviewLocation,
      comment: reviewComment,
    });
    if (!parsed.success) {
      setReviewError(parsed.error.issues[0]?.message ?? 'Please complete all review fields.');
      return;
    }
    const res = await addReview({
      propertyId: property.id,
      reservationId: eligibleReviewReservation.id,
      rating: parsed.data.rating,
      authorLocation: parsed.data.authorLocation,
      comment: parsed.data.comment,
    });
    if (!res.ok) {
      setReviewError(res.error);
      return;
    }
    setReviewComment('');
    setReviewLocation('');
    setReviewRating(5);
  };

  const baseMonthDate = new Date();
  const displayMonthDate = new Date(
    Date.UTC(baseMonthDate.getUTCFullYear(), baseMonthDate.getUTCMonth() + calMonthOffset, 1)
  );
  const calCells = buildCalendarMonthDays(
    displayMonthDate.getUTCFullYear(),
    displayMonthDate.getUTCMonth()
  );
  const monthLabel = displayMonthDate.toLocaleDateString(locale === 'ar' ? 'ar-TN' : locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const renderBookingFormContent = () => (
    <div className="space-y-4">
      <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-wh-border">
        <div className="tabular-nums">
          <span className="text-2xl font-bold text-wh-navy">
            {nativeMoney(effectiveNightly, property.currencyCode, locale)}
          </span>
          <span className="text-sm text-wh-muted"> {t('perNight')}</span>
        </div>
        <span className="text-xs font-medium text-wh-muted">
          {appMode==='connected'?t('requestToBook'):t('demoRequestTag')}
        </span>
      </div>

      {property.seasonalRates && property.seasonalRates.length > 0 && (
        <div className="rounded-xl bg-wh-cream px-3 py-2 text-[11px] text-wh-navy">
          Seasonal nightly pricing applies on select calendar dates.
        </div>
      )}

      {confirmedReservation ? (
        <div className="rounded-xl border border-wh-success/40 bg-wh-cream p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-wh-success">
            <Check className="w-4 h-4 shrink-0" />
            <span>{t(appMode === 'connected' ? 'connectedBookingTitle' : 'bookingConfirmedTitle')}</span>
          </div>
          <p className="text-xs text-wh-muted leading-relaxed">
            {t(appMode === 'connected' ? 'connectedBookingBody' : 'bookingConfirmedBody')}
          </p>
          <div className="text-xs text-wh-navy space-y-1 pt-1 border-t border-wh-border tabular-nums">
            <div>
              {confirmedReservation.checkIn} → {confirmedReservation.checkOut} (
              {confirmedReservation.nights} nights)
            </div>
            <div className="font-bold">
              {t('totalLine')}:{' '}
              {nativeMoney(confirmedReservation.totalMinor, confirmedReservation.currencyCode, locale)}
            </div>
          </div>
          <div className="flex items-center gap-3 pt-1">
            <Link
              href="/account/trips"
              className="px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
            >
              {t('viewMyTrips')}
            </Link>
            <button
              type="button"
              onClick={() => setConfirmedReservation(null)}
              className="text-xs font-medium text-wh-navy underline"
            >
              New dates
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleRequestBook} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-2">
            <label className="block border border-wh-border rounded-xl p-2.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-wh-muted">
                {t('searchCheckIn')}
              </span>
              <input
                type="date"
                min={todayIso}
                value={checkIn}
                onChange={(e) => {
                  setCheckIn(e.target.value);
                  setFormError('');
                }}
                className="w-full text-sm text-wh-navy bg-transparent focus:outline-none tabular-nums mt-0.5"
              />
            </label>
            <label className="block border border-wh-border rounded-xl p-2.5">
              <span className="block text-[11px] font-semibold uppercase tracking-wide text-wh-muted">
                {t('searchCheckOut')}
              </span>
              <input
                type="date"
                min={checkIn || todayIso}
                value={checkOut}
                onChange={(e) => {
                  setCheckOut(e.target.value);
                  setFormError('');
                }}
                className="w-full text-sm text-wh-navy bg-transparent focus:outline-none tabular-nums mt-0.5"
              />
            </label>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="block border border-wh-border rounded-xl p-2.5">
              <span className="block text-[11px] font-semibold uppercase text-wh-muted">
                {t('adultsLabel')}
              </span>
              <input
                type="number"
                min={1}
                max={property.maxGuests}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))}
                className="w-full text-sm text-wh-navy bg-transparent focus:outline-none tabular-nums mt-0.5"
              />
            </label>
            <label className="block border border-wh-border rounded-xl p-2.5">
              <span className="block text-[11px] font-semibold uppercase text-wh-muted">
                {t('childrenLabel')}
              </span>
              <input
                type="number"
                min={0}
                max={property.maxGuests}
                value={children}
                onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))}
                className="w-full text-sm text-wh-navy bg-transparent focus:outline-none tabular-nums mt-0.5"
              />
            </label>
            <label className="block border border-wh-border rounded-xl p-2.5">
              <span className="block text-[11px] font-semibold uppercase text-wh-muted">
                {t('infantsLabel')}
              </span>
              <input
                type="number"
                min={0}
                max={4}
                value={infants}
                onChange={(e) => setInfants(Math.max(0, Number(e.target.value)))}
                className="w-full text-sm text-wh-navy bg-transparent focus:outline-none tabular-nums mt-0.5"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <label className="block">
              <span className="sr-only">{t('fullNameLabel')}</span>
              <input
                type="text"
                placeholder={t('fullNameLabel')}
                value={guestName}
                onChange={(e) => setGuestNameInput(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm text-wh-navy"
              />
            </label>
            <label className="block">
              <span className="sr-only">{t('emailLabel')}</span>
              <input
                type="email"
                placeholder={t('emailLabel')}
                value={guestEmail}
                readOnly
                className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm text-wh-navy"
              />
            </label>
          </div>

          <textarea
            rows={2}
            placeholder="Optional note for host..."
            value={messageToHost}
            onChange={(e) => setMessageToHost(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm text-wh-navy resize-none"
          />

          {/* Inline validation or live breakdown */}
          {(formError || (quoteResult && !quoteResult.ok)) && (
            <div
              role="alert"
              className="rounded-xl border border-wh-error/40 bg-wh-error/5 px-3 py-2 text-xs font-medium text-wh-error"
            >
              {formError || getValidationMessage()}
            </div>
          )}

          {quoteResult && quoteResult.ok && (
            <div className="space-y-2 pt-2 border-t border-wh-border text-sm tabular-nums">
              <div className="flex items-center justify-between text-wh-navy">
                <span>
                  {t('nightsBreakdown', {
                    price: nativeMoney(quoteResult.quote.nightlyRateMinor, property.currencyCode, locale),
                    nights: quoteResult.quote.nights,
                  })}
                </span>
                <span>
                  {nativeMoney(quoteResult.quote.baseSubtotalMinor, property.currencyCode, locale)}
                </span>
              </div>
              {quoteResult.quote.hasSeasonalRates && (
                <div className="text-[11px] text-wh-muted">
                  Includes seasonal rate adjustments across selected dates.
                </div>
              )}
              {quoteResult.quote.discountMinor > 0 && (
                <div className="flex items-center justify-between text-wh-success">
                  <span>{t('offerDiscountLine')}</span>
                  <span>
                    -{nativeMoney(quoteResult.quote.discountMinor, property.currencyCode, locale)}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between text-wh-navy">
                <span>{t('cleaningFeeLine')}</span>
                <span>
                  {nativeMoney(quoteResult.quote.cleaningFeeMinor, property.currencyCode, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between text-wh-navy">
                <span>{t('taxesLine')}</span>
                <span>{nativeMoney(quoteResult.quote.taxesMinor, property.currencyCode, locale)}</span>
              </div>
              <div className="flex items-center justify-between text-wh-navy">
                <span>{t('serviceFeeLine')}</span>
                <span>
                  {nativeMoney(quoteResult.quote.serviceFeeMinor, property.currencyCode, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-wh-border font-bold text-base text-wh-navy">
                <span>{t('totalLine')}</span>
                <span>{nativeMoney(quoteResult.quote.totalMinor, property.currencyCode, locale)}</span>
              </div>
            </div>
          )}

          {quoteResult?.ok && currency!==property.currencyCode && <p className="text-xs text-wh-muted text-end">≈ {formatPrice(quoteResult.quote.totalMinor,property.currencyCode)} · {t('indicativeFx')}</p>}
          <p className="rounded-xl bg-wh-cream px-3 py-2 text-xs text-wh-muted">{t('bookingBetaNotice')}</p>
          {!user && appMode==='connected' ? <Link href={'/auth/signin?next='+encodeURIComponent(stayHref(property.slug,{checkIn,checkOut,adults,children,infants}))} className="block text-center w-full py-3 rounded-full bg-wh-coral text-wh-white text-sm font-semibold">{t('navSignIn')}</Link> : <button
            type="submit"
            disabled={bookingBusy}
            className="w-full py-3 rounded-full bg-wh-coral hover:bg-wh-coral-hover text-wh-white text-sm font-semibold transition-colors cursor-pointer"
          >
            {t('requestToBook')}
          </button>}

          <p className="text-[11px] text-center text-wh-muted">
            {t('minStayNote', { nights: property.minStayNights })} · {t('bookingCardSubtitle')}
          </p>
        </form>
      )}
    </div>
  );

  return (
    <div className="bg-wh-white pb-24 lg:pb-16">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 pt-6">
        {/* Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="text-xs text-wh-muted flex items-center gap-2 pb-4 flex-wrap">
          <Link href="/" className="hover:text-wh-navy">
            WonderHost
          </Link>
          <span>/</span>
          <Link
            href={`/search?destination=${encodeURIComponent(property.country)}`}
            className="hover:text-wh-navy"
          >
            {property.country}
          </Link>
          <span>/</span>
          <Link
            href={`/search?destination=${encodeURIComponent(property.city)}`}
            className="hover:text-wh-navy"
          >
            {property.city}
          </Link>
          <span>/</span>
          <span className="text-wh-navy font-medium truncate">{property.title}</span>
        </nav>

        {/* Title Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-wh-muted">
              <span className="uppercase tracking-wider font-semibold text-wh-coral">
                {t(`cat_${property.category}` as never)}
              </span>
              {property.selected && (
                <>
                  <span>·</span>
                  <span className="font-semibold text-wh-navy">{t('selectBadge')}</span>
                </>
              )}
              {property.isDemo && (
                <>
                  <span>·</span>
                  <span>{t('demoListingBadge')}</span>
                </>
              )}
            </div>
            <h1 className="wh-editorial-heading text-4xl sm:text-5xl lg:text-6xl text-wh-navy">
              {property.title}
            </h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-wh-muted">
              <span className="inline-flex items-center gap-1 text-wh-navy font-medium">
                <MapPin className="w-4 h-4 text-wh-coral" />
                {property.city}, {property.region}, {property.country}
              </span>
              {property.reviewCount > 0 && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-wh-navy font-medium tabular-nums">
                    <Star className="w-4 h-4 fill-wh-navy text-wh-navy" />
                    {property.rating.toFixed(2)} ({property.reviewCount})
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-wh-border text-xs sm:text-sm font-medium text-wh-navy hover:bg-wh-cream cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>{t('shareButton')}</span>
            </button>
            <button
              type="button"
              onClick={() => toggleFavorite(property.id)}
              aria-pressed={fav}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-wh-border text-xs sm:text-sm font-medium text-wh-navy hover:bg-wh-cream cursor-pointer"
            >
              <Heart
                className={`w-4 h-4 ${fav ? 'fill-wh-coral text-wh-coral' : 'text-wh-navy'}`}
              />
              <span>{fav ? t('savedButton') : t('saveButton')}</span>
            </button>
          </div>
        </div>

        {/* 5-Photo Editorial Gallery Grid */}
        <div className="relative grid grid-cols-1 md:grid-cols-4 gap-2 rounded-[1.75rem] overflow-hidden bg-wh-cream">
          <button
            type="button"
            onClick={() => {
              setLightboxIdx(0);
              setLightboxOpen(true);
            }}
            className="md:col-span-2 md:row-span-2 cursor-pointer text-start focus-visible:outline-2 focus-visible:outline-wh-navy"
          >
            <StayImage
              src={gallery[0]}
              alt={property.title}
              category={property.category}
              priority
              aspectClass="aspect-[4/3] md:h-full md:aspect-auto"
            />
          </button>

          {gallery.slice(1, 5).map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                setLightboxIdx(i + 1);
                setLightboxOpen(true);
              }}
              className="hidden md:block cursor-pointer focus-visible:outline-2 focus-visible:outline-wh-navy"
            >
              <StayImage
                src={img}
                alt={`${property.title} photo ${i + 2}`}
                category={property.category}
                aspectClass="aspect-[4/3]"
              />
            </button>
          ))}

          <button
            type="button"
            onClick={() => {
              setLightboxIdx(0);
              setLightboxOpen(true);
            }}
            className="absolute bottom-4 end-4 px-4 py-2 rounded-full bg-wh-white/95 hover:bg-wh-white border border-wh-border text-xs font-semibold text-wh-navy shadow-sm cursor-pointer"
          >
            {t('showAllPhotos')} ({property.images.length})
          </button>
        </div>

        {/* Main 2-column content + Sticky Booking Card */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-10 items-start">
          {/* Left column */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-8">
            {/* Key specs */}
            <div className="flex flex-wrap items-center gap-4 p-5 rounded-2xl bg-wh-cream border border-wh-border text-sm text-wh-navy">
              <span className="inline-flex items-center gap-2">
                <Users className="w-4 h-4 text-wh-muted" />
                {t('guestsMeta', { count: property.maxGuests })}
              </span>
              <span className="text-wh-border">·</span>
              <span className="inline-flex items-center gap-2">
                <BedDouble className="w-4 h-4 text-wh-muted" />
                {t('bedroomsMeta', { count: property.bedrooms })}
              </span>
              <span className="text-wh-border">·</span>
              <span>{t('bedsMeta', { count: property.beds })}</span>
              <span className="text-wh-border">·</span>
              <span>{t('bathsMeta', { count: property.bathrooms })}</span>
            </div>

            {/* Highlights */}
            <section className="space-y-3 pb-6 border-b border-wh-border">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('highlightsTitle')}
              </h2>
              <ul className="space-y-2.5">
                {property.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-sm text-wh-navy">
                    <Check className="w-4 h-4 text-wh-coral mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* Description */}
            <section className="space-y-3 pb-6 border-b border-wh-border">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('aboutStayTitle')}
              </h2>
              <p className="text-[15px] text-wh-navy leading-relaxed max-w-[70ch]">
                {property.description}
              </p>
            </section>

            {/* Remote work readiness */}
            {property.wifiMbps && (
              <section className="rounded-2xl bg-wh-cream border border-wh-border p-5 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-wh-navy">
                  <Wifi className="w-4 h-4 text-wh-coral" />
                  <span>
                    {t('workspaceSectionTitle')} · {property.wifiMbps} Mbps
                  </span>
                </div>
                <p className="text-sm text-wh-muted">{property.workspaceDetails}</p>
              </section>
            )}

            {/* Amenities */}
            <section className="space-y-4 pb-6 border-b border-wh-border">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('amenitiesTitle')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {property.amenities.map((amKey) => {
                  const cfg = AMENITIES.find((a) => a.id === amKey);
                  return (
                    <div
                      key={amKey}
                      className="flex items-center gap-2.5 text-sm text-wh-navy py-1"
                    >
                      <Check className="w-4 h-4 text-wh-success shrink-0" />
                      <span>{cfg ? t(cfg.labelKey as never) : amKey}</span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Interactive Availability Calendar */}
            <section className="space-y-4 pb-6 border-b border-wh-border">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-wh-coral" />
                  <span>{t('availabilityTitle')}</span>
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={calMonthOffset === 0}
                    aria-label={t('previousMonth')}
                    onClick={() => setCalMonthOffset((m) => Math.max(0, m - 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center text-wh-navy hover:bg-wh-cream"
                  >
                    <ChevronLeft className="rtl:rotate-180 w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold text-wh-navy min-w-[130px] text-center">
                    {monthLabel}
                  </span>
                  <button
                    type="button"
                    aria-label={t('nextMonth')}
                    onClick={() => setCalMonthOffset((m) => m + 1)}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center text-wh-navy hover:bg-wh-cream"
                  >
                    <ChevronRight className="rtl:rotate-180 w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="border border-wh-border rounded-2xl p-4">
                <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-wh-muted pb-2">
                  {Array.from({length:7}, (_, i) => new Date(2024, 0, 7+i).toLocaleDateString(locale === 'ar' ? 'ar-TN' : locale, {weekday:'short'})).map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calCells.map((cell, idx) => {
                    if (!cell) return <div key={`empty-${idx}`} className="h-9" />;
                    const isPast = cell.iso < todayIso;
                    const isBlocked = unavailableSet.has(cell.iso);
                    const isSelected =
                      (checkIn && cell.iso === checkIn) ||
                      (checkOut && cell.iso === checkOut) ||
                      (checkIn && checkOut && cell.iso > checkIn && cell.iso < checkOut);
                    const disabled = isPast || (isBlocked && (!checkIn || Boolean(checkOut) || cell.iso <= checkIn));
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={disabled}
                        onClick={() => handleCalendarDayClick(cell.iso)}
                        className={`h-9 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                          isSelected
                            ? 'bg-wh-navy text-wh-white'
                            : disabled
                            ? 'bg-wh-cream text-wh-muted/60 line-through cursor-not-allowed'
                            : 'hover:bg-wh-cream text-wh-navy cursor-pointer'
                        }`}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-3 mt-3 border-t border-wh-border text-xs text-wh-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded border border-wh-border bg-wh-white inline-block" />
                    {t('availabilityLegendAvailable')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-wh-cream inline-block" />
                    {t('availabilityLegendUnavailable')}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded bg-wh-navy inline-block" />
                    {t('availabilityLegendSelected')}
                  </span>
                </div>
              </div>
            </section>

            {/* House Rules & Cancellation */}
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-6 border-b border-wh-border">
              <div className="space-y-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  {t('houseRulesTitle')}
                </h2>
                <ul className="space-y-2 text-sm text-wh-muted">
                  {property.houseRules.map((rule, idx) => (
                    <li key={idx}>· {rule}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  {t('cancellationTitle')}
                </h2>
                <p className="text-sm text-wh-navy font-medium capitalize">
                  {property.cancellationPolicy} policy
                </p>
                <p className="text-sm text-wh-muted leading-relaxed">
                  {property.cancellationPolicy === 'flexible'
                    ? 'Free cancellation up to 24 hours before check-in.'
                    : property.cancellationPolicy === 'moderate'
                    ? 'Full cancellation notice up to 5 days prior to arrival.'
                    : '50% notice window up to 14 days before check-in. No charges are processed online.'}
                </p>
              </div>
            </section>

            {/* Host Card */}
            {host && (
              <section className="rounded-2xl border border-wh-border bg-wh-cream p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                    {t('hostedBy', { name: host.name })}
                  </h2>
                  <p className="text-xs text-wh-muted">
                    {host.city}, {host.country} · Response rate {host.responseRate}% · Languages:{' '}
                    {host.languages.join(', ')}
                  </p>
                  <p className="text-sm text-wh-navy max-w-xl leading-relaxed pt-1">
                    {host.bio}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setContactHostOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-wh-navy text-xs font-semibold text-wh-navy hover:bg-wh-white cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message host</span>
                  </button>
                  <Link
                    href={`/hosts/${host.slug}`}
                    className="inline-flex items-center px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
                  >
                    Host storefront
                  </Link>
                </div>
              </section>
            )}

            {/* Location Map */}
            <section className="space-y-3 pb-6 border-b border-wh-border">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('locationTitle')}
              </h2>
              <p className="text-sm text-wh-muted">
                {property.city}, {property.region}, {property.country} · Timezone: {property.timezone}
              </p>
              {property.mapLocationKnown === false ? <p className="text-sm text-wh-muted">{t('locationPending')}</p> : <DynamicPropertyMap properties={[property]} heightClass="h-[320px]" />}
            </section>

            {/* Reviews + Eligible Completed Stay Review Form */}
            <section className="space-y-5">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('reviewsTitle')} ({propReviews.length})
              </h2>

              {eligibleReviewReservation && (
                <form
                  onSubmit={handleSubmitReview}
                  className="rounded-2xl border border-wh-border bg-wh-cream p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif-display text-xl font-semibold text-wh-navy">
                      {t('writeReview')}
                    </h3>
                    <span className="text-xs text-wh-muted tabular-nums">
                      Stay {eligibleReviewReservation.checkIn} → {eligibleReviewReservation.checkOut}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="space-y-1">
                      <span className="text-xs font-semibold text-wh-navy block">
                        {t('yourRating')}
                      </span>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setReviewRating(star)}
                            aria-label={`${star} stars`}
                            className="p-1 cursor-pointer"
                          >
                            <Star
                              className={`w-5 h-5 ${
                                star <= reviewRating
                                  ? 'fill-wh-coral text-wh-coral'
                                  : 'text-wh-muted'
                              }`}
                            />
                          </button>
                        ))}
                      </div>
                    </div>

                    <label className="flex-1 min-w-[200px] space-y-1">
                      <span className="text-xs font-semibold text-wh-navy block">
                        {t('yourCityCountry')}
                      </span>
                      <input
                        type="text"
                        value={reviewLocation}
                        onChange={(e) => setReviewLocation(e.target.value)}
                        placeholder="Tunis, Tunisia"
                        className="w-full px-3 py-2 rounded-xl border border-wh-border bg-wh-white text-sm"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-wh-navy">
                      {t('yourReviewComment')}
                    </span>
                    <textarea
                      rows={3}
                      value={reviewComment}
                      onChange={(e) => setReviewComment(e.target.value)}
                      placeholder="Describe the home, host communication, and surroundings..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border bg-wh-white text-sm"
                    />
                  </label>

                  {reviewError && (
                    <div role="alert" className="text-xs text-wh-error font-medium">
                      {reviewError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                  >
                    {t('submitReviewBtn')}
                  </button>
                </form>
              )}

              {propReviews.length === 0 ? (
                <p className="text-sm text-wh-muted">No guest reviews yet for this listing.</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {propReviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="border border-wh-border rounded-2xl p-5 space-y-2.5 bg-wh-white"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-wh-navy">
                            {rev.authorName}
                          </div>
                          <div className="text-xs text-wh-muted">
                            {rev.authorLocation} · {rev.date}
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-wh-navy tabular-nums">
                          <Star className="w-3.5 h-3.5 fill-wh-navy text-wh-navy" />
                          {rev.rating.toFixed(1)}
                        </span>
                      </div>
                      <p className="text-sm text-wh-navy leading-relaxed">{rev.comment}</p>
                      <div className="pt-1 flex justify-end">
                        {rev.reported ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-wh-warning">
                            <ShieldAlert className="w-3 h-3" />
                            Under moderation review
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => reportReview(rev.id, 'Flagged by visitor')}
                            className="inline-flex items-center gap-1 text-[11px] text-wh-muted hover:text-wh-error cursor-pointer"
                          >
                            <Flag className="w-3 h-3" />
                            <span>{t('reportReview')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right column: Sticky Booking Card (desktop) */}
          <aside className="hidden lg:block lg:col-span-5 xl:col-span-4 sticky top-24">
            <div className="wh-booking-panel rounded-[1.5rem] border border-wh-border bg-wh-white p-6">
              {renderBookingFormContent()}
            </div>
          </aside>
        </div>

        {/* Similar stays */}
        {similarStays.length > 0 && (
          <section className="pt-14 mt-12 border-t border-wh-border">
            <h2 className="font-serif-display text-3xl font-semibold text-wh-navy mb-6">
              {t('similarStaysTitle')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {similarStays.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile sticky bottom reserve bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-wh-white border-t border-wh-border px-4 py-3 flex items-center justify-between gap-4">
        <div className="tabular-nums">
          <div className="text-base font-bold text-wh-navy">
            {nativeMoney(effectiveNightly, property.currencyCode, locale)}{' '}
            <span className="text-xs font-normal text-wh-muted">{t('perNight')}</span>
          </div>
          <div className="text-[11px] text-wh-muted">
            {checkIn && checkOut
              ? `${checkIn} → ${checkOut}`
              : t('minStayNote', { nights: property.minStayNights })}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileSheetOpen(true)}
          className="px-5 py-2.5 rounded-full bg-wh-coral text-wh-white text-sm font-semibold shrink-0"
        >
          {t('requestToBook')}
        </button>
      </div>

      {/* Mobile booking sheet */}
      {mobileSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('requestToBook')}
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-end justify-center lg:hidden"
          onClick={() => setMobileSheetOpen(false)}
        >
          <div
            className="bg-wh-white w-full rounded-t-3xl max-h-[88vh] overflow-y-auto p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-wh-border">
              <span className="font-serif-display text-2xl font-bold text-wh-navy">
                {property.title}
              </span>
              <button
                type="button"
                onClick={() => setMobileSheetOpen(false)}
                aria-label={t('close')}
                className="w-10 h-10 rounded-full border border-wh-border flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderBookingFormContent()}
          </div>
        </div>
      )}

      {/* Contact host modal */}
      {contactHostOpen && host && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Message ${host.name}`}
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-center justify-center p-4"
          onClick={() => setContactHostOpen(false)}
        >
          <div
            className="bg-wh-white w-full max-w-md rounded-2xl border border-wh-border p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                Message {host.name}
              </h3>
              <button
                type="button"
                onClick={() => setContactHostOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-full hover:bg-wh-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={4}
              maxLength={1000}
              value={hostMsgText}
              onChange={(e) => setHostMsgText(e.target.value)}
              placeholder={`Ask ${host.name} about ${property.title}...`}
              className="w-full p-3 rounded-xl border border-wh-border text-sm text-wh-navy"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setContactHostOpen(false)}
                className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold text-wh-navy"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!hostMsgText.trim()) return;
                  if (!user) { pushToast('Sign in to message this host.', 'error'); return; }
                  if (!(await sendMessage({
                    propertyId: property.id,
                    propertyTitle: property.title,
                    hostId: host.id,
                    hostName: host.name,
                    text: hostMsgText.trim(),
                    sender: 'guest',
                  }))) return;
                  setHostMsgText('');
                  setContactHostOpen(false);
                }}
                className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
              >
                Send message
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Full-screen keyboard & swipe Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Property gallery"
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const dx = e.changedTouches[0].clientX - touchStartX.current;
            if (Math.abs(dx) > 40) {
              if (dx < 0) setLightboxIdx((i) => (i + 1) % property.images.length);
              else
                setLightboxIdx((i) =>
                  i === 0 ? property.images.length - 1 : i - 1
                );
            }
            touchStartX.current = null;
          }}
        >
          <div className="flex items-center justify-between text-wh-white">
            <span className="text-sm tabular-nums">
              {lightboxIdx + 1} / {property.images.length} · {property.title}
            </span>
            <button
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label={t('close')}
              className="w-10 h-10 rounded-full bg-wh-white/10 hover:bg-wh-white/20 flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center my-4">
            <button
              type="button"
              onClick={() =>
                setLightboxIdx((i) =>
                  i === 0 ? property.images.length - 1 : i - 1
                )
              }
              aria-label="Previous photo"
              className="absolute start-2 w-11 h-11 rounded-full bg-wh-white/15 hover:bg-wh-white/30 text-wh-white flex items-center justify-center cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="relative w-[90vw] h-[76vh]">
              <Image
                src={property.images[lightboxIdx]}
                alt={`${property.title} photo ${lightboxIdx + 1}`}
                fill
                unoptimized={!canUseNextImage(property.images[lightboxIdx])}
                sizes="90vw"
                referrerPolicy="no-referrer"
                className="object-contain rounded-lg"
              />
            </div>

            <button
              type="button"
              onClick={() =>
                setLightboxIdx((i) => (i + 1) % property.images.length)
              }
              aria-label="Next photo"
              className="absolute end-2 w-11 h-11 rounded-full bg-wh-white/15 hover:bg-wh-white/30 text-wh-white flex items-center justify-center cursor-pointer"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto">
            {property.images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setLightboxIdx(i)}
                className={`w-16 h-12 rounded-md overflow-hidden border-2 shrink-0 ${
                  i === lightboxIdx ? 'border-wh-coral' : 'border-transparent opacity-60'
                }`}
              >
                <StayImage
                  src={img}
                  alt=""
                  category={property.category}
                  aspectClass="h-12"
                  sizes="64px"
                />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
