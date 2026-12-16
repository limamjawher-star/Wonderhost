'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MapPin, Minus, Plus, Search, X } from 'lucide-react';
import { useApp } from '@/i18n/context';
import { getTodayIsoInTimezone } from '@/lib/dates';
import { getDestinationSuggestions } from '@/lib/filters';

export interface SearchBarValues {
  destination: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  infants: number;
}

interface SearchBarProps {
  initialValues?: Partial<SearchBarValues>;
  onSearch?: (values: SearchBarValues) => void;
  variant?: 'hero' | 'results';
}

export function SearchBar({
  initialValues,
  onSearch,
  variant = 'results',
}: SearchBarProps) {
  const router = useRouter();
  const { t, publishedProperties, pushToast } = useApp();

  const [destination, setDestination] = useState(initialValues?.destination ?? '');
  const [checkIn, setCheckIn] = useState(initialValues?.checkIn ?? '');
  const [checkOut, setCheckOut] = useState(initialValues?.checkOut ?? '');
  const [adults, setAdults] = useState(initialValues?.adults ?? 1);
  const [children, setChildren] = useState(initialValues?.children ?? 0);
  const [infants, setInfants] = useState(initialValues?.infants ?? 0);

  const [destOpen, setDestOpen] = useState(false);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);

  const destRef = useRef<HTMLDivElement>(null);
  const guestsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (destRef.current && !destRef.current.contains(e.target as Node)) setDestOpen(false);
      if (guestsRef.current && !guestsRef.current.contains(e.target as Node)) setGuestsOpen(false);
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const todayIso = useMemo(() => getTodayIsoInTimezone('Africa/Tunis'), []);
  const suggestions = useMemo(
    () => getDestinationSuggestions(publishedProperties, destination),
    [publishedProperties, destination]
  );

  const totalGuests = adults + children;

  const submitSearch = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (checkIn && checkOut && checkOut <= checkIn) {
      pushToast(t('errCheckOutBeforeIn'), 'error');
      return;
    }

    const values: SearchBarValues = {
      destination: destination.trim(),
      checkIn,
      checkOut,
      adults,
      children,
      infants,
    };

    setDestOpen(false);
    setGuestsOpen(false);
    setMobileModalOpen(false);

    if (onSearch) {
      onSearch(values);
      return;
    }

    const params = new URLSearchParams();
    if (values.destination) params.set('destination', values.destination);
    if (values.checkIn) params.set('checkIn', values.checkIn);
    if (values.checkOut) params.set('checkOut', values.checkOut);
    if (values.adults > 1) params.set('adults', String(values.adults));
    if (values.children > 0) params.set('children', String(values.children));
    if (values.infants > 0) params.set('infants', String(values.infants));
    const qs = params.toString();
    router.push(qs ? `/search?${qs}` : '/search');
  };

  return (
    <>
      {/* Desktop full pill search bar */}
      <form
        onSubmit={submitSearch}
        className={`hidden lg:flex items-center bg-wh-white border border-wh-border w-full max-w-[1160px] mx-auto ${
          variant === 'hero' ? 'rounded-full shadow-xl ps-3 pe-1' : 'rounded-xl'
        }`}
      >
        {/* Destination */}
        <div ref={destRef} className="relative flex-[1.2] min-w-[180px]">
          <div className="px-5 py-3 flex flex-col">
            <label
              htmlFor={`dest-input-${variant}`}
              className="text-xs font-semibold text-wh-navy"
            >
              {t('searchDestinationLabel')}
            </label>
            <input
              id={`dest-input-${variant}`}
              type="text"
              value={destination}
              onFocus={() => setDestOpen(true)}
              onChange={(e) => {
                setDestination(e.target.value);
                setDestOpen(true);
              }}
              placeholder={t('searchDestinationPlaceholder')}
              className="w-full bg-transparent text-sm text-wh-navy placeholder:text-wh-muted focus:outline-none truncate"
              autoComplete="off"
            />
          </div>

          {destOpen && suggestions.length > 0 && (
            <div className="absolute start-0 top-full mt-2 w-80 bg-wh-white border border-wh-border rounded-2xl shadow-lg py-2 z-50">
              {suggestions.map((item) => (
                <button
                  key={`${item.city}-${item.country}`}
                  type="button"
                  onClick={() => {
                    setDestination(item.city);
                    setDestOpen(false);
                  }}
                  className="w-full px-4 py-2.5 text-start hover:bg-wh-cream flex items-center justify-between gap-3 transition-colors"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-lg bg-wh-cream flex items-center justify-center shrink-0 text-wh-navy">
                      <MapPin className="w-4 h-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-wh-navy truncate">
                        {item.city}
                      </span>
                      <span className="block text-xs text-wh-muted truncate">
                        {item.region}, {item.country}
                      </span>
                    </span>
                  </span>
                  <span className="text-xs text-wh-muted tabular-nums shrink-0">
                    {item.count > 0 ? item.count : null}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-8 w-px bg-wh-border shrink-0" aria-hidden="true" />

        {/* Check-in */}
        <div className="flex-[0.9] min-w-[140px] px-4 py-3 flex flex-col">
          <label
            htmlFor={`checkin-${variant}`}
            className="text-xs font-semibold text-wh-navy"
          >
            {t('searchCheckIn')}
          </label>
          <input
            id={`checkin-${variant}`}
            type="date"
            min={todayIso}
            value={checkIn}
            onChange={(e) => {
              const val = e.target.value;
              setCheckIn(val);
              if (checkOut && val && checkOut <= val) {
                setCheckOut('');
              }
            }}
            className="w-full bg-transparent text-sm text-wh-navy focus:outline-none tabular-nums"
          />
        </div>

        <div className="h-8 w-px bg-wh-border shrink-0" aria-hidden="true" />

        {/* Check-out */}
        <div className="flex-[0.9] min-w-[140px] px-4 py-3 flex flex-col">
          <label
            htmlFor={`checkout-${variant}`}
            className="text-xs font-semibold text-wh-navy"
          >
            {t('searchCheckOut')}
          </label>
          <input
            id={`checkout-${variant}`}
            type="date"
            min={checkIn || todayIso}
            value={checkOut}
            onChange={(e) => setCheckOut(e.target.value)}
            className="w-full bg-transparent text-sm text-wh-navy focus:outline-none tabular-nums"
          />
        </div>

        <div className="h-8 w-px bg-wh-border shrink-0" aria-hidden="true" />

        {/* Guests stepper */}
        <div ref={guestsRef} className="relative flex-[1.2] min-w-[205px]">
          <div className="px-4 py-2.5 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setGuestsOpen((v) => !v)}
              className="text-start min-w-0 flex-1 cursor-pointer"
              aria-expanded={guestsOpen}
            >
              <span className="block text-xs font-semibold text-wh-navy">
                {t('searchGuests')}
              </span>
              <span className="block text-sm text-wh-muted whitespace-nowrap tabular-nums">
                {totalGuests} {totalGuests === 1 ? t('guestSingular') : t('guestPlural')}
              </span>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                aria-label="Decrease adults"
                onClick={() => setAdults((a) => Math.max(1, a - 1))}
                className="w-7 h-7 rounded-full border border-wh-border flex items-center justify-center text-wh-navy hover:border-wh-navy transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="w-4 text-center text-sm font-medium text-wh-navy tabular-nums">
                {totalGuests}
              </span>
              <button
                type="button"
                aria-label="Increase adults"
                onClick={() => setAdults((a) => Math.min(16, a + 1))}
                className="w-7 h-7 rounded-full border border-wh-border flex items-center justify-center text-wh-navy hover:border-wh-navy transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {guestsOpen && (
            <div className="absolute end-0 top-full mt-2 w-72 bg-wh-white border border-wh-border rounded-2xl shadow-lg p-4 space-y-4 z-50">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-wh-navy">{t('adultsLabel')}</div>
                  <div className="text-xs text-wh-muted">{t('adultsSub')}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease adults"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm tabular-nums">{adults}</span>
                  <button
                    type="button"
                    aria-label="Increase adults"
                    onClick={() => setAdults((a) => Math.min(16, a + 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-wh-navy">{t('childrenLabel')}</div>
                  <div className="text-xs text-wh-muted">{t('childrenSub')}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease children"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm tabular-nums">{children}</span>
                  <button
                    type="button"
                    aria-label="Increase children"
                    onClick={() => setChildren((c) => Math.min(10, c + 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-wh-navy">{t('infantsLabel')}</div>
                  <div className="text-xs text-wh-muted">{t('infantsSub')}</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease infants"
                    onClick={() => setInfants((i) => Math.max(0, i - 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-5 text-center text-sm tabular-nums">{infants}</span>
                  <button
                    type="button"
                    aria-label="Increase infants"
                    onClick={() => setInfants((i) => Math.min(4, i + 1))}
                    className="w-8 h-8 rounded-full border border-wh-border flex items-center justify-center"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Coral search CTA */}
        <div className="pe-2 py-2 shrink-0">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-wh-coral hover:bg-wh-coral-hover text-wh-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-4 h-4" />
            <span>{t('searchButton')}</span>
          </button>
        </div>
      </form>

      {/* Mobile trigger pill */}
      <div className="lg:hidden w-full">
        <button
          type="button"
          onClick={() => setMobileModalOpen(true)}
          className="w-full flex items-center gap-3 bg-wh-white border border-wh-border rounded-full shadow-md px-4 py-3 text-start"
        >
          <span className="w-9 h-9 rounded-full bg-wh-coral text-wh-white flex items-center justify-center shrink-0">
            <Search className="w-4 h-4" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-wh-navy truncate">
              {destination || t('searchAnywhere')}
            </span>
            <span className="block text-xs text-wh-muted truncate">
              {checkIn && checkOut ? `${checkIn} → ${checkOut}` : t('searchAddDates')} ·{' '}
              {totalGuests} {totalGuests === 1 ? t('guestSingular') : t('guestPlural')}
            </span>
          </span>
        </button>
      </div>

      {/* Mobile full-screen search modal */}
      {mobileModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('searchButton')}
          className="fixed inset-0 z-50 bg-wh-white flex flex-col p-4 overflow-y-auto"
        >
          <div className="flex items-center justify-between pb-4 border-b border-wh-border">
            <span className="font-serif-display text-2xl font-bold text-wh-navy">
              {t('searchButton')}
            </span>
            <button
              type="button"
              onClick={() => setMobileModalOpen(false)}
              aria-label={t('close')}
              className="w-11 h-11 rounded-full border border-wh-border flex items-center justify-center text-wh-navy"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={submitSearch} className="py-5 space-y-5 flex-1 flex flex-col">
            <div className="space-y-2">
              <label htmlFor="mob-dest" className="text-xs font-semibold text-wh-navy">
                {t('searchDestinationLabel')}
              </label>
              <input
                id="mob-dest"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder={t('searchDestinationPlaceholder')}
                className="w-full px-4 py-3 rounded-xl border border-wh-border text-sm text-wh-navy"
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {suggestions.slice(0, 5).map((s) => (
                  <button
                    key={s.city}
                    type="button"
                    onClick={() => setDestination(s.city)}
                    className="px-3 py-1.5 rounded-full bg-wh-cream text-xs font-medium text-wh-navy"
                  >
                    {s.city}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="mob-in" className="text-xs font-semibold text-wh-navy">
                  {t('searchCheckIn')}
                </label>
                <input
                  id="mob-in"
                  type="date"
                  min={todayIso}
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-wh-border text-sm text-wh-navy"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="mob-out" className="text-xs font-semibold text-wh-navy">
                  {t('searchCheckOut')}
                </label>
                <input
                  id="mob-out"
                  type="date"
                  min={checkIn || todayIso}
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="w-full px-3 py-3 rounded-xl border border-wh-border text-sm text-wh-navy"
                />
              </div>
            </div>

            <div className="border border-wh-border rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-wh-navy">{t('adultsLabel')}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center"
                    aria-label="Decrease adults"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="tabular-nums text-sm font-semibold">{adults}</span>
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(16, a + 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center"
                    aria-label="Increase adults"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-wh-navy">{t('childrenLabel')}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center"
                    aria-label="Decrease children"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="tabular-nums text-sm font-semibold">{children}</span>
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.min(10, c + 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center"
                    aria-label="Increase children"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-wh-navy">{t('infantsLabel')}</span>
                <div className="flex items-center gap-3">
                  <button type="button" onClick={()=>setInfants(i=>Math.max(0,i-1))} className="w-11 h-11 rounded-xl border border-wh-border" aria-label="Decrease infants"><Minus className="w-4 h-4 mx-auto"/></button>
                  <span className="tabular-nums text-sm font-semibold">{infants}</span>
                  <button type="button" onClick={()=>setInfants(i=>Math.min(4,i+1))} className="w-11 h-11 rounded-xl border border-wh-border" aria-label="Increase infants"><Plus className="w-4 h-4 mx-auto"/></button>
                </div>
              </div>
            </div>

            <div className="mt-auto pt-4 flex items-center justify-between gap-3 border-t border-wh-border">
              <button
                type="button"
                onClick={() => {
                  setDestination('');
                  setCheckIn('');
                  setCheckOut('');
                  setAdults(1);
                  setChildren(0);
                  setInfants(0);
                }}
                className="text-sm font-medium text-wh-navy underline px-3 py-2"
              >
                {t('clearAll')}
              </button>
              <button
                type="submit"
                className="px-6 py-3 rounded-full bg-wh-coral text-wh-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>{t('searchButton')}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
