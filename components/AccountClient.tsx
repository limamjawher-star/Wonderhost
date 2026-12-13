'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  Info,
  MessageSquare,
  Search,
  Settings,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { CURRENCY_LIST } from '@/config/platform';
import type { CurrencyCode, Locale, Reservation } from '@/data/types';
import { SEED_USERS, useApp } from '@/i18n/context';
import { isReservationEligibleForReview } from '@/lib/reservations';
import { reviewSubmissionSchema } from '@/lib/schemas';

type TabId =
  | 'overview'
  | 'upcoming'
  | 'past'
  | 'saved'
  | 'messages'
  | 'notifications'
  | 'profile';

export function AccountClient({ initialTab = 'overview' }: { initialTab?: TabId }) {
  const router = useRouter();
  const {
    appMode,
    connectedError,
    t,
    locale,
    setLocale,
    currency,
    setCurrency,
    user,
    signInDemo,
    updateUserProfile,
    activateHostProfile,
    reservations,
    transitionReservation,
    reviews,
    addReview,
    savedSearches,
    removeSavedSearch,
    favorites,
    threads,
    sendMessage,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    platformSettings,
    formatPrice,
  } = useApp();

  const [activeTab, setActiveTab] = useState<TabId>(initialTab);
  const [selectedReservation, setSelectedReservation] = useState<Reservation | null>(null);
  const [reviewTarget, setReviewTarget] = useState<Reservation | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewLocation, setReviewLocation] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewError, setReviewError] = useState('');

  const [hostModalOpen, setHostModalOpen] = useState(false);
  const [hostCity, setHostCity] = useState('Lisbon');
  const [hostCountry, setHostCountry] = useState('Portugal');
  const [hostBio, setHostBio] = useState('');

  const [replyText, setReplyText] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string>('');
  const [profileName, setProfileName] = useState<string | null>(null);
  const [profilePhone, setProfilePhone] = useState<string | null>(null);
  const [profileBio, setProfileBio] = useState<string | null>(null);

  const effectiveProfileName = profileName ?? user?.name ?? 'Amira Haddad';
  const effectiveProfilePhone = profilePhone ?? user?.phone ?? '';
  const effectiveProfileBio = profileBio ?? user?.bio ?? '';

  const enabledCurrencies = useMemo(() => {
    const list = CURRENCY_LIST.filter((c) => platformSettings.enabledCurrencies.includes(c.code));
    return list.length > 0 ? list : CURRENCY_LIST;
  }, [platformSettings.enabledCurrencies]);

  const userReservations = useMemo(() => {
    if (!user) return [];
    if (appMode === 'connected') return reservations;
    return reservations.filter(
      (r) =>
        r.guestId === user.id ||
        r.guestEmail.toLowerCase() === user.email.toLowerCase() ||
        (user.id === 'user-traveler-1' && r.guestEmail.toLowerCase().includes('amira'))
    );
  }, [appMode, reservations, user]);

  const userThreads = useMemo(() => {
    if (!user) return [];
    return threads.filter(
      (th) =>
        !th.guestEmail ||
        th.guestId === user.id ||
        th.guestEmail.toLowerCase() === user.email.toLowerCase()
    );
  }, [threads, user]);

  const userNotifications = useMemo(() => {
    if (!user) return [];
    return notifications.filter(
      (n) =>
        n.roleTarget === 'all' ||
        (n.roleTarget === 'traveler' && (!n.userId || n.userId === user.id)) ||
        (user.hostId && n.roleTarget === 'host' && (!n.hostId || n.hostId === user.hostId))
    );
  }, [notifications, user]);

  const todayIso = new Date().toISOString().slice(0, 10);

  const upcomingTrips = useMemo(
    () =>
      userReservations.filter(
        (r) =>
          (r.status === 'pending' || r.status === 'accepted' || r.status === 'confirmed') &&
          r.checkOut >= todayIso
      ),
    [userReservations, todayIso]
  );

  const pastTrips = useMemo(
    () =>
      userReservations.filter(
        (r) =>
          r.status === 'completed' ||
          r.status === 'cancelled' ||
          r.status === 'declined' ||
          r.checkOut < todayIso
      ),
    [userReservations, todayIso]
  );

  const activeThread = useMemo(
    () => userThreads.find((th) => th.id === selectedThreadId) ?? userThreads[0],
    [userThreads, selectedThreadId]
  );

  const isHostAlready = Boolean(user?.hostId || user?.roles?.includes('host') || user?.role === 'host');

  const tabs: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: t('tabOverview'), icon: User },
    { id: 'upcoming', label: `${t('tabUpcomingTrips')} (${upcomingTrips.length})`, icon: Briefcase },
    { id: 'past', label: `${t('tabPastTrips')} (${pastTrips.length})`, icon: Briefcase },
    { id: 'saved', label: `${t('tabSavedSearches')} (${savedSearches.length})`, icon: Bookmark },
    { id: 'messages', label: `${t('tabMessages')} (${userThreads.length})`, icon: MessageSquare },
    { id: 'notifications', label: `${t('tabNotifications')} (${userNotifications.filter((n) => !n.read).length})`, icon: Bell },
    { id: 'profile', label: t('tabProfile'), icon: Settings },
  ];

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewTarget) return;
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
    const res = addReview({
      propertyId: reviewTarget.propertyId,
      reservationId: reviewTarget.id,
      rating: parsed.data.rating,
      authorLocation: parsed.data.authorLocation,
      comment: parsed.data.comment,
    });
    if (!res.ok) {
      setReviewError(res.error);
      return;
    }
    setReviewTarget(null);
    setReviewComment('');
    setReviewLocation('');
    setReviewRating(5);
  };

  const renderTripCard = (r: Reservation) => {
    const canReview = isReservationEligibleForReview(r, reviews, user?.email, user?.id);
    const alreadyReviewed =
      r.status === 'completed' &&
      reviews.some((rev) => rev.reservationId && rev.reservationId === r.id);

    return (
      <div
        key={r.id}
        className="border border-wh-border rounded-2xl p-5 bg-wh-white flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-wh-muted">
            <span className="font-semibold text-wh-navy uppercase">{r.status}</span>
            <span>·</span>
            <span>{t('demoRequestTag')}</span>
          </div>
          <Link
            href={`/stays/${r.propertySlug}`}
            className="font-serif-display text-2xl font-semibold text-wh-navy hover:text-wh-coral"
          >
            {r.propertyTitle}
          </Link>
          <div className="text-xs text-wh-muted tabular-nums">
            {r.checkIn} → {r.checkOut} · {r.nights} nights · {r.adults + r.children} guests
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-end tabular-nums">
            <div className="text-sm font-bold text-wh-navy">
              {formatPrice(r.totalMinor, r.currencyCode)}
            </div>
            <div className="text-[11px] text-wh-muted">Estimated total</div>
          </div>

          {canReview && (
            <button
              type="button"
              onClick={() => {
                setReviewTarget(r);
                setReviewError('');
              }}
              className="px-4 py-2 rounded-full bg-wh-coral hover:bg-wh-coral-hover text-wh-white text-xs font-semibold cursor-pointer"
            >
              {t('writeReview')}
            </button>
          )}

          {alreadyReviewed && (
            <span className="px-3 py-1.5 rounded-full bg-wh-cream text-wh-success text-xs font-semibold">
              {t('alreadyReviewed')}
            </span>
          )}

          <button
            type="button"
            onClick={() => setSelectedReservation(r)}
            className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold text-wh-navy hover:bg-wh-cream cursor-pointer"
          >
            Details
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10 min-h-[70vh]">
      {/* Mode-aware Auth Banner */}
      <div className="rounded-xl bg-wh-cream border border-wh-border px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-8">
        <div className="flex items-center gap-2.5 text-xs text-wh-navy">
          <Info className="w-4 h-4 text-wh-coral shrink-0" />
          <span>
            {appMode === 'connected'
              ? connectedError ??
                (user
                  ? 'Connected session active via Supabase Authentication.'
                  : 'Sign in with your account to view saved stays and reservations.')
              : t('demoAuthBanner')}
          </span>
        </div>
        {!user && appMode === 'demo' && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => signInDemo(SEED_USERS[0])}
              className="px-4 py-1.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
            >
              Continue as Amira Haddad
            </button>
            <Link
              href="/auth/signin"
              className="px-4 py-1.5 rounded-full border border-wh-navy text-wh-navy text-xs font-semibold"
            >
              {t('navSignIn')}
            </Link>
          </div>
        )}
        {!user && appMode === 'connected' && (
          <Link
            href="/auth/signin"
            className="px-4 py-1.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold shrink-0"
          >
            {t('navSignIn')}
          </Link>
        )}
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-wh-border">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
            {t('navAccount')}
          </div>
          <h1 className="font-serif-display text-4xl font-semibold text-wh-navy">
            {user ? user.name : t('accountTitle')}
          </h1>
          <p className="text-sm text-wh-muted">
            {user ? user.email : 'Signed out — sign in to manage your trips and messages'}
          </p>
        </div>
        <Link
          href="/favorites"
          className="text-sm font-semibold text-wh-navy underline underline-offset-4"
        >
          {t('navFavorites')} ({favorites.length})
        </Link>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-5 border-b border-wh-border">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-wh-navy text-wh-white'
                  : 'bg-wh-cream text-wh-navy hover:bg-wh-border/60'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="pt-8">
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">{t('tabUpcomingTrips')}</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {upcomingTrips.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">{t('navFavorites')}</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {favorites.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">{t('tabSavedSearches')}</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {savedSearches.length}
                </div>
              </div>
              <div className="rounded-2xl border border-wh-border p-5">
                <div className="text-xs text-wh-muted">{t('tabMessages')}</div>
                <div className="text-3xl font-bold text-wh-navy tabular-nums mt-1">
                  {userThreads.length}
                </div>
              </div>
            </div>

            {user && appMode === 'demo' && !isHostAlready && (
              <div className="rounded-2xl border border-wh-border bg-wh-cream p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-wh-coral">
                    <Building2 className="w-4 h-4" />
                    <span>{t('becomeHostEyebrow')}</span>
                  </div>
                  <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                    {t('becomeHostNow')}
                  </h2>
                  <p className="text-xs text-wh-muted">
                    Activate your WonderHost storefront to publish a home and manage reservations.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setHostModalOpen(true)}
                  className="px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  {t('activateHostProfile')}
                </button>
              </div>
            )}

            <div className="space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('tabUpcomingTrips')}
              </h2>
              {upcomingTrips.length === 0 ? (
                <div className="border border-wh-border rounded-2xl p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-wh-navy">{t('noTripsTitle')}</p>
                  <p className="text-xs text-wh-muted">{t('noTripsBody')}</p>
                  <Link
                    href="/search"
                    className="inline-flex px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
                  >
                    {t('navExplore')}
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">{upcomingTrips.map(renderTripCard)}</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'upcoming' && (
          <div className="space-y-4">
            {upcomingTrips.length === 0 ? (
              <div className="border border-wh-border rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm font-medium text-wh-navy">{t('noTripsTitle')}</p>
                <p className="text-xs text-wh-muted">{t('noTripsBody')}</p>
                <Link
                  href="/search"
                  className="inline-flex px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
                >
                  {t('navExplore')}
                </Link>
              </div>
            ) : (
              upcomingTrips.map(renderTripCard)
            )}
          </div>
        )}

        {activeTab === 'past' && (
          <div className="space-y-4">
            {pastTrips.length === 0 ? (
              <p className="text-sm text-wh-muted">No past or cancelled requests yet.</p>
            ) : (
              pastTrips.map(renderTripCard)
            )}
          </div>
        )}

        {activeTab === 'saved' && (
          <div className="space-y-3">
            {savedSearches.length === 0 ? (
              <div className="border border-wh-border rounded-2xl p-8 text-center space-y-3">
                <p className="text-sm text-wh-muted">
                  No saved searches yet. Click &ldquo;Save this search&rdquo; on the Search page.
                </p>
                <Link
                  href="/search"
                  className="inline-flex px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
                >
                  {t('navExplore')}
                </Link>
              </div>
            ) : (
              savedSearches.map((s) => (
                <div
                  key={s.id}
                  className="border border-wh-border rounded-2xl p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <div className="text-sm font-semibold text-wh-navy">{s.label}</div>
                    <div className="text-xs text-wh-muted">
                      Saved {s.createdAt.slice(0, 10)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        router.push(s.queryString ? `/search?${s.queryString}` : '/search')
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                    >
                      <Search className="w-3.5 h-3.5" />
                      <span>{t('rerunSearch')}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete saved search ${s.label}`}
                      onClick={() => removeSavedSearch(s.id)}
                      className="p-2 rounded-full border border-wh-border text-wh-muted hover:text-wh-error cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'messages' && (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            <div className="md:col-span-4 space-y-2">
              {userThreads.length === 0 ? (
                <p className="text-sm text-wh-muted">No message threads yet.</p>
              ) : (
                userThreads.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => setSelectedThreadId(th.id)}
                    className={`w-full text-start p-4 rounded-xl border transition-colors cursor-pointer ${
                      activeThread?.id === th.id
                        ? 'border-wh-navy bg-wh-cream'
                        : 'border-wh-border bg-wh-white hover:bg-wh-cream/60'
                    }`}
                  >
                    <div className="text-sm font-semibold text-wh-navy truncate">
                      {th.hostName}
                    </div>
                    <div className="text-xs text-wh-muted truncate">{th.propertyTitle}</div>
                  </button>
                ))
              )}
            </div>

            <div className="md:col-span-8 border border-wh-border rounded-2xl p-5 flex flex-col justify-between min-h-[340px]">
              {activeThread ? (
                <>
                  <div className="pb-3 border-b border-wh-border">
                    <div className="text-sm font-semibold text-wh-navy">
                      {activeThread.propertyTitle}
                    </div>
                    <div className="text-xs text-wh-muted">
                      Conversation with {activeThread.hostName}
                    </div>
                  </div>
                  <div className="py-4 space-y-3 flex-1 overflow-y-auto max-h-[280px]">
                    {activeThread.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm ${
                          m.sender === 'guest'
                            ? 'ms-auto bg-wh-navy text-wh-white'
                            : 'bg-wh-cream text-wh-navy'
                        }`}
                      >
                        <div className="text-[11px] opacity-75 mb-0.5">{m.senderName}</div>
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!replyText.trim()) return;
                      sendMessage({
                        propertyId: activeThread.propertyId,
                        propertyTitle: activeThread.propertyTitle,
                        hostId: activeThread.hostId,
                        hostName: activeThread.hostName,
                        text: replyText.trim(),
                        sender: 'guest',
                      });
                      setReplyText('');
                    }}
                    className="pt-3 border-t border-wh-border flex gap-2"
                  >
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a message..."
                      className="flex-1 px-4 py-2 rounded-full border border-wh-border text-sm"
                    />
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
                    >
                      Send
                    </button>
                  </form>
                </>
              ) : (
                <p className="text-sm text-wh-muted">Select a conversation or message a host from any listing.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('navNotifications')}
              </h2>
              {userNotifications.some((n) => !n.read) && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-xs font-semibold text-wh-coral hover:underline cursor-pointer"
                >
                  {t('markAllRead')}
                </button>
              )}
            </div>
            {userNotifications.length === 0 ? (
              <p className="text-sm text-wh-muted">{t('notificationsEmpty')}</p>
            ) : (
              <div className="space-y-2.5">
                {userNotifications.map((n) => (
                  <Link
                    key={n.id}
                    href={n.href}
                    onClick={() => markNotificationRead(n.id)}
                    className={`block border rounded-2xl p-4 transition-colors ${
                      n.read
                        ? 'border-wh-border bg-wh-white'
                        : 'border-wh-navy/40 bg-wh-cream/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-wh-navy">{n.title}</span>
                      <span className="text-[11px] text-wh-muted tabular-nums">
                        {n.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <p className="text-xs text-wh-muted mt-1">{n.body}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="max-w-xl space-y-6">
            <div className="border border-wh-border rounded-2xl p-6 space-y-4">
              <h2 className="font-serif-display text-2xl font-semibold text-wh-navy">
                {t('tabProfile')}
              </h2>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">{t('fullNameLabel')}</span>
                <input
                  type="text"
                  value={effectiveProfileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Phone</span>
                <input
                  type="text"
                  value={effectiveProfilePhone}
                  onChange={(e) => setProfilePhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Travel bio</span>
                <textarea
                  rows={3}
                  value={effectiveProfileBio}
                  onChange={(e) => setProfileBio(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
                />
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Language</span>
                  <select
                    value={locale}
                    onChange={(e) => setLocale(e.target.value as Locale)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm bg-wh-white"
                  >
                    <option value="en">English (EN)</option>
                    <option value="fr">Français (FR)</option>
                    <option value="ar">العربية (AR)</option>
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-wh-navy">Currency</span>
                  <select
                    value={currency}
                    onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm bg-wh-white"
                  >
                    {enabledCurrencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateUserProfile({
                    name: effectiveProfileName,
                    phone: effectiveProfilePhone,
                    bio: effectiveProfileBio,
                    preferredLocale: locale,
                    preferredCurrency: currency,
                  })
                }
                className="px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
              >
                {t('save')}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Reservation details modal */}
      {selectedReservation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Reservation details"
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-center justify-center p-4"
          onClick={() => setSelectedReservation(null)}
        >
          <div
            className="bg-wh-white rounded-2xl border border-wh-border max-w-md w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                {selectedReservation.propertyTitle}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedReservation(null)}
                aria-label={t('close')}
                className="p-1.5 rounded-full hover:bg-wh-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-wh-muted space-y-1">
              <div>
                Status: <strong className="text-wh-navy uppercase">{selectedReservation.status}</strong> ({t('demoRequestTag')})
              </div>
              <div className="tabular-nums">
                Dates: {selectedReservation.checkIn} → {selectedReservation.checkOut} ({selectedReservation.nights} nights)
              </div>
              <div>
                Guests: {selectedReservation.adults} adults, {selectedReservation.children} children, {selectedReservation.infants} infants
              </div>
            </div>

            <div className="border-t border-wh-border pt-3 space-y-1.5 text-sm tabular-nums">
              <div className="flex justify-between">
                <span>Nightly subtotal</span>
                <span>
                  {formatPrice(
                    selectedReservation.nightlyRateMinor * selectedReservation.nights,
                    selectedReservation.currencyCode
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t('cleaningFeeLine')}</span>
                <span>
                  {formatPrice(
                    selectedReservation.cleaningFeeMinor,
                    selectedReservation.currencyCode
                  )}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t('taxesLine')}</span>
                <span>
                  {formatPrice(selectedReservation.taxesMinor, selectedReservation.currencyCode)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>{t('serviceFeeLine')}</span>
                <span>
                  {formatPrice(
                    selectedReservation.serviceFeeMinor,
                    selectedReservation.currencyCode
                  )}
                </span>
              </div>
              <div className="flex justify-between font-bold pt-2 border-t border-wh-border">
                <span>{t('totalLine')}</span>
                <span>
                  {formatPrice(selectedReservation.totalMinor, selectedReservation.currencyCode)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Link
                href={`/stays/${selectedReservation.propertySlug}`}
                className="text-xs font-semibold text-wh-navy underline"
              >
                View property
              </Link>
              {(selectedReservation.status === 'pending' ||
                selectedReservation.status === 'accepted' ||
                selectedReservation.status === 'confirmed') && (
                <button
                  type="button"
                  onClick={() => {
                    transitionReservation(
                      selectedReservation.id,
                      'cancelled',
                      user?.name ?? 'Traveler'
                    );
                    setSelectedReservation(null);
                  }}
                  className="px-4 py-2 rounded-full border border-wh-error text-wh-error text-xs font-semibold hover:bg-wh-error/5 cursor-pointer"
                >
                  {t('cancelReservation')}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Post-stay Review Modal */}
      {reviewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('writeReview')}
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-center justify-center p-4"
          onClick={() => setReviewTarget(null)}
        >
          <form
            onSubmit={handleSubmitReview}
            className="bg-wh-white rounded-2xl border border-wh-border max-w-md w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                {t('writeReview')}
              </h3>
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                aria-label={t('close')}
                className="p-1.5 rounded-full hover:bg-wh-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-wh-muted">
              {reviewTarget.propertyTitle} · {reviewTarget.checkIn} → {reviewTarget.checkOut}
            </p>

            <div className="space-y-1">
              <span className="text-xs font-semibold text-wh-navy block">{t('yourRating')}</span>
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
                      className={`w-6 h-6 ${
                        star <= reviewRating ? 'fill-wh-coral text-wh-coral' : 'text-wh-muted'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">{t('yourCityCountry')}</span>
              <input
                type="text"
                value={reviewLocation}
                onChange={(e) => setReviewLocation(e.target.value)}
                placeholder="Tunis, Tunisia"
                className="w-full px-3.5 py-2 rounded-xl border border-wh-border text-sm"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">{t('yourReviewComment')}</span>
              <textarea
                rows={4}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share what stood out about this property..."
                className="w-full px-3.5 py-2 rounded-xl border border-wh-border text-sm"
              />
            </label>

            {reviewError && (
              <div role="alert" className="text-xs text-wh-error font-medium">
                {reviewError}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReviewTarget(null)}
                className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer"
              >
                {t('submitReviewBtn')}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Activate Host Profile Modal */}
      {hostModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('activateHostProfile')}
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-center justify-center p-4"
          onClick={() => setHostModalOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const created = activateHostProfile({
                city: hostCity,
                country: hostCountry,
                bio: hostBio,
              });
              setHostModalOpen(false);
              if (created) {
                router.push('/host/onboarding');
              }
            }}
            className="bg-wh-white rounded-2xl border border-wh-border max-w-md w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                {t('activateHostProfile')}
              </h3>
              <button
                type="button"
                onClick={() => setHostModalOpen(false)}
                aria-label={t('close')}
                className="p-1.5 rounded-full hover:bg-wh-cream"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">City</span>
                <input
                  type="text"
                  required
                  value={hostCity}
                  onChange={(e) => setHostCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">Country</span>
                <input
                  type="text"
                  required
                  value={hostCountry}
                  onChange={(e) => setHostCountry(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Host bio</span>
              <textarea
                rows={3}
                value={hostBio}
                onChange={(e) => setHostBio(e.target.value)}
                placeholder="Tell guests about your hospitality style..."
                className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm"
              />
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHostModalOpen(false)}
                className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-full bg-wh-coral text-wh-white text-xs font-semibold cursor-pointer"
              >
                {t('activateHostProfile')}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
