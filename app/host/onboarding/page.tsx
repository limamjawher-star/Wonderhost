'use client';

import Image from 'next/image';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Info,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AMENITIES, PROPERTY_CATEGORIES, CURRENCIES } from '@/config/platform';
import { TUNISIA_MARKET, MARKET_CURRENCY, isTunisia } from '@/config/market';
import { majorToMinor, minorToMajor } from '@/lib/currency';
import type { AmenityKey, Property, PropertyCategory, SeasonalRate } from '@/data/types';
import { useApp } from '@/i18n/context';
import { processAndStoreLocalPhoto } from '@/lib/indexeddb';
import { movePhoto, removePhotoAt, setCoverPhoto } from '@/lib/photos';
import { localScope } from '@/lib/local-access';
import { validateSeasonalRates } from '@/lib/pricing';
import { getTodayIsoInTimezone } from '@/lib/dates';
import { isListingPhoto, onboardingStepSchemas } from '@/lib/schemas';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '@/lib/storage';

const TOTAL_STEPS = 11;
const PRICE_CURRENCY = MARKET_CURRENCY;
const PRICE_STEP = 1 / 10 ** CURRENCIES[PRICE_CURRENCY].minorDigits;

interface OnboardingDraft {
  step: number;
  category: PropertyCategory;
  city: string;
  region: string;
  country: string;
  timezone: string;
  title: string;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  maxGuests: number;
  minStayNights: number;
  amenities: AmenityKey[];
  wifiMbps: number;
  photos: string[];
  description: string;
  highlights: string[];
  nightlyUsd: number;
  cleaningFeeUsd: number;
  seasonalRates: SeasonalRate[];
  instantBook: boolean;
  blockedInitialDates: string[];
  cancellationPolicy: 'flexible' | 'moderate' | 'strict';
  houseRules: string[];
  confirmDemoTruthfulness: boolean;
}

const INITIAL_DRAFT: OnboardingDraft = {
  step: 1,
  category: 'villa',
  city: 'Ain Draham',
  region: 'Jendouba',
  country: 'Tunisia',
  timezone: 'Africa/Tunis',
  title: '',
  bedrooms: 2,
  beds: 2,
  bathrooms: 1,
  maxGuests: 4,
  minStayNights: 2,
  amenities: ['wifi', 'kitchen'],
  wifiMbps: 100,
  photos: ['/images/stays/hero-villa.jpg'],
  description: '',
  highlights: ['Quiet architectural sanctuary surrounded by nature'],
  nightlyUsd: TUNISIA_MARKET ? 150 : 145,
  cleaningFeeUsd: TUNISIA_MARKET ? 30 : 45,
  seasonalRates: [],
  instantBook: !TUNISIA_MARKET,
  blockedInitialDates: [],
  cancellationPolicy: 'moderate',
  houseRules: ['Check-in after 15:00 · Check-out by 11:00', 'Quiet hours after 22:00'],
  confirmDemoTruthfulness: false,
};

const STEP_LABELS = [
  'Type',
  'Location',
  'Details',
  'Capacity',
  'Amenities',
  'Photos',
  'Description',
  'Pricing',
  'Availability',
  'House rules',
  'Review & Submit',
];

