'use client';

import Image from 'next/image';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Calendar,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Edit3,
  ExternalLink,
  Home,
  Inbox,
  LayoutDashboard,
  Plus,
  Settings,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { buildHostReport,downloadCsv,nativeMoney,reservationCsv,safeCsv } from '@/lib/host-report';
import { AMENITIES, PROPERTY_CATEGORIES, CURRENCIES } from '@/config/platform';
import type {
  AmenityKey,
  Property,
  PropertyCategory,
  Reservation,
  ReservationStatus,
  SeasonalRate,
} from '@/data/types';
import { useApp } from '@/i18n/context';
import { eachNight, getTodayIsoInTimezone } from '@/lib/dates';
import { CalendarSubscription } from '@/components/CalendarSubscription';
import { CalendarImport } from '@/components/CalendarImport';
import { mayTransitionLocalReservation } from '@/lib/local-access';
import { isListingPhoto, listingSubmissionError } from '@/lib/schemas';
import { majorToMinor, minorToMajor } from '@/lib/currency';
import { processAndStoreLocalPhoto } from '@/lib/indexeddb';
import { movePhoto, removePhotoAt, setCoverPhoto } from '@/lib/photos';
import { getNightlyRateForDate, validateSeasonalRates } from '@/lib/pricing';
import {
  ALLOWED_RESERVATION_TRANSITIONS,
  computeHostAnalytics,
} from '@/lib/reservations';

type SectionId =
  | 'overview'
  | 'properties'
  | 'reservations'
  | 'calendar'
  | 'analytics'
  | 'pricing'
  | 'subscription'
  | 'messages'
  | 'settings';

