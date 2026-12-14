'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { AMENITIES, PROPERTY_CATEGORIES } from '@/config/platform';
import type { AmenityKey, PropertyCategory } from '@/data/types';
import { useApp } from '@/i18n/context';
import { filterProperties,filterStateToSearchParams, type FilterState } from '@/lib/filters';
import { useConnectedDiscovery } from './useConnectedDiscovery';

interface FiltersModalProps {
  open: boolean;
  onClose: () => void;
  filters: FilterState;
  onApply: (next: FilterState) => void;
}

export function FiltersModal({ open, onClose, filters, onApply }: FiltersModalProps) {
  if (!open) return null;
  return <FiltersModalContent onClose={onClose} filters={filters} onApply={onApply} />;
}

function FiltersModalContent({
  onClose,
  filters,
  onApply,
}: Omit<FiltersModalProps, 'open'>) {
  const { t, appMode, publishedProperties, blockedDates, reservations,platformSettings } = useApp();
  const [draft, setDraft] = useState<FilterState>(filters);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const remote=useConnectedDiscovery(appMode==='connected',filterStateToSearchParams(draft));
  const localCount = useMemo(
    () => filterProperties(platformSettings.allowInstantBooking?publishedProperties:publishedProperties.map(p=>({...p,instantBook:false})), draft, blockedDates, reservations).length,
    [publishedProperties, draft, blockedDates, reservations,platformSettings.allowInstantBooking]
  );

  const toggleAmenity = (key: AmenityKey) => {
    setDraft((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(key)
        ? prev.amenities.filter((a) => a !== key)
        : [...prev.amenities, key],
    }));
  };

  const handleClear = () => {
    setDraft((prev) => ({
      ...prev,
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
    }));
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('filtersTitle')}
      className="fixed inset-0 z-50 bg-wh-navy/40 backdrop-blur-[2px] flex items-end md:items-center justify-center p-0 md:p-6"
      onClick={onClose}
    >
      <div
        className="bg-wh-white w-full md:max-w-2xl max-h-[90vh] rounded-t-3xl md:rounded-2xl border border-wh-border shadow-xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-wh-border flex items-center justify-between">
          <h2 className="font-serif-display text-2xl font-bold text-wh-navy">
            {t('filtersTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="w-10 h-10 rounded-full hover:bg-wh-cream flex items-center justify-center text-wh-navy"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-7">
          {/* Price range (USD base) */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-wh-navy">{t('priceRangeLabel')} (USD)</h3>
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs text-wh-muted block mb-1">{t('minPriceLabel')}</span>
                <input
                  type="number"
                  min={0}
                  placeholder="0"
                  value={draft.minPriceUsd ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      minPriceUsd: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs text-wh-muted block mb-1">{t('maxPriceLabel')}</span>
                <input
                  type="number"
                  min={0}
                  placeholder="600"
                  value={draft.maxPriceUsd ?? ''}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      maxPriceUsd: e.target.value ? Number(e.target.value) : null,
                    }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy tabular-nums"
                />
              </label>
            </div>
          </section>

          <hr className="border-wh-border" />

          {/* Property type */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-wh-navy">{t('propertyTypeLabel')}</h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraft((prev) => ({ ...prev, category: 'all' }))}
                className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                  draft.category === 'all'
                    ? 'bg-wh-navy text-wh-white border-wh-navy'
                    : 'bg-wh-cream text-wh-navy border-wh-border hover:border-wh-navy/40'
                }`}
              >
                {t('cat_all')}
              </button>
              {PROPERTY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() =>
                    setDraft((prev) => ({
                      ...prev,
                      category: cat.id as PropertyCategory,
                    }))
                  }
                  className={`px-4 py-2 rounded-full text-xs font-medium border transition-colors ${
                    draft.category === cat.id
                      ? 'bg-wh-navy text-wh-white border-wh-navy'
                      : 'bg-wh-cream text-wh-navy border-wh-border hover:border-wh-navy/40'
                  }`}
                >
                  {t(cat.labelKey as never)}
                </button>
              ))}
            </div>
          </section>

          <hr className="border-wh-border" />

          {/* Rooms & guests */}
          <section className="space-y-4">
            {[
              {
                label: t('bedroomsLabel'),
                val: draft.minBedrooms,
                set: (n: number) => setDraft((p) => ({ ...p, minBedrooms: n })),
              },
              {
                label: t('bathroomsLabel'),
                val: draft.minBathrooms,
                set: (n: number) => setDraft((p) => ({ ...p, minBathrooms: n })),
              },
              {
                label: t('guestsCapacityLabel'),
                val: draft.minGuests,
                set: (n: number) => setDraft((p) => ({ ...p, minGuests: n })),
              },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-sm font-medium text-wh-navy">{row.label}</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label={`Decrease ${row.label}`}
                    onClick={() => row.set(Math.max(0, row.val - 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center text-wh-navy hover:border-wh-navy"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-12 text-center text-sm font-semibold text-wh-navy tabular-nums">
                    {row.val === 0 ? t('anyOption') : `${row.val}+`}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase ${row.label}`}
                    onClick={() => row.set(Math.min(12, row.val + 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center text-wh-navy hover:border-wh-navy"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </section>

          <hr className="border-wh-border" />

          {/* Amenities */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-wh-navy">{t('amenitiesLabel')}</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {AMENITIES.map((am) => {
                const active = draft.amenities.includes(am.id);
                return (
                  <button
                    key={am.id}
                    type="button"
                    onClick={() => toggleAmenity(am.id)}
                    aria-pressed={active}
                    className={`px-3.5 py-2.5 rounded-xl border text-start text-xs font-medium transition-colors ${
                      active
                        ? 'border-wh-navy bg-wh-navy text-wh-white'
                        : 'border-wh-border bg-wh-white text-wh-navy hover:bg-wh-cream'
                    }`}
                  >
                    {t(am.labelKey as never)}
                  </button>
                );
              })}
            </div>
          </section>

          <hr className="border-wh-border" />

          {/* Toggles */}
          <section className="space-y-4">
            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-wh-navy">{t('instantBookLabel')}</div>
                <div className="text-xs text-wh-muted">{t('instantBookDesc')}</div>
              </div>
              <input
                type="checkbox"
                checked={draft.instantBookOnly}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, instantBookOnly: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-wh-navy rounded"
              />
            </label>

            <label className="flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-wh-navy">{t('accessibilityLabel')}</div>
                <div className="text-xs text-wh-muted">{t('accessibilityDesc')}</div>
              </div>
              <input
                type="checkbox"
                checked={draft.accessibleOnly}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, accessibleOnly: e.target.checked }))
                }
                className="mt-1 w-5 h-5 accent-wh-navy rounded"
              />
            </label>
          </section>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-wh-border bg-wh-white flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleClear}
            className="text-sm font-medium text-wh-navy underline hover:text-wh-coral"
          >
            {t('clearAll')}
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
            className="px-6 py-2.5 rounded-full bg-wh-navy hover:bg-wh-navy/90 text-wh-white text-sm font-semibold tabular-nums cursor-pointer"
          >
            {appMode==='connected'&&(remote.loading||remote.error)?t('filtersButton'):t('showResultsCount', { count: appMode==='connected'?remote.total:localCount })}
          </button>
        </div>
      </div>
    </div>
  );
}