export default function HostOnboardingPage() {
  const {
    t,
    submitHostProperty,
    hydrated,
    appMode,
    platformSettings,
    publishedProperties,
    hosts,
    user,
    pushToast,
  } = useApp();
  const [draft, setDraft] = useState<OnboardingDraft>(INITIAL_DRAFT);
  const [error, setError] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [newRuleInput, setNewRuleInput] = useState('');
  const [newHighlightInput, setNewHighlightInput] = useState('');
  const [newBlockDate, setNewBlockDate] = useState('');
  const [seasonLabel, setSeasonLabel] = useState('');
  const [seasonStart, setSeasonStart] = useState('');
  const [seasonEnd, setSeasonEnd] = useState('');
  const [seasonPriceUsd, setSeasonPriceUsd] = useState(185);
  const [submittedProp, setSubmittedProp] = useState<Property | null>(null);
  const [saving,setSaving]=useState(false);
  const connectedListingId=useRef<string | null>(null);

  const draftKey = STORAGE_KEYS.onboardingDraft + ':' + localScope(user) + (TUNISIA_MARKET ? ':tn-millimes-v1' : '');
  useEffect(() => {
    if (!hydrated) return;
    queueMicrotask(() => {
      const saved = readStorage<OnboardingDraft | null>(draftKey, null);
      setDraft(saved ? { ...INITIAL_DRAFT, ...saved, seasonalRates: saved.seasonalRates ?? [], photos:appMode==='connected'?saved.photos.filter(p=>p.startsWith('data:image/')):saved.photos } : appMode==='connected'?{...INITIAL_DRAFT,photos:[],highlights:[],city:'',region:'',country:TUNISIA_MARKET?'Tunisia':''}:INITIAL_DRAFT);
      connectedListingId.current=null;
      setSubmittedProp(null);
    });
  }, [draftKey, hydrated,appMode]);

  const updateDraft = (patch: Partial<OnboardingDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...patch };
      if (!writeStorage(draftKey, next)) setPhotoError('Device storage is full; reduce photo sizes before continuing.');
      return next;
    });
    setError('');
  };

  const validateCurrentStep = (s = draft.step): boolean => {
    if(s===2 && TUNISIA_MARKET && (!isTunisia(draft.country)||draft.timezone!=='Africa/Tunis')) {setError('Tunisia beta listings must be in Tunisia and use Africa/Tunis.');return false;}
    const payloads = [
      { category: draft.category },
      { city: draft.city, region: draft.region, country: draft.country, timezone: draft.timezone },
      {
        title: draft.title,
        bedrooms: draft.bedrooms,
        beds: draft.beds,
        bathrooms: draft.bathrooms,
      },
      { maxGuests: draft.maxGuests, minStayNights: draft.minStayNights },
      { amenities: draft.amenities, wifiMbps: draft.wifiMbps },
      { photos: draft.photos },
      { description: draft.description, highlights: draft.highlights },
      { nightlyUsd: draft.nightlyUsd / CURRENCIES[PRICE_CURRENCY].demoRateFromUsd, cleaningFeeUsd: draft.cleaningFeeUsd / CURRENCIES[PRICE_CURRENCY].demoRateFromUsd },
      { instantBook: draft.instantBook, blockedInitialDates: draft.blockedInitialDates },
      { cancellationPolicy: draft.cancellationPolicy, houseRules: draft.houseRules },
      { confirmDemoTruthfulness: draft.confirmDemoTruthfulness },
    ];
    const res = onboardingStepSchemas[s - 1].safeParse(payloads[s - 1]);
    if (!res.success) {
      setError(res.error.issues[0]?.message ?? 'Please complete all required fields.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (uploadingPhoto || !validateCurrentStep()) return;
    if (draft.step < TOTAL_STEPS) {
      updateDraft({ step: draft.step + 1 });
    }
  };

  const handleBack = () => {
    if (draft.step > 1) {
      updateDraft({ step: draft.step - 1 });
    }
  };

  const buildPropertyRecord = (statusOverride?: Property['status']): Property => {
    const resolvedHostId = user?.hostId ?? '';
    const slugBase = draft.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const id = appMode==='connected'?(connectedListingId.current ?? (connectedListingId.current=crypto.randomUUID())):'prop-host-' + crypto.randomUUID();
    const nearby = publishedProperties.find(p => p.city.toLowerCase() === draft.city.trim().toLowerCase() && p.country.toLowerCase() === draft.country.trim().toLowerCase());
    const targetStatus: Property['status'] =
      statusOverride ??
      (appMode==='connected' || platformSettings.requireListingApproval ? 'pending_review' : 'published');

    return {
      id,
      slug: `${slugBase || 'stay'}-${id.slice(-12)}`,
      title: draft.title.trim() || 'Untitled stay',
      category: draft.category,
      city: draft.city.trim(),
      region: draft.region.trim(),
      country: draft.country.trim(),
      timezone: draft.timezone.trim(),
      lat: nearby?.lat ?? 0,
      lng: nearby?.lng ?? 0,
      mapLocationKnown: Boolean(nearby),
      baseNightlyMinor: majorToMinor(draft.nightlyUsd,PRICE_CURRENCY),
      cleaningFeeMinor: majorToMinor(draft.cleaningFeeUsd,PRICE_CURRENCY),
      currencyCode: PRICE_CURRENCY,
      bedrooms: draft.bedrooms,
      beds: draft.beds,
      bathrooms: draft.bathrooms,
      maxGuests: draft.maxGuests,
      minStayNights: draft.minStayNights,
      rating: 0,
      reviewCount: 0,
      images: draft.photos,
      description: draft.description.trim(),
      highlights: draft.highlights,
      amenities: draft.amenities,
      experienceTags: draft.wifiMbps >= 90 ? ['remote_work', 'nature'] : ['nature'],
      instantBook: draft.instantBook,
      accessibilityFeatures: draft.amenities.includes('step_free') ? ['Step-free entrance'] : [],
      houseRules: draft.houseRules,
      cancellationPolicy: draft.cancellationPolicy,
      wifiMbps: draft.wifiMbps || undefined,
      workspaceDetails:
        draft.wifiMbps >= 50
          ? `Dedicated work desk with ${draft.wifiMbps} Mbps internet (host declared).`
          : undefined,
      seasonalRates: draft.seasonalRates.length > 0 ? draft.seasonalRates : undefined,
      hostId: resolvedHostId,
      selected: false,
      status: targetStatus,
      createdAt: new Date().toISOString(),
      isDemo: appMode==='demo',
    };
  };

  const handleSaveDraft = async () => {
    if (uploadingPhoto || saving) return;
    if (!draft.title.trim() || draft.title.trim().length < 5) {
      setError('Enter a property title (at least 5 characters) before saving a draft.');
      return;
    }
    const newProp = buildPropertyRecord('draft');
    setSaving(true);
    const saved=await submitHostProperty(newProp,draft.blockedInitialDates).catch(()=>false);
    setSaving(false);
    if (!saved) { setError('Unable to save this listing. Check your host account and pricing.'); return; }
    removeStorage(draftKey);
    setSubmittedProp(newProp);
    pushToast('Listing saved as draft in your host dashboard.', 'success');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploadingPhoto || saving) return;
    for (let step = 1; step <= TOTAL_STEPS; step++) {
      if (!validateCurrentStep(step)) { setDraft((prev) => ({ ...prev, step })); return; }
    }
    const newProp = buildPropertyRecord();
    setSaving(true);
    const saved=await submitHostProperty(newProp,draft.blockedInitialDates).catch(()=>false);
    setSaving(false);
    if(!saved){setError('Unable to submit this listing. Check your host account and pricing.');return;}
    removeStorage(draftKey);
    setSubmittedProp(newProp);
    pushToast(
      newProp.status === 'published'
        ? 'Listing published to the marketplace.'
        : 'Listing submitted for admin review.',
      'success'
    );
  };

  if (!hydrated || !user?.hostId || user.status === 'suspended' || (appMode==='connected' && (!user.roles?.includes('host') || !hosts.some(h=>h.id===user.hostId && h.status!=='suspended')))) {
    return <div className="max-w-2xl mx-auto px-4 py-14"><h1 className="font-serif-display text-3xl font-bold text-wh-navy">Host onboarding</h1><p className="text-sm text-wh-muted mt-4">{!hydrated ? 'Loading your workspace…' : 'Sign in with an active host profile to create a listing.'}</p><Link href={user ? '/host/dashboard' : '/auth/signin?next=%2Fhost%2Fonboarding'} className="inline-flex mt-5 px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold">{user ? 'Host dashboard' : t('navSignIn')}</Link></div>;
  }
  if (submittedProp) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14">
        <div className="rounded-2xl border border-wh-border bg-wh-white p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-full bg-wh-success/10 text-wh-success flex items-center justify-center mx-auto">
            <Check className="w-6 h-6" />
          </div>
          <h1 className="font-serif-display text-4xl font-bold text-wh-navy">
            {submittedProp.status === 'draft'
              ? 'Draft saved'
              : submittedProp.status === 'published'
              ? 'Listing published'
              : 'Submitted for review'}
          </h1>
          <p className="text-sm text-wh-muted leading-relaxed">
            <strong>{submittedProp.title}</strong> {appMode==='connected'?'is saved in your host account with status':'is saved locally with status'}{' '}
            <strong className="text-wh-navy uppercase">{submittedProp.status.replace('_', ' ')}</strong>.
            {submittedProp.status === 'pending_review' &&
              ' It becomes visible on the public marketplace once approved in Admin.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/host/dashboard"
              className="px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold"
            >
              Open host dashboard
            </Link>
            {submittedProp.status === 'pending_review' ? (
              <Link
                href="/admin"
                className="px-6 py-2.5 rounded-full border border-wh-coral text-wh-coral text-sm font-semibold"
              >
                Review in Admin
              </Link>
            ) : submittedProp.status === 'published' ? (
              <Link
                href={`/stays/${submittedProp.slug}`}
                className="px-6 py-2.5 rounded-full border border-wh-border text-wh-navy text-sm font-semibold"
              >
                View listing
              </Link>
            ) : null}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10 min-h-[75vh]">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="flex items-center justify-between text-xs text-wh-muted">
          <span className="font-semibold uppercase tracking-wider text-wh-coral">
            {t('onboardingTitle')}
          </span>
          <span className="tabular-nums">
            {t('stepOf', { step: draft.step, total: TOTAL_STEPS })} · {STEP_LABELS[draft.step - 1]}
          </span>
        </div>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-wh-navy">
          {STEP_LABELS[draft.step - 1]}
        </h1>
        <div className="w-full h-1.5 bg-wh-cream rounded-full overflow-hidden">
          <div
            className="h-full bg-wh-coral transition-all duration-300"
            style={{ width: `${(draft.step / TOTAL_STEPS) * 100}%` }}
          />
        </div>
      </div>

      <div className="rounded-xl bg-wh-cream border border-wh-border px-4 py-3 mt-5 flex items-start gap-2.5 text-xs text-wh-navy">
        <Info className="w-4 h-4 text-wh-coral shrink-0 mt-0.5" />
        <span>{t('pendingReviewNotice')}</span>
      </div>

      <form onSubmit={handleSubmit} className="pt-6 space-y-6">
        {draft.step === 1 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PROPERTY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateDraft({ category: cat.id })}
                className={`p-4 rounded-xl border text-start text-sm font-medium transition-colors cursor-pointer ${
                  draft.category === cat.id
                    ? 'border-wh-navy bg-wh-navy text-wh-white'
                    : 'border-wh-border bg-wh-white text-wh-navy hover:bg-wh-cream'
                }`}
              >
                {t(cat.labelKey as never)}
              </button>
            ))}
          </div>
        )}

        {draft.step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">City</span>
              <input
                type="text"
                value={draft.city}
                onChange={(e) => updateDraft({ city: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Region / Governorate</span>
              <input
                type="text"
                value={draft.region}
                onChange={(e) => updateDraft({ region: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Country</span>
              <input
                type="text"
                value={draft.country}
                onChange={(e) => updateDraft({ country: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Property local timezone</span>
              <input
                type="text"
                value={draft.timezone}
                onChange={(e) => updateDraft({ timezone: e.target.value })}
                placeholder="Africa/Tunis"
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
            </label>
          </div>
        )}

        {draft.step === 3 && (
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Property title</span>
              <input
                type="text"
                value={draft.title}
                onChange={(e) => updateDraft({ title: e.target.value })}
                placeholder="Pine Crest Stone Villa"
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
            </label>
            <div className="grid grid-cols-3 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Bedrooms</span>
                <input
                  type="number"
                  min={1}
                  value={draft.bedrooms}
                  onChange={(e) => updateDraft({ bedrooms: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Beds</span>
                <input
                  type="number"
                  min={1}
                  value={draft.beds}
                  onChange={(e) => updateDraft({ beds: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Bathrooms</span>
                <input
                  type="number"
                  min={1}
                  value={draft.bathrooms}
                  onChange={(e) => updateDraft({ bathrooms: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
                />
              </label>
            </div>
          </div>
        )}

        {draft.step === 4 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Maximum guests</span>
              <input
                type="number"
                min={1}
                max={24}
                value={draft.maxGuests}
                onChange={(e) => updateDraft({ maxGuests: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Minimum stay (nights)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={draft.minStayNights}
                onChange={(e) => updateDraft({ minStayNights: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
              />
            </label>
          </div>
        )}

        {draft.step === 5 && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {AMENITIES.map((am) => {
                const active = draft.amenities.includes(am.id);
                return (
                  <button
                    key={am.id}
                    type="button"
                    onClick={() =>
                      updateDraft({
                        amenities: active
                          ? draft.amenities.filter((a) => a !== am.id)
                          : [...draft.amenities, am.id],
                      })
                    }
                    className={`px-3.5 py-2.5 rounded-xl border text-start text-xs font-medium cursor-pointer ${
                      active
                        ? 'bg-wh-navy text-wh-white border-wh-navy'
                        : 'bg-wh-white text-wh-navy border-wh-border'
                    }`}
                  >
                    {t(am.labelKey as never)}
                  </button>
                );
              })}
            </div>
            <label className="block space-y-1 max-w-xs">
              <span className="text-xs font-semibold text-wh-navy">Wi-Fi speed (Mbps)</span>
              <input
                type="number"
                min={0}
                value={draft.wifiMbps}
                onChange={(e) => updateDraft({ wifiMbps: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
              />
            </label>
          </div>
        )}

        {draft.step === 6 && (
          <div className="space-y-4">
            <p className="text-xs text-wh-muted">
              {appMode==='connected'?'Upload your own photos. They remain private until your listing is approved.':'Upload photos directly or add verified image URLs.'} The first image serves as the cover photo.
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                disabled={appMode==='connected'}
                value={photoUrlInput}
                onChange={(e) => setPhotoUrlInput(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
              <button
                type="button"
                onClick={() => {
                  if (appMode==='connected')return;
                  if (!isListingPhoto(photoUrlInput.trim()) || draft.photos.length >= 20) { setPhotoError('Enter a valid image URL; maximum 20 photos.'); return; }
                  updateDraft({ photos: [...draft.photos, photoUrlInput.trim()] });
                  setPhotoUrlInput('');
                }}
                className="px-4 py-2.5 rounded-xl bg-wh-navy text-wh-white text-xs font-semibold inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add URL
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-wh-border bg-wh-cream text-xs font-semibold text-wh-navy cursor-pointer hover:bg-wh-white">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploadingPhoto ? 'Processing photo...' : 'Upload local photo'}</span>
                <input
                  type="file"
                  disabled={uploadingPhoto}
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file || uploadingPhoto || draft.photos.length >= 20) return;
                    setPhotoError('');
                    setUploadingPhoto(true);
                    const res = await processAndStoreLocalPhoto(file, 'property');
                    setUploadingPhoto(false);
                    if (!res.ok) {
                      setPhotoError(res.error);
                      return;
                    }
                    updateDraft({ photos: [...draft.photos, res.dataUrl] });
                    e.target.value = '';
                  }}
                />
              </label>
              <span className="text-[11px] text-wh-muted">JPEG, PNG, or WebP up to 5 MB</span>
            </div>

            {photoError && (
              <div className="text-xs text-wh-error font-medium">{photoError}</div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {draft.photos.map((src, i) => (
                <div
                  key={`${src.slice(0, 32)}-${i}`}
                  className="rounded-xl overflow-hidden border border-wh-border bg-wh-white flex flex-col"
                >
                  <div className="relative aspect-[4/3] bg-wh-cream">
                    <Image
                      src={src}
                      alt={`Listing preview ${i + 1}`}
                      fill
                      unoptimized
                      sizes="(max-width: 640px) 50vw, 180px"
                      className="object-cover"
                    />
                    {i === 0 && (
                      <span className="absolute top-2 start-2 px-2.5 py-1 rounded-full bg-wh-navy text-wh-white text-[10px] font-semibold">
                        {t('coverPhotoBadge')}
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => updateDraft({ photos: removePhotoAt(draft.photos, i) })}
                      className="absolute top-2 end-2 w-7 h-7 rounded-full bg-wh-white text-wh-error flex items-center justify-center shadow-sm cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2 flex items-center justify-between gap-1 text-[11px] border-t border-wh-border">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={i === 0}
                        aria-label={t('moveEarlier')}
                        onClick={() =>
                          updateDraft({ photos: movePhoto(draft.photos, i, i - 1) })
                        }
                        className="p-1 rounded border border-wh-border disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowLeft className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={i === draft.photos.length - 1}
                        aria-label={t('moveLater')}
                        onClick={() =>
                          updateDraft({ photos: movePhoto(draft.photos, i, i + 1) })
                        }
                        className="p-1 rounded border border-wh-border disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() => updateDraft({ photos: setCoverPhoto(draft.photos, i) })}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full border border-wh-border text-wh-navy font-medium hover:bg-wh-cream cursor-pointer"
                      >
                        <Star className="w-3 h-3 text-wh-coral" />
                        <span>{t('setAsCoverPhoto')}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {draft.step === 7 && (
          <div className="space-y-5">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">
                Editorial description (min 30 characters)
              </span>
              <textarea
                rows={5}
                value={draft.description}
                onChange={(e) => updateDraft({ description: e.target.value })}
                placeholder="Describe the architecture, natural light, surroundings, and quiet comforts..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
              />
            </label>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-wh-navy">Key highlights</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newHighlightInput}
                  onChange={(e) => setNewHighlightInput(e.target.value)}
                  placeholder="Add a highlight (e.g. Private infinity pool)"
                  className="flex-1 px-3.5 py-2 rounded-xl border border-wh-border text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newHighlightInput.trim()) return;
                    updateDraft({ highlights: [...draft.highlights, newHighlightInput.trim()] });
                    setNewHighlightInput('');
                  }}
                  className="px-4 py-2 rounded-xl bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {draft.highlights.map((h, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-wh-cream border border-wh-border text-xs text-wh-navy"
                  >
                    <span>{h}</span>
                    {draft.highlights.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            highlights: draft.highlights.filter((_, idx) => idx !== i),
                          })
                        }
                        className="text-wh-muted hover:text-wh-error cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        {draft.step === 8 && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Base nightly price ({PRICE_CURRENCY})</span>
                <input
                  type="number"
                  min={15 * CURRENCIES[PRICE_CURRENCY].demoRateFromUsd}
                  step={PRICE_STEP}
                  value={draft.nightlyUsd}
                  onChange={(e) => updateDraft({ nightlyUsd: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Cleaning fee ({PRICE_CURRENCY})</span>
                <input
                  type="number"
                  min={0}
                  step={PRICE_STEP}
                  value={draft.cleaningFeeUsd}
                  onChange={(e) => updateDraft({ cleaningFeeUsd: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm tabular-nums"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-wh-border p-4 space-y-3 bg-wh-cream/50">
              <div className="text-xs font-semibold text-wh-navy">{t('seasonalRatesLabel')}</div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={seasonLabel}
                  onChange={(e) => setSeasonLabel(e.target.value)}
                  placeholder="Summer peak"
                  className="px-3 py-2 rounded-xl border border-wh-border bg-wh-white text-xs"
                />
                <input
                  type="date"
                  value={seasonStart}
                  onChange={(e) => setSeasonStart(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-wh-border bg-wh-white text-xs"
                />
                <input
                  type="date"
                  value={seasonEnd}
                  onChange={(e) => setSeasonEnd(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-wh-border bg-wh-white text-xs"
                />
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min={15 * CURRENCIES[PRICE_CURRENCY].demoRateFromUsd}
                    step={PRICE_STEP}
                    value={seasonPriceUsd}
                    onChange={(e) => setSeasonPriceUsd(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-wh-border bg-wh-white text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!seasonLabel.trim() || !seasonStart || !seasonEnd || seasonEnd < seasonStart) {
                        return;
                      }
                      const rule: SeasonalRate = {
                        id: `season-${Date.now()}`,
                        label: seasonLabel.trim(),
                        startDate: seasonStart,
                        endDate: seasonEnd,
                        nightlyMinor: majorToMinor(seasonPriceUsd,PRICE_CURRENCY),
                      };
                      if (!validateSeasonalRates([...draft.seasonalRates, rule])) { setError('Seasonal dates must not overlap and prices must be positive.'); return; }
                            updateDraft({ seasonalRates: [...draft.seasonalRates, rule] });
                      setSeasonLabel('');
                      setSeasonStart('');
                      setSeasonEnd('');
                    }}
                    className="px-3 py-2 rounded-xl bg-wh-navy text-wh-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Add
                  </button>
                </div>
              </div>
              {draft.seasonalRates.length > 0 && (
                <div className="space-y-1.5">
                  {draft.seasonalRates.map((sr) => (
                    <div
                      key={sr.id}
                      className="flex items-center justify-between text-xs bg-wh-white border border-wh-border rounded-xl px-3 py-2"
                    >
                      <span>
                        <strong>{sr.label}</strong> ({sr.startDate} → {sr.endDate}) · $
                        {minorToMajor(sr.nightlyMinor,PRICE_CURRENCY).toFixed(CURRENCIES[PRICE_CURRENCY].minorDigits)}/night
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            seasonalRates: draft.seasonalRates.filter((item) => item.id !== sr.id),
                          })
                        }
                        className="text-wh-error font-medium cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {draft.step === 9 && (
          <div className="space-y-4">
            <label className="flex items-center justify-between p-4 rounded-xl border border-wh-border cursor-pointer">
              <div>
                <div className="text-sm font-semibold text-wh-navy">Instant booking confirmation</div>
                <div className="text-xs text-wh-muted">
                  Allow reservation requests to confirm automatically when dates are free.
                </div>
              </div>
              <input
                type="checkbox"
                checked={draft.instantBook}
                onChange={(e) => updateDraft({ instantBook: e.target.checked })}
                className="w-5 h-5 accent-wh-navy"
              />
            </label>
            <div className="space-y-2">
              <div className="text-xs font-semibold text-wh-navy">Optional initial blocked dates</div>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={newBlockDate}
                  onChange={(e) => setNewBlockDate(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-wh-border text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newBlockDate || newBlockDate < getTodayIsoInTimezone(draft.timezone)) { setError('Choose today or a future date.'); return; }
                    updateDraft({
                      blockedInitialDates: Array.from(
                        new Set([...draft.blockedInitialDates, newBlockDate])
                      ),
                    });
                    setNewBlockDate('');
                  }}
                  className="px-4 py-2 rounded-xl bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                >
                  Block date
                </button>
              </div>
              {draft.blockedInitialDates.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {draft.blockedInitialDates.map((d) => (
                    <span
                      key={d}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-wh-cream border border-wh-border text-xs"
                    >
                      <span>{d}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateDraft({
                            blockedInitialDates: draft.blockedInitialDates.filter((x) => x !== d),
                          })
                        }
                        className="text-wh-muted hover:text-wh-error cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {draft.step === 10 && (
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Cancellation policy</span>
              <select
                value={draft.cancellationPolicy}
                onChange={(e) =>
                  updateDraft({
                    cancellationPolicy: e.target.value as 'flexible' | 'moderate' | 'strict',
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm bg-wh-white"
              >
                <option value="flexible">Flexible (24h notice)</option>
                <option value="moderate">Moderate (5 days notice)</option>
                <option value="strict">Strict (14 days notice)</option>
              </select>
            </label>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-wh-navy">House rules</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newRuleInput}
                  onChange={(e) => setNewRuleInput(e.target.value)}
                  placeholder="Add a house rule..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-wh-border text-sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newRuleInput.trim()) return;
                    updateDraft({ houseRules: [...draft.houseRules, newRuleInput.trim()] });
                    setNewRuleInput('');
                  }}
                  className="px-4 py-2 rounded-xl bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                >
                  Add
                </button>
              </div>
              <ul className="space-y-1.5 text-sm text-wh-navy">
                {draft.houseRules.map((r, i) => (
                  <li key={i} className="flex items-center justify-between py-1 border-b border-wh-border">
                    <span>{r}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateDraft({
                          houseRules: draft.houseRules.filter((_, idx) => idx !== i),
                        })
                      }
                      className="text-xs text-wh-error cursor-pointer"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {draft.step === 11 && (
          <div className="space-y-5">
            <div className="rounded-2xl border border-wh-border bg-wh-cream p-5 space-y-2 text-sm">
              <div className="font-serif-display text-2xl font-bold text-wh-navy">
                {draft.title || 'Untitled stay'}
              </div>
              <div className="text-wh-muted">
                {draft.category} · {draft.city}, {draft.region}, {draft.country}
              </div>
              <div>
                {draft.bedrooms} bedrooms · {draft.beds} beds · {draft.bathrooms} baths · Up to{' '}
                {draft.maxGuests} guests
              </div>
              <div className="font-semibold tabular-nums">
                {draft.nightlyUsd} {PRICE_CURRENCY} / night · {draft.cleaningFeeUsd} {PRICE_CURRENCY} cleaning fee
                {draft.seasonalRates.length > 0 &&
                  ` · ${draft.seasonalRates.length} seasonal rate(s)`}
              </div>
              <p className="text-wh-muted pt-2">{draft.description}</p>
            </div>

            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.confirmDemoTruthfulness}
                onChange={(e) =>
                  updateDraft({ confirmDemoTruthfulness: e.target.checked })
                }
                className="mt-1 w-5 h-5 accent-wh-navy"
              />
              <span className="text-xs text-wh-navy leading-relaxed">
                I confirm the listing details, capacity, and house rules are accurate and ready to enter moderation review.
              </span>
            </label>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-wh-error/40 bg-wh-error/5 px-4 py-2.5 text-xs font-medium text-wh-error"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-wh-border">
          <button
            type="button"
            onClick={handleBack}
            disabled={draft.step === 1}
            className="px-5 py-2.5 rounded-full border border-wh-border text-sm font-semibold text-wh-navy disabled:opacity-40 cursor-pointer"
          >
            {t('back')}
          </button>

          <div className="flex items-center gap-2.5">
            {draft.step >= 3 && (
              <button
                type="button"
                onClick={handleSaveDraft}
                className="px-5 py-2.5 rounded-full border border-wh-border text-xs font-semibold text-wh-navy hover:bg-wh-cream cursor-pointer"
              >
                {t('saveDraft')}
              </button>
            )}
            {draft.step < TOTAL_STEPS ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 rounded-full bg-wh-navy hover:bg-wh-navy/90 text-wh-white text-sm font-semibold cursor-pointer"
              >
                {t('next')}
              </button>
            ) : (
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-wh-coral hover:bg-wh-coral-hover text-wh-white text-sm font-semibold cursor-pointer"
              >
                {t('submitForReview')}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