export default function HostDashboardPage() {
  const {
    appMode,
    hydrated,
    connectedError,
    locale,
    t,
    user,
    hosts,
    properties,
    reservations,
    blockedDates,
    threads,
    platformSettings,
    formatPrice,
    activateHostProfile,
    updateHostProfile,
    updatePropertyOverride,
    transitionReservation,
    toggleBlockedDate,
    setInventoryRange,
    sendMessage,
    pushToast,
  } = useApp();

  const [section, setSection] = useState<SectionId>('overview');
  const [resFilter, setResFilter] = useState<string>('all');
  const [calPropId, setCalPropId] = useState<string>('');
  const [calMonthOffset, setCalMonthOffset] = useState(0);
  const [reportMonth,setReportMonth]=useState(()=>new Date().toISOString().slice(0,7));
  const [rangeStart,setRangeStart]=useState('');const [rangeEnd,setRangeEnd]=useState('');const [rangeBusy,setRangeBusy]=useState(false);
  const [selectedBookedRes, setSelectedBookedRes] = useState<Reservation | null>(null);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Pricing & seasonal rate inline state
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraftMajor, setPriceDraftMajor] = useState<number>(150);
  const [cleaningDraftMajor, setCleaningDraftMajor] = useState<number>(40);
  const [offerDraftPct, setOfferDraftPct] = useState<number>(0);
  const [seasonLabel, setSeasonLabel] = useState('');
  const [seasonStart, setSeasonStart] = useState('');
  const [seasonEnd, setSeasonEnd] = useState('');
  const [seasonMajor, setSeasonMajor] = useState(190);

  // Property Editor Modal state
  const [editingPropId, setEditingPropId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<PropertyCategory>('villa');
  const [editCity, setEditCity] = useState('');
  const [editRegion, setEditRegion] = useState('');
  const [editCountry, setEditCountry] = useState('');
  const [editBedrooms, setEditBedrooms] = useState(1);
  const [editBeds, setEditBeds] = useState(1);
  const [editBathrooms, setEditBathrooms] = useState(1);
  const [editMaxGuests, setEditMaxGuests] = useState(2);
  const [editMinStay, setEditMinStay] = useState(1);
  const [editDescription, setEditDescription] = useState('');
  const [editWifiMbps, setEditWifiMbps] = useState(100);
  const [editInstantBook, setEditInstantBook] = useState(true);
  const [editPolicy, setEditPolicy] = useState<'flexible' | 'moderate' | 'strict'>('moderate');
  const [editAmenities, setEditAmenities] = useState<AmenityKey[]>([]);
  const [editImages, setEditImages] = useState<string[]>([]);
  const [editPhotoUrl, setEditPhotoUrl] = useState('');
  const [editPhotoBusy, setEditPhotoBusy] = useState(false);

  // Host Settings draft state
  const [settingsHostId, setSettingsHostId] = useState<string | null>(null);
  const [hostNameDraft, setHostNameDraft] = useState('');
  const [hostCityDraft, setHostCityDraft] = useState('');
  const [hostCountryDraft, setHostCountryDraft] = useState('');
  const [hostBioDraft, setHostBioDraft] = useState('');
  const [hostLangDraft, setHostLangDraft] = useState('');
  const [hostAvatarDraft, setHostAvatarDraft] = useState('');
  const [avatarBusy, setAvatarBusy] = useState(false);

  const activeHost = useMemo(() => {
    return user && user.status !== 'suspended' ? hosts.find((h) => h.id === user.hostId && (appMode==='connected' || h.status !== 'suspended')) ?? null : null;
  }, [appMode, hosts, user]);

  const activeHostId = activeHost?.id ?? '';

  const hostProperties = useMemo(
    () => properties.filter((p) => p.hostId === activeHostId && p.status !== 'archived'),
    [properties, activeHostId]
  );

  const hostPropIds = useMemo(
    () => new Set(hostProperties.map((p) => p.id)),
    [hostProperties]
  );

  const hostReservations = useMemo(
    () => reservations.filter((r) => hostPropIds.has(r.propertyId)),
    [reservations, hostPropIds]
  );

  const filteredReservations = useMemo(
    () =>
      resFilter === 'all'
        ? hostReservations
        : hostReservations.filter((r) => r.status === resFilter),
    [hostReservations, resFilter]
  );

  const analytics = useMemo(
    () => computeHostAnalytics(activeHostId, properties, reservations),
    [activeHostId, properties, reservations]
  );

  const report=useMemo(()=>buildHostReport(activeHostId,properties,reservations,reportMonth),[activeHostId,properties,reservations,reportMonth]);

  const hostThreads = useMemo(
    () => threads.filter((th) => th.hostId === activeHostId),
    [threads, activeHostId]
  );

  const uniqueGuests = useMemo(() => {
    const map = new Map<
      string,
      { name: string; email: string; stays: number; lastCheckIn: string }
    >();
    for (const r of hostReservations) {
      const key = r.guestEmail.toLowerCase();
      const prev = map.get(key);
      if (prev) {
        prev.stays += 1;
        if (r.checkIn > prev.lastCheckIn) prev.lastCheckIn = r.checkIn;
      } else {
        map.set(key, {
          name: r.guestName,
          email: r.guestEmail,
          stays: 1,
          lastCheckIn: r.checkIn,
        });
      }
    }
    return Array.from(map.values());
  }, [hostReservations]);

  const activeCalProp: Property | undefined = useMemo(
    () => hostProperties.find((p) => p.id === calPropId) ?? hostProperties[0],
    [hostProperties, calPropId]
  );

  const bookedNightMap = useMemo(() => {
    const map = new Map<string, Reservation>();
    if (!activeCalProp) return map;
    for (const r of hostReservations) {
      if (
        r.propertyId === activeCalProp.id &&
        (r.status === 'accepted' || r.status === 'confirmed')
      ) {
        for (const d of eachNight(r.checkIn, r.checkOut)) {
          map.set(d, r);
        }
      }
    }
    return map;
  }, [activeCalProp, hostReservations]);

  const blockedNightSet = useMemo(() => {
    const set = new Set<string>();
    if (!activeCalProp) return set;
    for (const b of blockedDates) {
      if (b.propertyId === activeCalProp.id) set.add(b.date);
    }
    return set;
  }, [activeCalProp, blockedDates]);

  const editingProp = useMemo(
    () => hostProperties.find((p) => p.id === editingPropId) ?? null,
    [hostProperties, editingPropId]
  );

  const openPropertyEditor = (p: Property) => {
    setEditingPropId(p.id);
    setEditTitle(p.title);
    setEditCategory(p.category);
    setEditCity(p.city);
    setEditRegion(p.region);
    setEditCountry(p.country);
    setEditBedrooms(p.bedrooms);
    setEditBeds(p.beds);
    setEditBathrooms(p.bathrooms);
    setEditMaxGuests(p.maxGuests);
    setEditMinStay(p.minStayNights);
    setEditDescription(p.description);
    setEditWifiMbps(p.wifiMbps ?? 0);
    setEditInstantBook(p.instantBook);
    setEditPolicy(p.cancellationPolicy);
    setEditAmenities(p.amenities);
    setEditImages(p.images);
    setEditPhotoUrl('');
  };

  const openHostSettings = () => {
    if (!activeHost) return;
    setSettingsHostId(activeHost.id);
    setHostNameDraft(activeHost.name);
    setHostCityDraft(activeHost.city);
    setHostCountryDraft(activeHost.country);
    setHostBioDraft(activeHost.bio);
    setHostLangDraft(activeHost.languages.join(', '));
    setHostAvatarDraft(activeHost.avatarUrl);
  };

  const navItems: {
    id: SectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'properties', label: `My properties (${hostProperties.length})`, icon: Home },
    { id: 'reservations', label: `Reservations (${hostReservations.length})`, icon: Users },
    { id: 'calendar', label: 'Availability calendar', icon: Calendar },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'pricing', label: 'Pricing & offers', icon: Tag },
    { id: 'subscription', label: 'Subscription', icon: CreditCard },
    { id: 'messages', label: `Guests & messages (${hostThreads.length})`, icon: Inbox },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const baseDate = new Date();
  const displayMonth = new Date(
    Date.UTC(baseDate.getUTCFullYear(), baseDate.getUTCMonth() + calMonthOffset, 1)
  );
  const year = displayMonth.getUTCFullYear();
  const month = displayMonth.getUTCMonth();
  const firstWeekday = displayMonth.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const monthTitle = displayMonth.toLocaleDateString(locale === 'ar' ? 'ar-TN' : locale, {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });

  const calCells: Array<{ iso: string; day: number } | null> = [];
  for (let i = 0; i < firstWeekday; i++) calCells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    calCells.push({
      iso: `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      day: d,
    });
  }

  if (!hydrated) return <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 min-h-[70vh] text-sm text-wh-muted" role="status">Loading your workspace…</div>;

  if (!activeHost) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14 min-h-[70vh] space-y-4">
        <div className="rounded-2xl border border-wh-border bg-wh-white p-8 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
            Host Workspace
          </div>
          <h1 className="font-serif-display text-3xl font-bold text-wh-navy">
            {t('hostDashTitle')}
          </h1>
          <p className="text-sm text-wh-muted leading-relaxed">
            {connectedError && appMode==='connected' ? connectedError : user
              ? 'Your account does not yet have an active host profile.'
              : 'Sign in with a host account to access your workspace.'}
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href={user ? '/account' : '/auth/signin'}
              className="px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
            >
              {user ? 'Return to account' : t('navSignIn')}
            </Link>
            {user && !user.hostId && <button type="button" onClick={() => void activateHostProfile({ city: 'Tunis', country: 'Tunisia', bio: '' })} className="px-5 py-2.5 rounded-full border border-wh-border text-wh-navy text-xs font-semibold">{t('activateHostProfile')}</button>}
          </div>
        </div>
      </div>
    );
  }

  const hostingRestricted=appMode==='connected' && (activeHost.status==='suspended' || !user?.roles?.includes('host'));
  const currentPlan =
    platformSettings.plans.find((pl) => pl.id === activeHost?.planId) ??
    platformSettings.plans[0];

  return (
    <div className="wh-workspace max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-8 min-h-[75vh]">
      {/* Top Bar */}
      <div className="wh-workspace-heading flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
            Host Workspace
          </div>
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-wh-navy">
            {t('hostDashTitle')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-wh-muted">
            <span>Host profile:</span>
            <select
              value={activeHost?.id ?? ''}
              onChange={() => setSettingsHostId(null)}
              className="px-3 py-1.5 rounded-full border border-wh-border bg-wh-white text-wh-navy font-medium text-xs"
            >
              {hosts.filter((h) => h.id === activeHost.id).map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.city})
                </option>
              ))}
            </select>
          </label>

          {activeHost && (
            <Link
              href={`/hosts/${activeHost.slug}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-wh-border text-xs font-semibold text-wh-navy hover:bg-wh-cream"
            >
              <span>Storefront</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}

          {!hostingRestricted && <Link
            href="/host/onboarding"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-wh-coral hover:bg-wh-coral-hover text-wh-white text-xs font-semibold"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New property</span>
          </Link>}
        </div>
      </div>

      {hostingRestricted && <div className="mt-4 rounded-xl border border-wh-border p-4 text-sm text-wh-muted" role="status">Hosting is restricted. You can review existing reservations and records. Contact support for restoration and listing approval.</div>}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        {/* Sidebar */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Host dashboard sections"
            className="wh-workspace-nav flex lg:flex-col gap-1.5 overflow-x-auto no-scrollbar"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSection(item.id);
                    if (item.id === 'settings') openHostSettings();
                  }}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-wh-navy text-wh-white'
                      : 'text-wh-navy hover:bg-wh-cream'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {section === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <div className="rounded-2xl border border-wh-border p-5">
                  <div className="text-xs text-wh-muted">Properties</div>
                  <div className="text-2xl font-bold text-wh-navy tabular-nums mt-1">
                    {analytics.totalProperties} ({analytics.publishedProperties} published)
                  </div>
                </div>
                <div className="rounded-2xl border border-wh-border p-5">
                  <div className="text-xs text-wh-muted">Active / pending reservations</div>
                  <div className="text-2xl font-bold text-wh-navy tabular-nums mt-1">
                    {analytics.activeReservations} ({analytics.pendingRequests} pending)
                  </div>
                </div>
                <div className="rounded-2xl border border-wh-border p-5">
                  <div className="text-xs text-wh-muted">Upcoming check-ins / outs</div>
                  <div className="text-2xl font-bold text-wh-navy tabular-nums mt-1">
                    {analytics.upcomingCheckIns} / {analytics.upcomingCheckOuts}
                  </div>
                </div>
                <div className="rounded-2xl border border-wh-border p-5">
                  <div className="text-xs text-wh-muted">{t('reservationValueLabel')}</div>
                  <div className="text-2xl font-bold text-wh-navy tabular-nums mt-1">
                    {formatPrice(analytics.reservationValueMinor, 'USD')}
                  </div>
                </div>
                <div className="rounded-2xl border border-wh-border p-5">
                  <div className="text-xs text-wh-muted">{t('collectedRevenueLabel')}</div>
                  <div className="text-2xl font-bold text-wh-navy tabular-nums mt-1">
                    {formatPrice(analytics.collectedRevenueMinor, 'USD')}
                  </div>
                  <div className="text-[11px] text-wh-muted mt-0.5">
                    {t('collectedRevenueZeroNote')}
                  </div>
                </div>
                <div className="rounded-2xl border border-wh-border p-5">
                  <div className="text-xs text-wh-muted">Calendar-month occupancy · Reference average rate</div>
                  <div className="text-2xl font-bold text-wh-navy tabular-nums mt-1">
                    {analytics.occupancyPercent}% ·{' '}
                    {formatPrice(analytics.averageNightlyRateMinor, 'USD')}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-wh-border p-5 space-y-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Recent reservations
                </h2>
                {hostReservations.length === 0 ? (
                  <p className="text-sm text-wh-muted">No reservations yet for this host.</p>
                ) : (
                  <div className="divide-y divide-wh-border">
                    {hostReservations.slice(0, 5).map((r) => (
                      <div
                        key={r.id}
                        className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm"
                      >
                        <div>
                          <span className="font-semibold text-wh-navy">{r.propertyTitle}</span>
                          <span className="text-wh-muted"> · {r.guestName} · </span>
                          <span className="tabular-nums text-wh-muted">
                            {r.checkIn} → {r.checkOut}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 tabular-nums">
                          <span className="text-xs font-semibold uppercase text-wh-navy">
                            {r.status}
                          </span>
                          <span className="font-bold text-wh-navy">
                            {formatPrice(r.totalMinor, r.currencyCode)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'properties' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                    My properties
                  </h2>
                  {currentPlan && (
                    <p className="text-xs text-wh-muted">
                      {hostProperties.length} of {currentPlan.maxProperties} properties on{' '}
                      <strong>{currentPlan.name}</strong> plan.
                    </p>
                  )}
                </div>
                {!hostingRestricted && <Link
                  href="/host/onboarding"
                  className="px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
                >
                  + Create listing
                </Link>}
              </div>
              <div className="border border-wh-border rounded-2xl overflow-x-auto">
                <table className="w-full text-start text-sm">
                  <thead className="bg-wh-cream text-xs text-wh-muted border-b border-wh-border">
                    <tr>
                      <th className="py-3 px-4 text-start">Property</th>
                      <th className="py-3 px-4 text-start">Status</th>
                      <th className="py-3 px-4 text-end">Nightly</th>
                      <th className="py-3 px-4 text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-wh-border">
                    {hostProperties.map((p) => (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <Link
                            href={`/stays/${p.slug}`}
                            className="font-semibold text-wh-navy hover:text-wh-coral"
                          >
                            {p.title}
                          </Link>
                          <div className="text-xs text-wh-muted">
                            {p.city}, {p.country}
                          </div>
                          {(p.moderationNote || p.rejectionReason) && (
                            <div className="mt-1 text-xs text-wh-coral font-medium">
                              Moderator note: {p.moderationNote || p.rejectionReason}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold uppercase text-wh-navy whitespace-nowrap">
                          {p.status.replace('_', ' ')}
                        </td>
                        <td className="py-3 px-4 text-end tabular-nums font-medium">
                          {formatPrice(p.baseNightlyMinor, p.currencyCode)}
                        </td>
                        <td className="py-3 px-4 text-end space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openPropertyEditor(p)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-full border border-wh-border text-xs font-medium text-wh-navy hover:bg-wh-cream cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>{t('editPropertyLabel')}</span>
                          </button>

                          {p.status === 'published' && (
                            <button
                              type="button"
                              onClick={() => {
                                updatePropertyOverride(
                                  p.id,
                                  { status: 'paused' },
                                  {
                                    actor: activeHost.name,
                                    action: 'Property paused',
                                    details: 'Host paused listing visibility',
                                  }
                                );
                                pushToast(`${p.title} paused`, 'info');
                              }}
                              className="px-3 py-1 rounded-full border border-wh-border text-xs font-medium cursor-pointer"
                            >
                              Pause
                            </button>
                          )}
                          {(p.status === 'draft' ||
                            p.status === 'paused' ||
                            p.status === 'changes_requested' ||
                            p.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => {
                                const error = p.status === 'draft' ? listingSubmissionError(p) : null;
                                if (error) { pushToast(error, 'error'); return; }
                                updatePropertyOverride(
                                  p.id,
                                  { status: 'pending_review', moderationNote: undefined },
                                  {
                                    actor: activeHost.name,
                                    action: 'Submitted for review',
                                    details: 'Host submitted listing to admin review',
                                  }
                                );
                                pushToast(`${p.title} submitted for admin review`, 'success');
                              }}
                              className="px-3 py-1 rounded-full bg-wh-navy text-wh-white text-xs font-medium cursor-pointer"
                            >
                              Submit for review
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {section === 'reservations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Reservations
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {['all', 'pending', 'accepted', 'confirmed', 'completed', 'declined', 'cancelled'].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setResFilter(st)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize cursor-pointer ${
                          resFilter === st
                            ? 'bg-wh-navy text-wh-white'
                            : 'bg-wh-cream text-wh-navy'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="flex justify-end"><button type="button" disabled={!filteredReservations.length} onClick={()=>downloadCsv('wonderhost-reservations.csv',reservationCsv(filteredReservations))} className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold disabled:opacity-40">Export filtered reservations CSV</button></div>
              {filteredReservations.length === 0 ? (
                <p className="text-sm text-wh-muted">No reservations matching this filter.</p>
              ) : (
                <div className="space-y-3">
                  {filteredReservations.map((r) => {
                    const nextActions = (ALLOWED_RESERVATION_TRANSITIONS[r.status] ?? []).filter((next) => mayTransitionLocalReservation(r, next, user, getTodayIsoInTimezone(properties.find((prop) => prop.id === r.propertyId)?.timezone ?? 'UTC')));
                    return (
                      <div
                        key={r.id}
                        className="border border-wh-border rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="text-xs font-semibold uppercase text-wh-coral">
                            {r.status} · {appMode==='connected'?'Reservation':t('demoRequestTag')}
                          </div>
                          <div className="font-serif-display text-xl font-semibold text-wh-navy">
                            {r.propertyTitle}
                          </div>
                          <div className="text-xs text-wh-muted tabular-nums">
                            {r.guestName} ({r.guestEmail}) · {r.checkIn} → {r.checkOut} ({r.nights}{' '}
                            nights)
                          </div>
                          {r.messageToHost && (
                            <p className="text-xs text-wh-navy italic">&ldquo;{r.messageToHost}&rdquo;</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span className="text-sm font-bold text-wh-navy tabular-nums me-2">
                            {formatPrice(r.totalMinor, r.currencyCode)}
                          </span>
                          {nextActions.map((nextSt: ReservationStatus) => (
                            <button
                              key={nextSt}
                              type="button"
                              onClick={() =>
                                transitionReservation(r.id, nextSt, activeHost.name)
                              }
                              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize cursor-pointer ${
                                nextSt === 'declined' || nextSt === 'cancelled'
                                  ? 'border border-wh-error text-wh-error hover:bg-wh-error/5'
                                  : 'bg-wh-navy text-wh-white hover:bg-wh-navy/90'
                              }`}
                            >
                              {nextSt === 'accepted'
                                ? 'Accept'
                                : nextSt === 'declined'
                                ? 'Decline'
                                : nextSt === 'confirmed'
                                ? t('confirmBookingAction')
                                : nextSt === 'completed'
                                ? t('markCompletedAction')
                                : 'Cancel'}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {section === 'calendar' && activeCalProp && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                    Availability calendar
                  </h2>
                  <p className="text-xs text-wh-muted">
                    Click an open date to block/unblock. Click a booked date to inspect the reservation.
                  </p>
                </div>
                <select
                  value={activeCalProp.id}
                  onChange={(e) => {
                    setCalPropId(e.target.value);
                    setSelectedBookedRes(null);
                  }}
                  className="px-3.5 py-2 rounded-full border border-wh-border text-xs font-semibold text-wh-navy bg-wh-white"
                >
                  {hostProperties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              {appMode==='connected' && <div className="rounded-xl border border-wh-border p-4 space-y-2"><a href={'/api/calendar/export?propertyId='+encodeURIComponent(activeCalProp.id)} className="inline-flex rounded-full border border-wh-navy px-4 py-2 text-sm font-semibold">Export availability (.ics)</a><p className="text-xs text-wh-muted">Download a private 365-day snapshot of unavailable nights for your calendar. Import it manually in another platform; this is not automatic synchronization. No guest details are included.</p></div>}
              {appMode==='connected' && <CalendarSubscription key={activeCalProp.id} propertyId={activeCalProp.id}/>}
              {appMode==='connected' && <CalendarImport key={'import-'+activeCalProp.id} propertyId={activeCalProp.id}/>}
              {appMode==='connected' && <form className="border border-wh-border rounded-2xl p-4 flex flex-wrap items-end gap-3" onSubmit={e=>e.preventDefault()}>
                <label className="text-xs font-semibold space-y-1"><span>From</span><input aria-label="Range start" type="date" min={getTodayIsoInTimezone(activeCalProp.timezone)} value={rangeStart} onChange={e=>setRangeStart(e.target.value)} className="block border border-wh-border rounded-lg px-3 py-2"/></label>
                <label className="text-xs font-semibold space-y-1"><span>Until (exclusive)</span><input aria-label="Range end" type="date" min={rangeStart || getTodayIsoInTimezone(activeCalProp.timezone)} value={rangeEnd} onChange={e=>setRangeEnd(e.target.value)} className="block border border-wh-border rounded-lg px-3 py-2"/></label>
                {[false,true].map(available=><button key={String(available)} type="button" disabled={rangeBusy || !rangeStart || !rangeEnd || rangeEnd<=rangeStart} className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold disabled:opacity-40" onClick={async()=>{setRangeBusy(true);try{await setInventoryRange(activeCalProp.id,rangeStart,rangeEnd,available);}catch{pushToast('Unable to update dates','error');}finally{setRangeBusy(false);}}}>{available?'Unblock range':'Block range'}</button>)}
                <p className="w-full text-xs text-wh-muted">Existing reservations are protected. Unblocking removes manual daily blocks only.</p>
              </form>}
              <div className="border border-wh-border rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={calMonthOffset === 0}
                    aria-label={t('previousMonth')}
                    onClick={() => setCalMonthOffset((m) => Math.max(0, m - 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center cursor-pointer"
                  >
                    <ChevronLeft className="rtl:rotate-180 w-4 h-4" />
                  </button>
                  <span className="font-semibold text-sm text-wh-navy">{monthTitle}</span>
                  <button
                    type="button"
                    aria-label={t('nextMonth')}
                    disabled={calMonthOffset>=12}
                    onClick={() => setCalMonthOffset((m) => Math.min(12,m + 1))}
                    className="w-9 h-9 rounded-full border border-wh-border flex items-center justify-center cursor-pointer"
                  >
                    <ChevronRight className="rtl:rotate-180 w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-semibold text-wh-muted">
                  {Array.from({length:7}, (_, i) => new Date(2024, 0, 7+i).toLocaleDateString(locale === 'ar' ? 'ar-TN' : locale, {weekday:'short'})).map((d) => (
                    <div key={d}>{d}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {calCells.map((cell, idx) => {
                    if (!cell) return <div key={`e-${idx}`} className="h-14" />;
                    const bookedRes = bookedNightMap.get(cell.iso);
                    const isBlocked = blockedNightSet.has(cell.iso);
                    const nightRate = getNightlyRateForDate(activeCalProp, cell.iso);
                    return (
                      <button
                        key={cell.iso}
                        type="button"
                        disabled={!bookedRes && cell.iso<getTodayIsoInTimezone(activeCalProp.timezone)}
                        onClick={() => {
                          if (bookedRes) {
                            setSelectedBookedRes(bookedRes);
                            return;
                          }
                          setSelectedBookedRes(null);
                          toggleBlockedDate(activeCalProp.id, cell.iso, 'Host manual block');
                        }}
                        className={`h-14 rounded-xl border text-xs flex flex-col items-center justify-center tabular-nums cursor-pointer transition-colors ${
                          bookedRes
                            ? 'bg-wh-navy text-wh-white border-wh-navy'
                            : isBlocked
                            ? 'bg-wh-cream text-wh-error border-wh-error/40 line-through'
                            : 'bg-wh-white text-wh-navy border-wh-border hover:bg-wh-cream'
                        }`}
                      >
                        <span className="font-semibold">{cell.day}</span>
                        {bookedRes ? (
                          <span className="text-[9px]">Booked</span>
                        ) : isBlocked ? (
                          <span className="text-[9px]">Blocked</span>
                        ) : (
                          <span className="text-[9px] text-wh-muted">
                            {formatPrice(nightRate, activeCalProp.currencyCode)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedBookedRes && (
                  <div className="rounded-xl bg-wh-cream border border-wh-border p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-semibold text-wh-navy">
                        {selectedBookedRes.guestName}
                      </span>{' '}
                      · {selectedBookedRes.checkIn} → {selectedBookedRes.checkOut} ·{' '}
                      <span className="uppercase font-semibold text-wh-coral">
                        {selectedBookedRes.status}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSection('reservations')}
                      className="px-3.5 py-1.5 rounded-full bg-wh-navy text-wh-white font-semibold cursor-pointer"
                    >
                      Manage reservation
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'analytics' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div><h2 className="font-serif-display text-2xl font-semibold text-wh-navy">Performance analytics</h2><p className="text-xs text-wh-muted">Current portfolio · selected calendar month · reservation quotes, not collected revenue.</p></div>
                <label className="text-xs font-semibold">Report month <input aria-label="Report month" type="month" min="2000-01" max="2100-12" value={reportMonth} onChange={e=>setReportMonth(e.target.value)} className="ms-2 border border-wh-border rounded-xl px-3 py-2"/></label>
              </div>
              {report && <>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {[['Booked nights',report.booked],['Calendar capacity',report.capacity],['Calendar occupancy',report.occupancy+'%']].map(([label,value])=><div key={label} className="rounded-2xl border border-wh-border p-4"><p className="text-xs text-wh-muted">{label}</p><p className="text-2xl font-bold text-wh-navy tabular-nums">{value}</p></div>)}
                </div>
                <p className="text-xs text-wh-muted">Occupancy uses all calendar nights for the current non-archived portfolio, including manually blocked nights. Historical inventory changes are not reconstructed.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {report.currencies.map(row=><div key={row.currency} className="rounded-2xl border border-wh-border p-4 space-y-1"><p className="text-xs font-semibold">{row.currency} · {row.arrivals} arrivals</p><p className="text-xl font-bold text-wh-navy">{nativeMoney(row.quoteMinor,row.currency,locale)}</p><p className="text-xs text-wh-muted">Check-in quote value excluding tax/service fee · avg booked rate {nativeMoney(row.averageNightlyMinor,row.currency,locale)}</p></div>)}
                  {!report.currencies.length && <p className="text-sm text-wh-muted">No accepted, confirmed or completed stays in this month.</p>}
                </div>
                <div className="flex flex-wrap gap-2 justify-end">
                  <button type="button" onClick={()=>downloadCsv('wonderhost-occupancy-'+reportMonth+'.csv',safeCsv([['Property','Status','Booked nights','Calendar nights','Occupancy %','Arrivals','Departures'],...report.rows.map(r=>[r.title,r.status,r.bookedNights,r.calendarNights,r.occupancy,r.arrivals,r.departures])]))} className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold">Export occupancy CSV</button>
                  <button type="button" onClick={()=>downloadCsv('wonderhost-reservations-'+reportMonth+'.csv',reservationCsv(report.reservations))} className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold">Export monthly reservations CSV</button>
                </div>
                <div className="border border-wh-border rounded-2xl overflow-x-auto"><table className="w-full text-start text-sm"><thead className="bg-wh-cream text-xs text-wh-muted"><tr>{['Property','Booked nights','Occupancy','Arrivals','Departures'].map(h=><th key={h} className="py-3 px-4 text-start">{h}</th>)}</tr></thead><tbody className="divide-y divide-wh-border tabular-nums">{report.rows.map(r=><tr key={r.propertyId}><td className="py-3 px-4 font-medium">{r.title}</td><td className="py-3 px-4">{r.bookedNights} / {r.calendarNights}</td><td className="py-3 px-4">{r.occupancy}%</td><td className="py-3 px-4">{r.arrivals}</td><td className="py-3 px-4">{r.departures}</td></tr>)}</tbody></table></div>
                <p className="text-xs text-wh-muted">{t('collectedRevenueZeroNote')} Rates are weighted by overlapping stay nights; no currency conversion is used in this report.</p>
              </>}
            </div>
          )}

          {section === 'pricing' && (
            <div className="space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                Pricing, seasonal rates &amp; special offers
              </h2>
              <div className="space-y-4">
                {hostProperties.map((p) => {
                  const isEditing = editingPriceId === p.id;
                  return (
                    <div
                      key={p.id}
                      className="border border-wh-border rounded-2xl p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="font-semibold text-wh-navy">{p.title}</div>
                          <div className="text-xs text-wh-muted tabular-nums">
                            Base: {formatPrice(p.baseNightlyMinor, p.currencyCode)} / night · Cleaning:{' '}
                            {formatPrice(p.cleaningFeeMinor, p.currencyCode)}
                            {p.specialOffer && ` · Offer: ${p.specialOffer.discountPercent}% off`}
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="text-xs">
                              {p.currencyCode}/night
                              <input
                                type="number"
                                min={15*CURRENCIES[p.currencyCode].demoRateFromUsd}
                                step={1/10**CURRENCIES[p.currencyCode].minorDigits}
                                value={priceDraftMajor}
                                onChange={(e) => setPriceDraftMajor(Number(e.target.value))}
                                className="ms-1.5 w-20 px-2.5 py-1.5 rounded-lg border border-wh-border text-xs tabular-nums"
                              />
                            </label>
                            <label className="text-xs">
                              Cleaning {p.currencyCode}
                              <input
                                type="number"
                                min={0}
                                step={1/10**CURRENCIES[p.currencyCode].minorDigits}
                                value={cleaningDraftMajor}
                                onChange={(e) => setCleaningDraftMajor(Number(e.target.value))}
                                className="ms-1.5 w-20 px-2.5 py-1.5 rounded-lg border border-wh-border text-xs tabular-nums"
                              />
                            </label>
                            <label className="text-xs">
                              Offer %
                              <input
                                type="number"
                                min={0}
                                max={60}
                                value={offerDraftPct}
                                onChange={(e) => setOfferDraftPct(Number(e.target.value))}
                                className="ms-1.5 w-16 px-2.5 py-1.5 rounded-lg border border-wh-border text-xs tabular-nums"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                if (!Number.isFinite(priceDraftMajor) || priceDraftMajor < 15*CURRENCIES[p.currencyCode].demoRateFromUsd || priceDraftMajor > 10000*CURRENCIES[p.currencyCode].demoRateFromUsd || !Number.isFinite(cleaningDraftMajor) || cleaningDraftMajor < 0 || cleaningDraftMajor > 2000*CURRENCIES[p.currencyCode].demoRateFromUsd || !Number.isFinite(offerDraftPct) || offerDraftPct < 0 || offerDraftPct > 60) {
                                  pushToast('Enter valid prices and an offer between 0 and 60%.', 'error');
                                  return;
                                }
                                updatePropertyOverride(
                                  p.id,
                                  {
                                    baseNightlyMinor: majorToMinor(priceDraftMajor,p.currencyCode),
                                    cleaningFeeMinor: majorToMinor(cleaningDraftMajor,p.currencyCode),
                                    specialOffer:
                                      offerDraftPct > 0
                                        ? {
                                            discountPercent: offerDraftPct,
                                            label: `Last-minute stay offer: ${offerDraftPct}% off`,
                                            validUntil: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
                                          }
                                        : null,
                                  },
                                  {
                                    actor: activeHost.name,
                                    action: 'Pricing updated',
                                    details: `${priceDraftMajor} ${p.currencyCode}/night, cleaning ${cleaningDraftMajor} ${p.currencyCode}, offer ${offerDraftPct}%`,
                                  }
                                );
                                setEditingPriceId(null);
                                pushToast('Pricing updated', 'success');
                              }}
                              className="px-3.5 py-1.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingPriceId(null)}
                              className="px-3 py-1.5 rounded-full border border-wh-border text-xs cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPriceId(p.id);
                              setPriceDraftMajor(minorToMajor(p.baseNightlyMinor,p.currencyCode));
                              setCleaningDraftMajor(minorToMajor(p.cleaningFeeMinor,p.currencyCode));
                              setOfferDraftPct(p.specialOffer?.discountPercent ?? 0);
                            }}
                            className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold text-wh-navy hover:bg-wh-cream cursor-pointer self-start"
                          >
                            Edit price / offer
                          </button>
                        )}
                      </div>

                      {/* Seasonal rates manager */}
                      <div className="pt-3 border-t border-wh-border space-y-2.5">
                        <div className="text-xs font-semibold text-wh-navy">
                          {t('seasonalRatesLabel')} ({p.seasonalRates?.length ?? 0})
                        </div>
                        {(p.seasonalRates ?? []).length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {(p.seasonalRates ?? []).map((sr) => (
                              <span
                                key={sr.id}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-wh-cream border border-wh-border text-xs"
                              >
                                <span>
                                  <strong>{sr.label}</strong> ({sr.startDate} → {sr.endDate}):{' '}
                                  {formatPrice(sr.nightlyMinor, p.currencyCode)}/night
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = (p.seasonalRates ?? []).filter(
                                      (item) => item.id !== sr.id
                                    );
                                    updatePropertyOverride(
                                      p.id,
                                      { seasonalRates: next },
                                      {
                                        actor: activeHost.name,
                                        action: 'Seasonal rate removed',
                                        details: sr.label,
                                      }
                                    );
                                  }}
                                  className="text-wh-error cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                        {isEditing && (
                          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
                            <input
                              type="text"
                              value={seasonLabel}
                              onChange={(e) => setSeasonLabel(e.target.value)}
                              placeholder="Holiday / Peak season"
                              className="px-3 py-1.5 rounded-lg border border-wh-border text-xs"
                            />
                            <input
                              type="date"
                              value={seasonStart}
                              onChange={(e) => setSeasonStart(e.target.value)}
                              className="px-3 py-1.5 rounded-lg border border-wh-border text-xs"
                            />
                            <input
                              type="date"
                              value={seasonEnd}
                              onChange={(e) => setSeasonEnd(e.target.value)}
                              className="px-3 py-1.5 rounded-lg border border-wh-border text-xs"
                            />
                            <div className="flex gap-1.5">
                              <input
                                type="number"
                                min={15*CURRENCIES[p.currencyCode].demoRateFromUsd}
                                step={1/10**CURRENCIES[p.currencyCode].minorDigits}
                                value={seasonMajor}
                                onChange={(e) => setSeasonMajor(Number(e.target.value))}
                                className="w-full px-2.5 py-1.5 rounded-lg border border-wh-border text-xs tabular-nums"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (
                                    !seasonLabel.trim() ||
                                    !seasonStart ||
                                    !seasonEnd ||
                                    seasonEnd < seasonStart
                                  ) {
                                    pushToast('Provide valid seasonal label and dates.', 'error');
                                    return;
                                  }
                                  const nextRule: SeasonalRate = {
                                    id: `season-${Date.now()}`,
                                    label: seasonLabel.trim(),
                                    startDate: seasonStart,
                                    endDate: seasonEnd,
                                    nightlyMinor: majorToMinor(seasonMajor,p.currencyCode),
                                  };
                                  if (!validateSeasonalRates([...(p.seasonalRates ?? []), nextRule])) { pushToast('Seasonal dates must be valid and not overlap existing rates.', 'error'); return; }
                                  updatePropertyOverride(
                                    p.id,
                                    {
                                      seasonalRates: [...(p.seasonalRates ?? []), nextRule],
                                    },
                                    {
                                      actor: activeHost.name,
                                      action: 'Seasonal rate added',
                                      details: `${nextRule.label} (${seasonMajor} ${p.currencyCode}/night)`,
                                    }
                                  );
                                  setSeasonLabel('');
                                  setSeasonStart('');
                                  setSeasonEnd('');
                                }}
                                className="px-3 py-1.5 rounded-lg bg-wh-navy text-wh-white text-xs font-semibold shrink-0 cursor-pointer"
                              >
                                {t('addSeasonalRate')}
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'subscription' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-wh-cream border border-wh-border p-4 text-xs text-wh-navy">
                {t('pricingProvisionalNote')} Current host plan:{' '}
                <strong className="uppercase">{activeHost.planId}</strong>.
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {platformSettings.plans.map((plan) => {
                  const isCurrent = activeHost.planId === plan.id;
                  return (
                    <div
                      key={plan.id}
                      className={`rounded-2xl border p-6 space-y-4 flex flex-col justify-between ${
                        isCurrent ? 'border-wh-navy bg-wh-cream/50' : 'border-wh-border'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                            {plan.name}
                          </h3>
                          <span className="text-xs font-semibold text-wh-coral">
                            {plan.commissionPercent}% commission
                          </span>
                        </div>
                        <div className="text-2xl font-bold text-wh-navy tabular-nums">
                          {formatPrice(plan.monthlyPriceMinorUsd, 'USD')}{' '}
                          <span className="text-xs font-normal text-wh-muted">/ month</span>
                        </div>
                        <div className="text-xs text-wh-muted">
                          Up to {plan.maxProperties}{' '}
                          {plan.maxProperties === 1 ? 'property' : 'properties'}
                        </div>
                        <ul className="space-y-1.5 text-xs text-wh-muted">
                          {plan.features.map((f) => (
                            <li key={f}>· {f}</li>
                          ))}
                        </ul>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() =>
                          updateHostProfile(
                            activeHost.id,
                            { planId: plan.id },
                            activeHost.name
                          )
                        }
                        className={`w-full py-2.5 rounded-full text-xs font-semibold cursor-pointer ${
                          isCurrent
                            ? 'bg-wh-cream text-wh-muted border border-wh-border cursor-default'
                            : 'bg-wh-navy text-wh-white hover:bg-wh-navy/90'
                        }`}
                      >
                        {isCurrent ? 'Current plan' : `Select ${plan.name} (billing inactive)`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {section === 'messages' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  Guest inquiries ({hostThreads.length})
                </h2>
                {hostThreads.length === 0 ? (
                  <p className="text-sm text-wh-muted">
                    No guest messages yet for {activeHost.name}.
                  </p>
                ) : (
                  hostThreads.map((th) => {
                    const draftReply = replyDrafts[th.id] ?? '';
                    return (
                      <div key={th.id} className="border border-wh-border rounded-2xl p-5 space-y-3">
                        <div className="font-semibold text-sm text-wh-navy">
                          {th.propertyTitle} · Guest: {th.guestName}
                        </div>
                        <div className="space-y-2">
                          {th.messages.map((m) => (
                            <div key={m.id} className="text-xs bg-wh-cream rounded-xl p-3">
                              <strong>{m.senderName}:</strong> {m.text}
                            </div>
                          ))}
                        </div>
                        <form
                          onSubmit={async (e) => {
                            e.preventDefault();
                            if (!draftReply.trim()) return;
                            if (!(await sendMessage({
                              propertyId: th.propertyId,
                              propertyTitle: th.propertyTitle,
                              hostId: th.hostId,
                              hostName: th.hostName,
                              text: draftReply.trim(),
                              sender: 'host',
                              guestId: th.guestId,
                              guestEmail: th.guestEmail,
                              guestName: th.guestName,
                            }))) return;
                            setReplyDrafts((prev) => ({ ...prev, [th.id]: '' }));
                          }}
                          className="flex gap-2"
                        >
                          <input
                            type="text"
                            value={draftReply}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [th.id]: e.target.value }))
                            }
                            maxLength={1000}
                            placeholder="Reply as host..."
                            className="flex-1 px-3.5 py-2 rounded-full border border-wh-border text-xs"
                          />
                          <button
                            type="submit"
                            className="px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                          >
                            Reply
                          </button>
                        </form>
                      </div>
                    );
                  })
                )}
              </div>

              {uniqueGuests.length > 0 && (
                <div className="border border-wh-border rounded-2xl p-5 space-y-3">
                  <h3 className="font-serif-display text-xl font-semibold text-wh-navy">
                    Guest directory ({uniqueGuests.length})
                  </h3>
                  <div className="divide-y divide-wh-border text-xs">
                    {uniqueGuests.map((g) => (
                      <div key={g.email} className="py-2.5 flex items-center justify-between gap-3">
                        <div>
                          <span className="font-semibold text-wh-navy">{g.name}</span>
                          <span className="text-wh-muted"> · {g.email}</span>
                        </div>
                        <div className="text-wh-muted tabular-nums">
                          {g.stays} {g.stays === 1 ? 'stay' : 'stays'} · Last: {g.lastCheckIn}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {section === 'settings' && activeHost && (
            <div className="border border-wh-border rounded-2xl p-6 space-y-5 max-w-xl">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                    Host storefront settings
                  </h2>
                  <p className="text-xs text-wh-muted">
                    Update your public host profile shown on your storefront and listings.
                  </p>
                </div>
                {settingsHostId !== activeHost.id && (
                  <button
                    type="button"
                    onClick={openHostSettings}
                    className="px-4 py-1.5 rounded-full border border-wh-border text-xs font-semibold cursor-pointer"
                  >
                    Load profile
                  </button>
                )}
              </div>

              {settingsHostId === activeHost.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateHostProfile(
                      activeHost.id,
                      {
                        name: hostNameDraft.trim() || activeHost.name,
                        city: hostCityDraft.trim() || activeHost.city,
                        country: hostCountryDraft.trim() || activeHost.country,
                        bio: hostBioDraft.trim(),
                        avatarUrl: hostAvatarDraft || activeHost.avatarUrl,
                        languages: hostLangDraft
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      },
                      activeHost.name
                    );
                  }}
                  className="space-y-4"
                >
                  <div className="flex items-center gap-4">
                    {hostAvatarDraft || activeHost.avatarUrl ? <Image
                      src={hostAvatarDraft || activeHost.avatarUrl}
                      alt={activeHost.name}
                      width={64}
                      height={64}
                      unoptimized
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 rounded-full object-cover border border-wh-border bg-wh-cream"
                    /> : <div aria-label={activeHost.name} className="w-16 h-16 rounded-full bg-wh-cream border border-wh-border" />}
                    <label className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-wh-border text-xs font-semibold text-wh-navy cursor-pointer hover:bg-wh-cream">
                      <Upload className="w-3.5 h-3.5" />
                      <span>{avatarBusy ? 'Processing...' : 'Upload avatar'}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setAvatarBusy(true);
                          const res = await processAndStoreLocalPhoto(file, 'avatar');
                          setAvatarBusy(false);
                          if (!res.ok) {
                            pushToast(res.error, 'error');
                            return;
                          }
                          setHostAvatarDraft(res.dataUrl);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-wh-navy">Host display name</span>
                    <input
                      type="text"
                      value={hostNameDraft}
                      onChange={(e) => setHostNameDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-wh-navy">City</span>
                      <input
                        type="text"
                        value={hostCityDraft}
                        onChange={(e) => setHostCityDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                      />
                    </label>
                    <label className="block space-y-1">
                      <span className="text-xs font-semibold text-wh-navy">Country</span>
                      <input
                        type="text"
                        value={hostCountryDraft}
                        onChange={(e) => setHostCountryDraft(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                      />
                    </label>
                  </div>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-wh-navy">
                      Languages (comma separated)
                    </span>
                    <input
                      type="text"
                      value={hostLangDraft}
                      onChange={(e) => setHostLangDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-wh-navy">Host bio</span>
                    <textarea
                      rows={3}
                      value={hostBioDraft}
                      onChange={(e) => setHostBioDraft(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                    />
                  </label>

                  <div className="flex items-center justify-between pt-2">
                    <Link
                      href={`/hosts/${activeHost.slug}`}
                      className="text-xs font-semibold text-wh-coral underline"
                    >
                      View public storefront →
                    </Link>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                    >
                      {t('save')}
                    </button>
                  </div>
                </form>
              ) : null}

              <div className="pt-4 border-t border-wh-border text-xs text-wh-muted">
                All payout, tax, and billing integrations are inactive.{' '}
                <Link href="/status" className="text-wh-navy font-semibold underline">
                  Inspect feature status →
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Property Editor Modal */}
      {editingProp && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setEditingPropId(null)}
        >
          <div
            className="bg-wh-white rounded-2xl border border-wh-border max-w-2xl w-full p-6 space-y-5 shadow-xl my-8 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-wh-border pb-3">
              <h2 className="font-serif-display text-2xl font-bold text-wh-navy">
                {t('editPropertyLabel')}: {editingProp.title}
              </h2>
              <button
                type="button"
                onClick={() => setEditingPropId(null)}
                className="p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editingProp.status === 'published' && (
              <div className="rounded-xl bg-wh-cream border border-wh-border p-3 text-xs text-wh-navy">
                Editing core listing attributes (title, category, location, or guest capacity) returns a published listing to admin moderation review.
              </div>
            )}

            <div className="space-y-4">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Title</span>
                <input
                  type="text"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-wh-border text-sm"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Category</span>
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value as PropertyCategory)}
                    className="w-full px-3.5 py-2 rounded-xl border border-wh-border text-sm bg-wh-white"
                  >
                    {PROPERTY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {t(c.labelKey as never)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Cancellation policy</span>
                  <select
                    value={editPolicy}
                    onChange={(e) =>
                      setEditPolicy(e.target.value as 'flexible' | 'moderate' | 'strict')
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-wh-border text-sm bg-wh-white"
                  >
                    <option value="flexible">Flexible</option>
                    <option value="moderate">Moderate</option>
                    <option value="strict">Strict</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">City</span>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Region</span>
                  <input
                    type="text"
                    value={editRegion}
                    onChange={(e) => setEditRegion(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Country</span>
                  <input
                    type="text"
                    value={editCountry}
                    readOnly
                    className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-wh-navy">Beds</span>
                  <input
                    type="number"
                    min={1}
                    value={editBeds}
                    onChange={(e) => setEditBeds(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-wh-border text-xs tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-wh-navy">Bedrooms</span>
                  <input
                    type="number"
                    min={1}
                    value={editBedrooms}
                    onChange={(e) => setEditBedrooms(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-wh-border text-xs tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-wh-navy">Baths</span>
                  <input
                    type="number"
                    min={1}
                    value={editBathrooms}
                    onChange={(e) => setEditBathrooms(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-wh-border text-xs tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-wh-navy">Max guests</span>
                  <input
                    type="number"
                    min={1}
                    value={editMaxGuests}
                    onChange={(e) => setEditMaxGuests(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-wh-border text-xs tabular-nums"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[11px] font-semibold text-wh-navy">Min nights</span>
                  <input
                    type="number"
                    min={1}
                    value={editMinStay}
                    onChange={(e) => setEditMinStay(Number(e.target.value))}
                    className="w-full px-2.5 py-2 rounded-xl border border-wh-border text-xs tabular-nums"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Description</span>
                <textarea
                  rows={3}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-wh-border text-sm"
                />
              </label>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-wh-navy">Amenities</span>
                <div className="flex flex-wrap gap-1.5">
                  {AMENITIES.map((am) => {
                    const active = editAmenities.includes(am.id);
                    return (
                      <button
                        key={am.id}
                        type="button"
                        onClick={() =>
                          setEditAmenities((prev) =>
                            active ? prev.filter((a) => a !== am.id) : [...prev, am.id]
                          )
                        }
                        className={`px-3 py-1 rounded-full border text-xs cursor-pointer ${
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
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Wi-Fi speed (Mbps)</span>
                  <input
                    type="number"
                    min={0}
                    value={editWifiMbps}
                    onChange={(e) => setEditWifiMbps(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-wh-border text-xs tabular-nums"
                  />
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-wh-navy pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editInstantBook}
                    onChange={(e) => setEditInstantBook(e.target.checked)}
                    className="w-4 h-4 accent-wh-navy"
                  />
                  <span>Instant booking confirmation</span>
                </label>
              </div>

              {/* Photo Manager */}
              <div className="space-y-3 pt-2 border-t border-wh-border">
                <div className="text-xs font-semibold text-wh-navy">
                  Photos ({editImages.length}/20)
                </div>
                <div className="flex flex-wrap gap-2">
                  {appMode !== 'connected' && editImages.length < 20 && <>
                  <input
                    type="url"
                    value={editPhotoUrl}
                    onChange={(e) => setEditPhotoUrl(e.target.value)}
                    placeholder="Add image URL..."
                    className="flex-1 px-3 py-2 rounded-xl border border-wh-border text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!isListingPhoto(editPhotoUrl.trim())) {
                        pushToast(t('invalidListingPhoto'), 'error');
                        return;
                      }
                      setEditImages((prev) => [...prev, editPhotoUrl.trim()]);
                      setEditPhotoUrl('');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                  >
                    Add URL
                  </button></>}
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-wh-border bg-wh-cream text-xs font-semibold text-wh-navy cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{editPhotoBusy ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      disabled={editPhotoBusy || editImages.length >= 20}
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file || editPhotoBusy || editImages.length >= 20) return;
                        setEditPhotoBusy(true);
                        const res = await processAndStoreLocalPhoto(file, 'property');
                        setEditPhotoBusy(false);
                        if (!res.ok) {
                          pushToast(res.error, 'error');
                          return;
                        }
                        setEditImages((prev) => prev.length < 20 ? [...prev, res.dataUrl] : prev);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {editImages.map((src, i) => (
                    <div
                      key={`${src.slice(0, 24)}-${i}`}
                      className="rounded-xl overflow-hidden border border-wh-border bg-wh-white flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-wh-cream">
                        <Image src={src} alt={`Photo ${i + 1}`} fill unoptimized sizes="(max-width: 640px) 50vw, 180px" className="object-cover" />
                        {i === 0 && (
                          <span className="absolute top-1.5 start-1.5 px-2 py-0.5 rounded-full bg-wh-navy text-wh-white text-[10px] font-semibold">
                            {t('coverPhotoBadge')}
                          </span>
                        )}
                        {editImages.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setEditImages((prev) => removePhotoAt(prev, i))}
                            className="absolute top-1.5 end-1.5 w-6 h-6 rounded-full bg-wh-white text-wh-error flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div className="p-1.5 flex items-center justify-between gap-1 text-[10px] border-t border-wh-border">
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={i === 0}
                            onClick={() => setEditImages((prev) => movePhoto(prev, i, i - 1))}
                            className="p-1 rounded border border-wh-border disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowLeft className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={i === editImages.length - 1}
                            onClick={() => setEditImages((prev) => movePhoto(prev, i, i + 1))}
                            className="p-1 rounded border border-wh-border disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                        {i > 0 && (
                          <button
                            type="button"
                            onClick={() => setEditImages((prev) => setCoverPhoto(prev, i))}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full border border-wh-border font-medium cursor-pointer"
                          >
                            <Star className="w-2.5 h-2.5 text-wh-coral" />
                            <span>Cover</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-wh-border">
              <button
                type="button"
                onClick={() => setEditingPropId(null)}
                className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold cursor-pointer"
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!editTitle.trim() || editImages.length === 0 || editImages.length > 20) {
                    pushToast('Title and at least one photo are required.', 'error');
                    return;
                  }
                  const updated=await updatePropertyOverride(
                    editingProp.id,
                    {
                      title: editTitle.trim(),
                      category: editCategory,
                      city: editCity.trim(),
                      region: editRegion.trim(),
                      country: editCountry.trim(),
                      bedrooms: editBedrooms,
                      beds: editBeds,
                      bathrooms: editBathrooms,
                      maxGuests: editMaxGuests,
                      minStayNights: editMinStay,
                      description: editDescription.trim(),
                      amenities: editAmenities,
                      wifiMbps: editWifiMbps || undefined,
                      instantBook: editInstantBook,
                      cancellationPolicy: editPolicy,
                      images: editImages,
                    },
                    {
                      actor: activeHost?.name ?? 'Host',
                      action: 'Listing details updated',
                      details: editTitle.trim(),
                    },
                    false
                  );
                  if(updated){setEditingPropId(null);if(appMode==='demo')pushToast('Listing updated.', 'success');}
                }}
                className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
              >
                {t('save')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
