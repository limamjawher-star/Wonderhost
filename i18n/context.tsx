'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { CURRENCIES, SUBSCRIPTION_PLANS } from '@/config/platform';
import { isTunisiaStay, marketProperties } from '@/config/tunisia-market';
import { SEED_HOSTS } from '@/data/hosts';
import { SEED_PROPERTIES } from '@/data/properties';
import {
  SEED_BLOCKED_DATES,
  SEED_MESSAGE_THREADS,
  SEED_RESERVATIONS,
} from '@/data/reservations';
import { SEED_REVIEWS } from '@/data/reviews';
import type { Json, DbPropertyStatus } from '@/types/database';
import type {
  AuditLogEntry,
  BlockedDate,
  ContactInquiry,
  CurrencyCode,
  Host,
  Locale,
  MessageThread,
  NotificationItem,
  PlatformSettings,
  Property,
  PropertyStatus,
  Reservation,
  ReservationStatus,
  Review,
  SavedSearch,
  UserAccount,
  UserRole,
} from '@/data/types';
import { useLocalePresentation } from './use-locale-presentation';
import { getTodayIsoInTimezone, parseIsoDateUtc } from '@/lib/dates';
import { canSeeNotification, getLocalCollection, isActiveAdmin, localScope, matchesGuest, mayTransitionLocalReservation, ownsHost, sameGuest, type LocalCollections } from '@/lib/local-access';
import { calculateStayQuote, validateSeasonalRates } from '@/lib/pricing';
import { listingSubmissionError, reviewSubmissionSchema } from '@/lib/schemas';
import { type AppOperatingMode, getEnvValidation } from '@/lib/env';
import { idbGetRecord, idbSetRecord } from '@/lib/indexeddb';
import { requiresReReviewOnMaterialEdit } from '@/lib/lifecycle';
import { SupabaseMarketplaceRepository } from '@/lib/repositories/supabase-repository';
import {
  canAcceptOrConfirmReservation,
  computePropertyRating,
  isReservationEligibleForReview,
} from '@/lib/reservations';
import { readStorage, removeStorage, STORAGE_KEYS, writeStorage } from '@/lib/storage';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { type Dictionary, translate } from './dictionaries';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'error';
}

export type PropertyOverride = Partial<
  Pick<
    Property,
    | 'title'
    | 'description'
    | 'category'
    | 'city'
    | 'region'
    | 'country'
    | 'timezone'
    | 'bedrooms'
    | 'beds'
    | 'bathrooms'
    | 'maxGuests'
    | 'minStayNights'
    | 'baseNightlyMinor'
    | 'cleaningFeeMinor'
    | 'amenities'
    | 'experienceTags'
    | 'images'
    | 'highlights'
    | 'houseRules'
    | 'cancellationPolicy'
    | 'instantBook'
    | 'wifiMbps'
    | 'workspaceDetails'
    | 'seasonalRates'
    | 'selected'
    | 'status'
    | 'rejectionReason'
    | 'moderationNote'
  >
> & { specialOffer?: Property['specialOffer'] | null };

// Fictional local moderation fixture, never inserted into hosted data.
const TUNISIA_PENDING_SAMPLE: Property = {...SEED_PROPERTIES[0], id:'prop-tn-review', slug:'sample-forest-guesthouse-ain-draham', title:'Sample Forest Guesthouse', status:'pending_review', selected:false, rating:0, reviewCount:0, instantBook:false, specialOffer:undefined};
export const SEED_USERS: UserAccount[] = [
  {
    id: 'user-traveler-1',
    name: 'Amira Haddad',
    email: 'amira@wonderhost.example',
    role: 'traveler',
    roles: ['traveler'],
    preferredLocale: 'en',
    preferredCurrency: 'USD',
    phone: '+216 20 111 222',
    bio: 'Architectural stays enthusiast exploring Tunisia.',
    status: 'active',
    createdAt: '2025-04-10T10:00:00Z',
    isDemoAccount: true,
  },
  {
    id: 'user-host-1',
    name: 'Nadia Ben Salem',
    email: 'nadia@wonderhost.example',
    role: 'host',
    roles: ['traveler', 'host'],
    hostId: 'host-1',
    preferredLocale: 'en',
    preferredCurrency: 'USD',
    phone: '+216 24 330 410',
    bio: 'Independent hospitality host across Ain Draham and Tabarka.',
    status: 'active',
    createdAt: '2024-02-15T10:00:00Z',
    isDemoAccount: true,
  },
  {
    id: 'user-admin-1',
    name: 'Platform Moderator',
    email: 'admin@wonderhost.example',
    role: 'admin',
    roles: ['traveler', 'host', 'admin'],
    preferredLocale: 'en',
    preferredCurrency: 'USD',
    bio: 'Marketplace quality & trust administration.',
    status: 'active',
    createdAt: '2024-01-01T08:00:00Z',
    isDemoAccount: true,
  },
];

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  requireListingApproval: true,
  allowInstantBooking: true,
  maintenanceBanner: '',
  plans: SUBSCRIPTION_PLANS,
  enabledCurrencies: Object.keys(CURRENCIES) as CurrencyCode[],
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-seed-1',
    roleTarget: 'admin',
    title: 'New listings awaiting review',
    body: 'Hilltop Olive Villa and Lakefront Cabin are queued in the moderation console.',
    href: '/admin',
    read: false,
    createdAt: '2026-12-12T15:00:00Z',
    type: 'listing',
  },
  {
    id: 'notif-seed-2',
    roleTarget: 'host',
    hostId: 'host-1',
    title: 'Pending reservation request',
    body: 'Amira Haddad requested 3 nights at Cedar Peak Chalet.',
    href: '/host/dashboard',
    read: false,
    createdAt: '2026-12-11T10:30:00Z',
    type: 'reservation',
  },
  {
    id: 'notif-seed-3',
    userId: 'user-traveler-1',
    roleTarget: 'traveler',
    title: 'Leave a review for your recent stay',
    body: 'Your stay at Villa Azure Cove is completed. Share a review with future guests.',
    href: '/account/trips',
    read: false,
    createdAt: '2026-12-10T09:00:00Z',
    type: 'review',
  },
];

const INITIAL_AUDIT: AuditLogEntry[] = [
  {
    id: 'aud-1',
    timestamp: '2026-12-12T14:20:00Z',
    actor: 'Platform Moderator',
    action: 'Property rejected',
    targetType: 'property',
    targetId: 'prop-47',
    targetLabel: 'Unverified Waterfront Studio',
    details: 'Exterior photos did not match declared category.',
  },
  {
    id: 'aud-2',
    timestamp: '2026-12-12T16:05:00Z',
    actor: 'Platform Moderator',
    action: 'Property suspended',
    targetType: 'property',
    targetId: 'prop-48',
    targetLabel: 'Highland Glen Retreat',
    details: 'Pending calendar accuracy verification.',
  },
];

const pendingLocalWrites = new Map<string, Promise<boolean>>();

function persistLocalRecord<T>(key: string, value: T): void {
  const written = writeStorage(key, value);
  if (written) writeStorage(key + ':current', true);
  else removeStorage(key + ':current');
  const previous = pendingLocalWrites.get(key) ?? Promise.resolve(true);
  const pending = previous.catch(() => false).then(() => idbSetRecord(key, value));
  pendingLocalWrites.set(key, pending);
  void pending.finally(() => {
    if (pendingLocalWrites.get(key) === pending) pendingLocalWrites.delete(key);
  });
}

async function readLocalRecordWithMigration<T>(key: string, fallback: T): Promise<T> {
  if (readStorage(key + ':current', false)) {
    const current = readStorage<T | undefined>(key, undefined);
    if (current !== undefined) return current;
  }
  const fromIdb = await idbGetRecord<T>(key);
  if (fromIdb !== undefined) return fromIdb;
  return readStorage<T>(key, fallback);
}

function resolvePrimaryRole(roles: UserRole[]): UserRole {
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('host')) return 'host';
  return 'traveler';
}

function simpleLocalHash(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24);
  }
  return `lh_${(hash >>> 0).toString(16)}`;
}

interface AppContextValue {
  hydrated: boolean;
  appMode: AppOperatingMode;
  supabaseConfigured: boolean;
  connectedError: string | null;
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (key: keyof Dictionary, vars?: Record<string, string | number>) => string;
  currency: CurrencyCode;
  setCurrency: (cur: CurrencyCode) => void;
  formatPrice: (amountMinor: number, sourceCurrency?: CurrencyCode) => string;
  favorites: string[];
  toggleFavorite: (propertyId: string) => void;
  isFavorite: (propertyId: string) => boolean;
  savedSearches: SavedSearch[];
  saveSearch: (search: Omit<SavedSearch, 'id' | 'createdAt'>) => void;
  removeSavedSearch: (id: string) => void;
  recentlyViewed: string[];
  recordPropertyView: (propertyId: string) => void;
  user: UserAccount | null;
  users: UserAccount[];
  signInDemo: (account: UserAccount) => boolean;
  signInWithCredentials: (
    email: string,
    password: string
  ) => { ok: true; user: UserAccount } | { ok: false; error: string };
  registerAccount: (params: {
    name: string;
    email: string;
    password: string;
    role: 'traveler' | 'host';
    city?: string;
    country?: string;
  }) => { ok: true; user: UserAccount } | { ok: false; error: string };
  signOutDemo: () => void;
  updateUserProfile: (patch: Partial<UserAccount>) => void;
  updateUserStatusOrRole: (
    userId: string,
    patch: { status?: 'active' | 'suspended'; role?: UserRole; roles?: UserRole[] },
    actor?: string
  ) => void;
  activateHostProfile: (params: {
    city: string;
    country: string;
    bio: string;
    languages?: string[];
  }) => Promise<Host | null>;
  hosts: Host[];
  updateHostProfile: (
    hostId: string,
    patch: Partial<Host>,
    actor?: string
  ) => void;
  properties: Property[];
  publishedProperties: Property[];
  submitHostProperty: (newProp: Property, initialBlocks?: string[]) => Promise<boolean>;
  updatePropertyOverride: (
    propertyId: string,
    patch: PropertyOverride,
    auditMeta?: { actor: string; action: string; details: string },
    actorIsAdmin?: boolean
  ) => Promise<boolean>;
  reservations: Reservation[];
  addDemoReservation: (res: Reservation) => boolean;
  transitionReservation: (
    reservationId: string,
    nextStatus: ReservationStatus,
    actor?: string
  ) => Promise<boolean>;
  blockedDates: BlockedDate[];
  toggleBlockedDate: (propertyId: string, date: string, reason?: string) => void;
  setInventoryRange:(propertyId:string,start:string,end:string,available:boolean)=>Promise<boolean>;
  refreshCalendarData:()=>Promise<void>;
  reviews: Review[];
  addReview: (params: {
    propertyId: string;
    reservationId: string;
    rating: number;
    authorLocation: string;
    comment: string;
  }) => Promise<{ ok: true } | { ok: false; error: string }>;
  reportReview: (reviewId: string, reason: string) => void;
  resolveReportedReview: (reviewId: string, action: 'dismiss' | 'remove', actor: string) => void;
  threads: MessageThread[];
  sendMessage: (params: {
    propertyId: string;
    propertyTitle: string;
    hostId: string;
    hostName: string;
    text: string;
    sender: 'guest' | 'host';
    guestId?: string;
    guestEmail?: string;
    guestName?: string;
  }) => Promise<boolean>;
  notifications: NotificationItem[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  platformSettings: PlatformSettings;
  updatePlatformSettings: (patch: Partial<PlatformSettings>, actor?: string) => void;
  contactInquiries: ContactInquiry[];
  submitContactInquiry: (params: { name: string; email: string; message: string }) => Promise<boolean>;
  auditLog: AuditLogEntry[];
  addAuditEntry: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
  compactHeaderSearchActive: boolean;
  setCompactHeaderSearchActive: (val: boolean) => void;
  headerSearchValue: string;
  setHeaderSearchValue: (val: string) => void;
  expandSearchRequestSeq: number;
  requestExpandSearch: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const env = useMemo(() => getEnvValidation(), []);
  const appMode = env.mode;
  const supabaseConfigured = env.supabaseConfigured;

  const [hydrated, setHydrated] = useState(false);
  const [connectedError, setConnectedError] = useState<string | null>(env.configError);
  const [locale, setLocaleState] = useState<Locale>('en');
  const [currency, setCurrencyState] = useState<CurrencyCode>('TND');
  const [connectedFavorites, setFavorites] = useState<string[]>([]);
  const [localCollections, setLocalCollections] = useState<LocalCollections>({});
  const [connectedSavedSearches, setSavedSearches] = useState<SavedSearch[]>([]);
  const [user, setUser] = useState<UserAccount | null>(null);
  const connectedSession = useRef<string | null>(null);
  const favoriteWrites = useRef(new Set<string>());
  const refreshConnected = useRef<()=>Promise<void>>(async()=>{});
  const collection = getLocalCollection(localCollections, user);
  const favorites = appMode === 'demo' ? collection.favorites : connectedFavorites;
  const savedSearches = appMode === 'demo' ? collection.savedSearches : connectedSavedSearches;
  const recentlyViewed = collection.recentlyViewed;
  const [users, setUsers] = useState<UserAccount[]>(appMode === 'demo' ? SEED_USERS : []);
  const [hosts, setHosts] = useState<Host[]>(appMode === 'demo' ? SEED_HOSTS : []);
  const [customProperties, setCustomProperties] = useState<Property[]>([]);
  const [connectedProperties, setConnectedProperties] = useState<Property[]>([]);
  const [propertyOverrides, setPropertyOverrides] = useState<Record<string, PropertyOverride>>({});
  const [reservations, setReservations] = useState<Reservation[]>(
    appMode === 'demo' ? SEED_RESERVATIONS.filter(r=>SEED_PROPERTIES.some(p=>p.id===r.propertyId&&isTunisiaStay(p))) : []
  );
  const [blockedDates, setBlockedDates] = useState<BlockedDate[]>(
    appMode === 'demo' ? SEED_BLOCKED_DATES : []
  );
  const [reviews, setReviews] = useState<Review[]>(appMode === 'demo' ? SEED_REVIEWS : []);
  const [threads, setThreads] = useState<MessageThread[]>(
    appMode === 'demo' ? SEED_MESSAGE_THREADS : []
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    appMode === 'demo' ? INITIAL_NOTIFICATIONS : []
  );
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>(
    DEFAULT_PLATFORM_SETTINGS
  );
  const [contactInquiries, setContactInquiries] = useState<ContactInquiry[]>([]);
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>(
    appMode === 'demo' ? INITIAL_AUDIT : []
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [compactHeaderSearchActive, setCompactHeaderSearchActive] = useState(false);
  const [headerSearchValue, setHeaderSearchValue] = useState('');
  const [expandSearchRequestSeq, setExpandSearchRequestSeq] = useState(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
      setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  // Local persistent hydration (IndexedDB + localStorage migration)
  useEffect(() => {
    if (appMode !== 'demo') return;
    let active = true;

    let generation = 0;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const hydrateLocal = async () => {
      const currentGeneration = ++generation;
      const [
        savedLoc,
        savedCur,
        savedFavs,
        savedSrch,
        savedRecent,
        savedCollections,
        savedUsr,
        savedUsers,
        savedHosts,
        savedRes,
        savedCustom,
        savedOverrides,
        savedBlocked,
        savedThreads,
        savedReviews,
        savedNotifs,
        savedSettings,
        savedInquiries,
        savedAudit,
      ] = await Promise.all([
        readLocalRecordWithMigration<Locale>(STORAGE_KEYS.locale, 'en'),
        readLocalRecordWithMigration<CurrencyCode>(STORAGE_KEYS.currency, 'TND'),
        readLocalRecordWithMigration<string[]>(STORAGE_KEYS.favorites, []),
        readLocalRecordWithMigration<SavedSearch[]>(STORAGE_KEYS.savedSearches, []),
        readLocalRecordWithMigration<string[]>(STORAGE_KEYS.recentlyViewed, []),
        readLocalRecordWithMigration<LocalCollections | null>(STORAGE_KEYS.localCollections, null),
        readLocalRecordWithMigration<UserAccount | null>(STORAGE_KEYS.user, null),
        readLocalRecordWithMigration<UserAccount[]>(STORAGE_KEYS.users, SEED_USERS),
        readLocalRecordWithMigration<Host[]>(STORAGE_KEYS.hosts, SEED_HOSTS),
        readLocalRecordWithMigration<Reservation[]>(STORAGE_KEYS.reservations, SEED_RESERVATIONS),
        readLocalRecordWithMigration<Property[]>(STORAGE_KEYS.customProperties, []),
        readLocalRecordWithMigration<Record<string, PropertyOverride>>(
          STORAGE_KEYS.propertyOverrides,
          {}
        ),
        readLocalRecordWithMigration<BlockedDate[]>(
          STORAGE_KEYS.blockedDates,
          SEED_BLOCKED_DATES
        ),
        readLocalRecordWithMigration<MessageThread[]>(STORAGE_KEYS.threads, SEED_MESSAGE_THREADS),
        readLocalRecordWithMigration<Review[]>(STORAGE_KEYS.reviews, SEED_REVIEWS),
        readLocalRecordWithMigration<NotificationItem[]>(
          STORAGE_KEYS.notifications,
          INITIAL_NOTIFICATIONS
        ),
        readLocalRecordWithMigration<PlatformSettings>(
          STORAGE_KEYS.platformSettings,
          DEFAULT_PLATFORM_SETTINGS
        ),
        readLocalRecordWithMigration<ContactInquiry[]>(STORAGE_KEYS.contactInquiries, []),
        readLocalRecordWithMigration<AuditLogEntry[]>(STORAGE_KEYS.auditLog, INITIAL_AUDIT),
      ]);

      if (!active || currentGeneration !== generation) return;

      setLocaleState(savedLoc);
      setCurrencyState(savedCur);
      const restoredCollections = savedCollections ?? { anonymous: { favorites: savedFavs, savedSearches: savedSrch, recentlyViewed: savedRecent } };
      setLocalCollections(restoredCollections);
      const restoredUser = savedUsr ? savedUsers.find((u) => u.id === savedUsr.id && u.status !== 'suspended') ?? null : null;
      setUser(restoredUser);
      setUsers(savedUsers.length > 0 ? savedUsers : SEED_USERS);
      setHosts(savedHosts.length > 0 ? savedHosts : SEED_HOSTS);
      const localIds=new Set([...savedCustom,...SEED_PROPERTIES,TUNISIA_PENDING_SAMPLE].filter(isTunisiaStay).map(p=>p.id));
      setReservations(savedRes.filter(r=>localIds.has(r.propertyId)));
      setCustomProperties(savedCustom);
      setPropertyOverrides(savedOverrides);
      setBlockedDates(savedBlocked.filter(r=>localIds.has(r.propertyId)));
      setThreads(savedThreads.filter(r=>localIds.has(r.propertyId)));
      setReviews(savedReviews.filter(r=>localIds.has(r.propertyId)));
      setNotifications(savedNotifs);
      setPlatformSettings({
        ...DEFAULT_PLATFORM_SETTINGS,
        ...savedSettings,
        plans:
          savedSettings?.plans?.length === 2
            ? savedSettings.plans
            : DEFAULT_PLATFORM_SETTINGS.plans,
        enabledCurrencies:
          savedSettings?.enabledCurrencies?.length > 0
            ? savedSettings.enabledCurrencies
            : DEFAULT_PLATFORM_SETTINGS.enabledCurrencies,
      });
      setContactInquiries(savedInquiries);
      setAuditLog(savedAudit);
      setHydrated(true);
    };

    void hydrateLocal();
    const onStorage = (event: StorageEvent) => {
      if (event.storageArea !== window.localStorage || (event.key !== null && !Object.values(STORAGE_KEYS).some(key => event.key === key || event.key === key + ':current'))) return;
      generation++;
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => { void hydrateLocal(); }, 60);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      clearTimeout(refreshTimer);
      window.removeEventListener('storage', onStorage);
    };
  }, [appMode]);

  // Connected mode hydration & Supabase auth synchronization (preserved for future activation)
  useEffect(() => {
    if (appMode !== 'connected') return;

    let active = true;

    let generation = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const clearPrivate = () => {
      connectedSession.current = null;
      setUser(null);
      setFavorites([]);
      setSavedSearches([]);
      setReservations([]);
      setThreads([]);
      setNotifications([]);setAuditLog([]);setContactInquiries([]);setUsers([]);
    };
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      timer=setTimeout(()=>{if(active){setConnectedError(env.configError ?? 'Connected credentials are not configured.');setHydrated(true);}},0);
      return () => { active = false;clearTimeout(timer); };
    }

    const loadSession = async (expectedGeneration: number) => {
      if (!active || generation !== expectedGeneration) return;
      const authRes = await supabase.auth.getUser();
      if (!active || generation !== expectedGeneration) return;
      const account = authRes.data.user;
      const repo = new SupabaseMarketplaceRepository(supabase);
      const [propsRes, hostCatalog, settingsRes] = await Promise.all([
        repo.listPublishedProperties(Boolean(account)),
        supabase.from('host_profiles').select('id,slug,display_name,city,country,bio,languages,response_rate_pct,response_time_hours,avatar_url,is_verified,hosting_suspended,created_at'),
        supabase.rpc('read_marketplace_settings',{}),
      ]);
      if (!active || generation !== expectedGeneration) return;
      const settings=settingsRes.data as {allow_instant_booking?:boolean;maintenance_banner?:string;enabled_currencies?:CurrencyCode[]} | null;
      const enabled=Array.isArray(settings?.enabled_currencies)?settings.enabled_currencies.filter(c=>c in CURRENCIES):DEFAULT_PLATFORM_SETTINGS.enabledCurrencies;
      setPlatformSettings({...DEFAULT_PLATFORM_SETTINGS,requireListingApproval:true,allowInstantBooking:settings?.allow_instant_booking!==false,maintenanceBanner:typeof settings?.maintenance_banner==='string'?settings.maintenance_banner:'',enabledCurrencies:enabled.includes('USD')?enabled:['USD',...enabled]});
      const visibleHosts=(hostCatalog.data ?? []).map(h => ({
        id:h.id, slug:h.slug, name:h.display_name, city:h.city, country:h.country,
        bio:h.bio, languages:h.languages, joinedYear:Number(h.created_at.slice(0,4)),
        responseRate:h.response_rate_pct,responseTimeHours:h.response_time_hours,
        avatarUrl:h.avatar_url ?? '',verifiedDemo:h.is_verified,planId:'free' as const,status:h.hosting_suspended?'suspended' as const:'active' as const,
      }));
      setHosts(hostCatalog.error?[]:visibleHosts);
      const [calendar,reviewRows]=await Promise.all([repo.readCalendar(propsRes.ok?propsRes.data:[]),repo.listReviews()]);
      if (!active || generation!==expectedGeneration)return;
      // Never show a bookable catalog when availability retrieval is incomplete.
      setConnectedProperties(propsRes.ok && calendar.ok ? propsRes.data : []);
      setBlockedDates(calendar.ok?calendar.data:[]);
      setReviews(reviewRows.ok?reviewRows.data:[]);
      if (!propsRes.ok || hostCatalog.error || !calendar.ok || !reviewRows.ok) {
        setConnectedError(!propsRes.ok ? propsRes.error : hostCatalog.error?.message ?? (!calendar.ok?calendar.error:!reviewRows.ok?reviewRows.error:'Catalog unavailable'));
      } else setConnectedError(null);
      if (!account) { clearPrivate(); setHydrated(true); return; }
      const userId = account.id;
      const [profileRes, rolesRes, hostRes, prefsRes, favsRes, searchRes, resList] = await Promise.all([
        supabase.from('profiles').select('full_name,phone,bio,avatar_url,account_status').eq('id',userId).maybeSingle(),
        supabase.from('user_roles').select('role').eq('user_id',userId),
        supabase.from('host_profiles').select('id,slug,display_name,city,country,bio,languages,response_rate_pct,response_time_hours,avatar_url,is_verified,hosting_suspended,created_at').eq('user_id',userId).maybeSingle(),
        supabase.from('user_preferences').select('preferred_locale,preferred_currency').eq('user_id',userId).maybeSingle(),
        supabase.from('favorites').select('property_id').eq('user_id',userId),
        supabase.from('saved_searches').select('id,label,query_string,destination,category_slug,created_at').eq('user_id',userId).order('created_at',{ascending:false}).limit(20),
        repo.listUserReservations(userId,true),
      ]);
      if (!active || generation !== expectedGeneration) return;
      const roles: UserRole[] = (rolesRes.data ?? []).map(r=>r.role as UserRole);
      if (profileRes.error || rolesRes.error || hostRes.error || prefsRes.error || !profileRes.data || !roles.length) {
        clearPrivate();
        setConnectedError('Unable to verify your connected account and permissions.');
        setHydrated(true);
        return;
      }
      const ownHost=hostRes.data;
      if(ownHost){
        const mapped={id:ownHost.id,userId,slug:ownHost.slug,name:ownHost.display_name,city:ownHost.city,country:ownHost.country,bio:ownHost.bio,languages:ownHost.languages,joinedYear:Number(ownHost.created_at.slice(0,4)),responseRate:ownHost.response_rate_pct,responseTimeHours:ownHost.response_time_hours,avatarUrl:ownHost.avatar_url ?? '',verifiedDemo:ownHost.is_verified,planId:'free' as const,status:ownHost.hosting_suspended?'suspended' as const:'active' as const};
        setHosts([mapped,...visibleHosts.filter(h=>h.id!==ownHost.id)]);
      }
      const prefLocale=(prefsRes.data?.preferred_locale as Locale | undefined) ?? 'en';
      const prefCurrency=(prefsRes.data?.preferred_currency as CurrencyCode | undefined) ?? 'USD';
      connectedSession.current=userId;
      setLocaleState(prefLocale);setCurrencyState(prefCurrency);
      setFavorites(favsRes.error?[]:(favsRes.data ?? []).map(f=>f.property_id));
      setSavedSearches(searchRes.error?[]:(searchRes.data ?? []).map(s=>({id:s.id,label:s.label,queryString:s.query_string,destination:s.destination ?? undefined,category:s.category_slug ?? undefined,createdAt:s.created_at})));
      setReservations(resList.ok?resList.data:[]);
      const inbox=await repo.listThreads(propsRes.ok?propsRes.data:[],visibleHosts,userId,profileRes.data.full_name || 'Traveler');
      if(!active || generation!==expectedGeneration)return;
      setThreads(inbox.ok?inbox.data:[]);
      const noticeRes=await supabase.from('notifications').select('*').eq('user_id',userId).eq('channel','in_app').order('created_at',{ascending:false}).limit(60);
      if(!active || generation!==expectedGeneration)return;
      setNotifications(noticeRes.error?[]:(noticeRes.data ?? []).map(n=>({id:n.id,userId:n.user_id,roleTarget:'all',title:n.title,body:n.body,href:['/account','/account/trips','/host/dashboard'].includes(n.href)?n.href:'/account',read:!!n.read_at,createdAt:n.created_at,type:(['reservation','message','listing','review'].includes(n.notification_type)?n.notification_type:'system') as NotificationItem['type']})));
      if(noticeRes.error)setConnectedError(noticeRes.error.message);
      if(roles.includes('admin')){
        const [reports,audit,inquiries,accounts,accountRoles]=await Promise.all([
          supabase.from('content_reports').select('target_id,reason').eq('target_type','review').in('status',['open','reviewing']).limit(200),
          supabase.from('audit_logs').select('*').order('created_at',{ascending:false}).limit(120),
          supabase.from('contact_inquiries').select('id,name,email,message,created_at').order('created_at',{ascending:false}).limit(100),
          supabase.from('profiles').select('id,full_name,email,account_status,created_at').order('created_at',{ascending:false}).limit(200),
          supabase.from('user_roles').select('user_id,role').limit(600),
        ]);
        if(!active || generation!==expectedGeneration)return;
        if(reports.error || audit.error || inquiries.error || accounts.error || accountRoles.error)setConnectedError('Some administration data could not be loaded.');
        if(reviewRows.ok && !reports.error)setReviews(reviewRows.data.map(r=>{const report=reports.data?.find(x=>x.target_id===r.id);return report?{...r,reported:true,reportReason:report.reason}:r;}));
        setAuditLog(audit.error?[]:(audit.data ?? []).map(r=>({id:r.id,timestamp:r.created_at,actor:r.actor_label,action:r.action,targetType:(r.target_type==='storage'?'platform':r.target_type) as AuditLogEntry['targetType'],targetId:r.target_id,targetLabel:r.target_label,details:r.details})));
        setContactInquiries(inquiries.error?[]:(inquiries.data ?? []).map(r=>({id:r.id,name:r.name,email:r.email,message:r.message,createdAt:r.created_at})));
        setUsers(accounts.error || accountRoles.error?[]:(accounts.data ?? []).map(a=>{const assigned=(accountRoles.data ?? []).filter(r=>r.user_id===a.id).map(r=>r.role as UserRole);return {id:a.id,name:a.full_name,email:a.email,role:resolvePrimaryRole(assigned),roles:assigned,preferredLocale:'en',preferredCurrency:'USD',createdAt:a.created_at,status:a.account_status,isDemoAccount:false};}));
      }else{setAuditLog([]);setContactInquiries([]);setUsers([]);}
      if(!inbox.ok)setConnectedError(inbox.error);
      if(favsRes.error || searchRes.error || !resList.ok) setConnectedError(favsRes.error?.message ?? searchRes.error?.message ?? (!resList.ok?resList.error:'Account data unavailable'));
      setUser({id:userId,name:profileRes.data.full_name || account.email?.split('@')[0] || 'Account',email:account.email ?? '',role:resolvePrimaryRole(roles),roles,hostId:hostRes.data?.id ?? undefined,preferredLocale:prefLocale,preferredCurrency:prefCurrency,phone:profileRes.data.phone ?? undefined,bio:profileRes.data.bio ?? undefined,avatarUrl:profileRes.data.avatar_url ?? undefined,status:profileRes.data.account_status,isDemoAccount:false});
      setHydrated(true);
    };
    const schedule = () => {
      const current=++generation;
      clearTimeout(timer);
      clearPrivate();setHydrated(false);
      setConnectedProperties([]);setHosts([]);setBlockedDates([]);setReviews([]);
      // Defer API calls outside the auth callback to avoid re-entering the auth lock.
      timer=setTimeout(()=>{void loadSession(current).catch(()=>{
        if(active && generation===current){clearPrivate();setConnectedError('Connected account lookup failed.');setHydrated(true);}
      });},0);
    };
    const {data:{subscription}}=supabase.auth.onAuthStateChange((event,session)=>{
      if(!active || event==='TOKEN_REFRESHED')return;
      // Repeated same-account SIGNED_IN events must not erase the current workspace.
      if(event==='SIGNED_IN' && session?.user.id===connectedSession.current)return;
      schedule();
    });
    const refresh=async()=>{const current=++generation;await loadSession(current);};
    refreshConnected.current=refresh;
    const onFocus=()=>{void refresh().catch(()=>{if(active)setConnectedError('Unable to refresh connected workspace.');});};
    window.addEventListener('focus',onFocus);
    const initialTimer=setTimeout(schedule,0);
    return ()=>{window.removeEventListener('focus',onFocus);clearTimeout(initialTimer);active=false;generation++;clearTimeout(timer);subscription.unsubscribe();connectedSession.current=null;refreshConnected.current=async()=>{};};
  }, [appMode, env.configError]);

  useEffect(() => { document.documentElement.dataset.whReady = hydrated ? 'true' : 'false'; }, [hydrated]);

  const setLocale = useCallback(
    (loc: Locale) => {
      setLocaleState(loc);
      persistLocalRecord(STORAGE_KEYS.locale, loc);

      if (appMode === 'connected' && user && !user.isDemoAccount) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          const repo = new SupabaseMarketplaceRepository(supabase);
          void repo.saveUserPreferences(user.id, { locale: loc, currency });
        }
      }
    },
    [appMode, currency, user]
  );

  const setCurrency = useCallback(
    (cur: CurrencyCode) => {
      setCurrencyState(cur);
      persistLocalRecord(STORAGE_KEYS.currency, cur);

      if (appMode === 'connected' && user && !user.isDemoAccount) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          const repo = new SupabaseMarketplaceRepository(supabase);
          void repo.saveUserPreferences(user.id, { locale, currency: cur });
        }
      }
    },
    [appMode, locale, user]
  );

  const { t, formatPrice } = useLocalePresentation(locale, currency);

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'read' | 'createdAt'>) => {
      if (appMode !== 'demo') return;
      const full: NotificationItem = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        read: false,
        createdAt: new Date().toISOString(),
      };
      setNotifications((prev) => {
        const next = [full, ...prev].slice(0, 60);
        persistLocalRecord(STORAGE_KEYS.notifications, next);
        return next;
      });
    },
    [appMode]
  );

  const markNotificationRead = useCallback((id: string) => {
    if(appMode==='connected'){
      const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id)return;
      const owner=user.id;
      void supabase.from('notifications').update({read_at:new Date().toISOString()}).eq('id',id).eq('user_id',owner).select('id').maybeSingle().then(({data,error})=>{if(connectedSession.current!==owner)return;if(error || !data){pushToast(error?.message ?? 'Notification unavailable','error');return;}setNotifications(prev=>prev.map(n=>n.id===id?{...n,read:true}:n));});
      return;
    }
    setNotifications((prev) => {
      const next = prev.map((n) => (n.id === id && canSeeNotification(n, user) ? { ...n, read: true } : n));
      persistLocalRecord(STORAGE_KEYS.notifications, next);
      return next;
    });
  }, [appMode, pushToast, user]);

  const markAllNotificationsRead = useCallback(() => {
    if(appMode==='connected'){
      const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id)return;
      const owner=user.id;
      void supabase.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',owner).is('read_at',null).select('id').then(({data,error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}const ids=new Set((data ?? []).map(n=>n.id));setNotifications(prev=>prev.map(n=>ids.has(n.id)?{...n,read:true}:n));});
      return;
    }
    setNotifications((prev) => {
      const next = prev.map((n) => canSeeNotification(n, user) ? { ...n, read: true } : n);
      persistLocalRecord(STORAGE_KEYS.notifications, next);
      return next;
    });
  }, [appMode, pushToast, user]);

  const addAuditEntry = useCallback(
    (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
      if (appMode !== 'demo') return;
      const full: AuditLogEntry = {
        ...entry,
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timestamp: new Date().toISOString(),
      };
      setAuditLog((prev) => {
        const next = [full, ...prev].slice(0, 120);
        persistLocalRecord(STORAGE_KEYS.auditLog, next);
        return next;
      });
    },
    [appMode]
  );

  const updateCollection = useCallback((change: (current: ReturnType<typeof getLocalCollection>) => ReturnType<typeof getLocalCollection>) => {
    if (!hydrated) return;
    setLocalCollections((prev) => {
      const next = { ...prev, [localScope(user)]: change(getLocalCollection(prev, user)) };
      persistLocalRecord(STORAGE_KEYS.localCollections, next);
      return next;
    });
  }, [hydrated, user]);

  const toggleFavorite = useCallback(
    (propertyId: string) => {
      if (appMode === 'connected') {
        if (!user || user.isDemoAccount) {
          pushToast('Please sign in to save favorites to your account.', 'info');
          return;
        }
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          pushToast('Supabase client unavailable.', 'error');
          return;
        }
        const owner=user.id;
        if(connectedSession.current!==owner) return;
        const key=owner+':'+propertyId;
        if(favoriteWrites.current.has(key)) return;
        favoriteWrites.current.add(key);
        const repo=new SupabaseMarketplaceRepository(supabase);
        void repo.toggleFavorite(owner,propertyId).then(res=>{
          if(connectedSession.current!==owner) return;
          if(!res.ok){pushToast(res.error,'error');return;}
          setFavorites(prev=>res.data.saved?Array.from(new Set([...prev,propertyId])):prev.filter(id=>id!==propertyId));
        }).catch(()=>{if(connectedSession.current===owner)pushToast('Unable to update favorite.','error');}).finally(()=>favoriteWrites.current.delete(key));
        return;
      }

      updateCollection((current) => ({ ...current, favorites: current.favorites.includes(propertyId) ? current.favorites.filter((id) => id !== propertyId) : [...current.favorites, propertyId] }));
    },
    [appMode, pushToast, updateCollection, user]
  );

  const isFavorite = useCallback(
    (propertyId: string) => favorites.includes(propertyId),
    [favorites]
  );

  const saveSearch = useCallback(
    (search: Omit<SavedSearch, 'id' | 'createdAt'>) => {
      const item: SavedSearch = {
        ...search,
        id: `srch-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      if (!hydrated) return;
      if (appMode === 'demo') {
        updateCollection((current) => ({ ...current, savedSearches: [item, ...current.savedSearches.filter((s) => s.queryString !== search.queryString)].slice(0, 20) }));
      } else {
        const supabase=getSupabaseBrowserClient();
        if(!user || !supabase || connectedSession.current!==user.id){pushToast('Sign in to save searches.','info');return;}
        const owner=user.id;
        if(connectedSavedSearches.some(s=>s.queryString===search.queryString)) return;
        if(connectedSavedSearches.length>=20){pushToast('Remove a saved search before adding another.','info');return;}
        void supabase.from('saved_searches').insert({user_id:owner,label:search.label,query_string:search.queryString,destination:search.destination ?? null,category_slug:search.category && search.category!=='all'?search.category:null}).select('id,created_at').single().then(({data,error})=>{
          if(connectedSession.current!==owner)return;
          if(error || !data){pushToast(error?.message ?? 'Unable to save search.','error');return;}
          setSavedSearches(prev=>[{...item,id:data.id,createdAt:data.created_at},...prev].slice(0,20));
          pushToast(translate(locale,'searchSaved'),'success');
        });
        return;
      }
      pushToast(translate(locale, 'searchSaved'), 'success');
    },
    [appMode, connectedSavedSearches, hydrated, locale, pushToast, updateCollection, user]
  );

  const removeSavedSearch = useCallback((id: string) => {
    if (appMode === 'demo') {
      updateCollection((current) => ({ ...current, savedSearches: current.savedSearches.filter((s) => s.id !== id) }));
    } else {
      const supabase=getSupabaseBrowserClient();
      if(!user || !supabase || connectedSession.current!==user.id)return;
      const owner=user.id;
      void supabase.from('saved_searches').delete().eq('id',id).eq('user_id',owner).then(({error})=>{
        if(connectedSession.current!==owner)return;
        if(error){pushToast(error.message,'error');return;}
        setSavedSearches(prev=>prev.filter(s=>s.id!==id));
      });
    }
  }, [appMode, pushToast, updateCollection,user]);

  const recordPropertyView = useCallback((propertyId: string) => {
    updateCollection((current) => current.recentlyViewed[0] === propertyId ? current : { ...current, recentlyViewed: [propertyId, ...current.recentlyViewed.filter((id) => id !== propertyId)].slice(0, 12) });
  }, [updateCollection]);

  const signInDemo = useCallback(
    (account: UserAccount) => {
      if (appMode !== 'demo') {
        pushToast('Local profile sign-in is disabled in connected mode.', 'error');
        return false;
      }
      const stored = users.find((u) => u.id === account.id && u.isDemoAccount);
      if (!hydrated || !stored || stored.status === 'suspended') {
        pushToast(!hydrated ? 'Your workspace is still loading.' : 'This account is unavailable.', 'error');
        return false;
      }
      setUser(stored);
      persistLocalRecord(STORAGE_KEYS.user, stored);
      pushToast(`Signed in as ${stored.name}`, 'success');
      return true;
    },
    [appMode, hydrated, pushToast, users]
  );

  const signInWithCredentials = useCallback(
    (
      email: string,
      password: string
    ): { ok: true; user: UserAccount } | { ok: false; error: string } => {
      if (appMode !== 'demo' || !hydrated) return { ok: false, error: 'Local account workspace is not ready.' };
      const normalized = email.trim().toLowerCase();
      const found = users.find((u) => u.email.toLowerCase() === normalized);
      if (!found) {
        return {
          ok: false,
          error: 'No account matches that email. Select a sample profile or create a new account.',
        };
      }
      if (found.status === 'suspended') {
        return {
          ok: false,
          error: 'This account is currently suspended.',
        };
      }
      if (!found.passwordHash || found.passwordHash !== simpleLocalHash(password)) {
        return {
          ok: false,
          error: 'Incorrect password for this local account.',
        };
      }
      setUser(found);
      persistLocalRecord(STORAGE_KEYS.user, found);
      pushToast(`Signed in as ${found.name}`, 'success');
      return { ok: true, user: found };
    },
    [appMode, hydrated, pushToast, users]
  );

  const registerAccount = useCallback(
    (params: {
      name: string;
      email: string;
      password: string;
      role: 'traveler' | 'host';
      city?: string;
      country?: string;
    }): { ok: true; user: UserAccount } | { ok: false; error: string } => {
      if (appMode !== 'demo' || !hydrated) return { ok: false, error: 'Local account workspace is not ready.' };
      const normalized = params.email.trim().toLowerCase();
      if (users.some((u) => u.email.toLowerCase() === normalized)) {
        return {
          ok: false,
          error: 'An account with this email already exists.',
        };
      }

      const now = new Date().toISOString();
      const userId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      let newHostId: string | undefined;

      if (params.role === 'host') {
        newHostId = `host-${Date.now()}`;
        const slugBase = params.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        const newHost: Host = {
          id: newHostId,
          userId,
          slug: `${slugBase || 'host'}-${String(Date.now()).slice(-4)}`,
          name: params.name.trim(),
          city: params.city?.trim() || 'Tunis',
          country: params.country?.trim() || 'Tunisia',
          joinedYear: new Date().getFullYear(),
          responseRate: 100,
          responseTimeHours: 1,
          languages: ['English'],
          bio: `Independent host welcoming guests on WonderHost.`,
          avatarUrl: '/images/stays/hero-villa.jpg',
          verifiedDemo: false,
          planId: 'free',
          status: 'active',
        };
        setHosts((prev) => {
          const next = [newHost, ...prev];
          persistLocalRecord(STORAGE_KEYS.hosts, next);
          return next;
        });
      }

      const roles: UserRole[] =
        params.role === 'host' ? ['traveler', 'host'] : ['traveler'];
      const newUser: UserAccount = {
        id: userId,
        name: params.name.trim(),
        email: normalized,
        role: params.role,
        roles,
        hostId: newHostId,
        preferredLocale: locale,
        preferredCurrency: currency,
        status: 'active',
        createdAt: now,
        passwordHash: simpleLocalHash(params.password),
        isDemoAccount: false,
      };

      setUsers((prev) => {
        const next = [newUser, ...prev];
        persistLocalRecord(STORAGE_KEYS.users, next);
        return next;
      });
      setUser(newUser);
      persistLocalRecord(STORAGE_KEYS.user, newUser);

      addAuditEntry({
        actor: newUser.name,
        action: params.role === 'host' ? 'Host account registered' : 'Traveler account registered',
        targetType: 'user',
        targetId: newUser.id,
        targetLabel: newUser.name,
        details: newUser.email,
      });

      pushNotification({
        roleTarget: 'admin',
        title: `New ${params.role} account created`,
        body: `${newUser.name} (${newUser.email}) joined WonderHost.`,
        href: '/admin',
        type: 'system',
      });

      pushToast(`Welcome, ${newUser.name}`, 'success');
      return { ok: true, user: newUser };
    },
    [addAuditEntry, appMode, hydrated, currency, locale, pushNotification, pushToast, users]
  );

  const signOutDemo = useCallback(() => {
    if (appMode === 'connected') {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        void supabase.auth.signOut().then(({ error }) => {
          if (error) {
            pushToast(error.message, 'error');
            return;
          }
          connectedSession.current=null;
          setUser(null);
          setFavorites([]);
          setSavedSearches([]);
          setReservations([]);
          setThreads([]);
          setNotifications([]);
          pushToast('Signed out', 'info');
        });
      }
      return;
    }

    setUser(null);
    persistLocalRecord(STORAGE_KEYS.user, null);
    pushToast('Signed out', 'info');
  }, [appMode, pushToast]);

  const updateUserProfile = useCallback(
    (patch: Partial<UserAccount>) => {
      if (appMode === 'connected') {
        if (!user || user.isDemoAccount) return;
        const supabase = getSupabaseBrowserClient();
        if (!supabase) return;

        void Promise.all([
          supabase
            .from('profiles')
            .update({
              full_name: patch.name ?? user.name,
              phone: patch.phone ?? user.phone ?? null,
              bio: patch.bio ?? user.bio ?? null,
            })
            .eq('id', user.id),
          supabase.from('user_preferences').upsert({
            user_id: user.id,
            preferred_locale: patch.preferredLocale ?? locale,
            preferred_currency: patch.preferredCurrency ?? currency,
          }),
        ]).then(([pRes, prefRes]) => {
          if (pRes.error || prefRes.error) {
            pushToast(pRes.error?.message || prefRes.error?.message || 'Update failed', 'error');
            return;
          }
          if (connectedSession.current !== user.id) return;
          setUser((prev) => prev?.id===user.id ? { ...prev, name:patch.name ?? prev.name,phone:patch.phone ?? prev.phone,bio:patch.bio ?? prev.bio,preferredLocale:patch.preferredLocale ?? prev.preferredLocale,preferredCurrency:patch.preferredCurrency ?? prev.preferredCurrency } : prev);
          pushToast('Profile saved', 'success');
        });
        return;
      }

      setUser((prev) => {
        if (!prev) return prev;
        const next = { ...prev, name: patch.name ?? prev.name, phone: patch.phone ?? prev.phone, bio: patch.bio ?? prev.bio, avatarUrl: patch.avatarUrl ?? prev.avatarUrl, preferredLocale: patch.preferredLocale ?? prev.preferredLocale, preferredCurrency: patch.preferredCurrency ?? prev.preferredCurrency };
        persistLocalRecord(STORAGE_KEYS.user, next);
        setUsers((prevUsers) => {
          const updatedUsers = prevUsers.map((u) => (u.id === next.id ? next : u));
          persistLocalRecord(STORAGE_KEYS.users, updatedUsers);
          return updatedUsers;
        });
        return next;
      });
      pushToast('Profile updated', 'success');
    },
    [appMode, currency, locale, pushToast, user]
  );

  const updateUserStatusOrRole = useCallback(
    (
      userId: string,
      patch: { status?: 'active' | 'suspended'; role?: UserRole; roles?: UserRole[] },
      actor = 'Platform Moderator'
    ) => {
      if(!isActiveAdmin(user))return;
      if(appMode==='connected'){
        const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id)return;
        const owner=user.id;
        void Promise.resolve(supabase.rpc('admin_account',{p_id:userId,p_status:patch.status,p_role:patch.role})).then(async ({error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}await refreshConnected.current();pushToast('Account moderation saved','success');}).catch(()=>pushToast('Unable to refresh account moderation','error'));
        return;
      }
      const target = users.find((u) => u.id === userId);
      setUsers((prev) => {
        const next = prev.map((u) => (u.id === userId ? { ...u, ...patch } : u));
        persistLocalRecord(STORAGE_KEYS.users, next);
        return next;
      });
      if (user && user.id === userId) {
        const nextUser = { ...user, ...patch };
        setUser(nextUser);
        persistLocalRecord(STORAGE_KEYS.user, nextUser);
      }
      if (target) {
        addAuditEntry({
          actor,
          action: patch.status ? `User ${patch.status}` : 'User role updated',
          targetType: 'user',
          targetId: userId,
          targetLabel: target.name,
          details: JSON.stringify(patch),
        });
      }
      pushToast('Account updated', 'success');
    },
    [addAuditEntry, appMode, pushToast, user, users]
  );

  const activateHostProfile = useCallback(
    async (params: {
      city: string;
      country: string;
      bio: string;
      languages?: string[];
    }): Promise<Host | null> => {
      if (!user || user.status === 'suspended') return null;
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!supabase || connectedSession.current!==user.id)return null;
        const owner=user.id;
        if(user.hostId)return hosts.find(h=>h.id===user.hostId) ?? null;
        const slugBase=user.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/(^-|-$)/g,'').slice(0,48) || 'host';
        const slug=slugBase+'-'+owner.replace(/-/g,'').slice(0,16);
        const {data,error}=await supabase.rpc('activate_host_profile',{p_display_name:user.name.trim().length>=2?user.name.trim():'Host',p_slug:slug,p_city:params.city.trim(),p_country:params.country.trim(),p_bio:params.bio.trim()});
        if(connectedSession.current!==owner)return null;
        if(error || !data){pushToast(error?.message ?? 'Unable to activate host profile.','error');return null;}
        const {data:roleRows,error:roleError}=await supabase.from('user_roles').select('role').eq('user_id',owner);
        if(connectedSession.current!==owner)return null;
        const roles:UserRole[]=(roleRows ?? []).map(r=>r.role as UserRole);
        if(roleError || !roles.includes('host')){pushToast('Unable to verify host permissions. Sign in again.','error');return null;}
        const host:Host={id:data.id,userId:owner,slug:data.slug,name:data.display_name,city:data.city,country:data.country,bio:data.bio,languages:data.languages,joinedYear:Number(data.created_at.slice(0,4)),responseRate:data.response_rate_pct,responseTimeHours:data.response_time_hours,avatarUrl:data.avatar_url ?? '',verifiedDemo:data.is_verified,planId:'free',status:data.hosting_suspended?'suspended':'active'};
        setHosts(prev=>[host,...prev.filter(h=>h.id!==host.id)]);
        setUser(prev=>prev?.id===owner?{...prev,hostId:host.id,roles,role:resolvePrimaryRole(roles)}:prev);
        pushToast(translate(locale,'hostProfileCreated'),'success');
        return host;
      }
      if (user.hostId) {
        const existing = hosts.find((h) => h.id === user.hostId);
        if (existing) return existing;
      }

      const newHostId = `host-${Date.now()}`;
      const slugBase = user.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const newHost: Host = {
        id: newHostId,
        userId: user.id,
        slug: `${slugBase || 'host'}-${String(Date.now()).slice(-4)}`,
        name: user.name,
        city: params.city.trim() || 'Tunis',
        country: params.country.trim() || 'Tunisia',
        joinedYear: new Date().getFullYear(),
        responseRate: 100,
        responseTimeHours: 1,
        languages: params.languages?.length ? params.languages : ['English'],
        bio: params.bio.trim() || 'Independent host on WonderHost.',
        avatarUrl: user.avatarUrl || '/images/stays/hero-villa.jpg',
        verifiedDemo: false,
        planId: 'free',
        status: 'active',
      };

      setHosts((prev) => {
        const next = [newHost, ...prev];
        persistLocalRecord(STORAGE_KEYS.hosts, next);
        return next;
      });

      const nextRoles: UserRole[] = Array.from(
        new Set<UserRole>([...(user.roles ?? [user.role]), 'host'])
      );
      const updatedUser: UserAccount = {
        ...user,
        role: user.role === 'admin' ? 'admin' : 'host',
        roles: nextRoles,
        hostId: newHostId,
      };

      setUser(updatedUser);
      persistLocalRecord(STORAGE_KEYS.user, updatedUser);
      setUsers((prev) => {
        const next = prev.map((u) => (u.id === updatedUser.id ? updatedUser : u));
        persistLocalRecord(STORAGE_KEYS.users, next);
        return next;
      });

      addAuditEntry({
        actor: user.name,
        action: 'Host storefront activated',
        targetType: 'host',
        targetId: newHostId,
        targetLabel: newHost.name,
        details: `${newHost.city}, ${newHost.country}`,
      });

      pushToast(translate(locale, 'hostProfileCreated'), 'success');
      return newHost;
    },
    [addAuditEntry, appMode, hosts, locale, pushToast, user]
  );

  const updateHostProfile = useCallback(
    (hostId: string, patch: Partial<Host>, actor = 'Host') => {
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!user || connectedSession.current!==user.id || !supabase)return;
        const owner=user.id;
        if(isActiveAdmin(user) && (patch.status || patch.verifiedDemo!==undefined)){
          void Promise.resolve(supabase.rpc('admin_host',{p_id:hostId,p_suspended:patch.status?patch.status==='suspended':undefined,p_verified:patch.verifiedDemo})).then(async ({error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}await refreshConnected.current();pushToast('Host moderation saved','success');}).catch(()=>pushToast('Unable to refresh host moderation','error'));
          return;
        }
        if(user.hostId!==hostId)return;
        if(patch.planId || patch.status || patch.verifiedDemo!==undefined){pushToast('Subscription and moderation changes are not available in this workspace.','info');return;}
        const changes={display_name:patch.name,city:patch.city,country:patch.country,bio:patch.bio,languages:patch.languages,avatar_url:patch.avatarUrl};
        void supabase.from('host_profiles').update(changes).eq('id',hostId).select('id,display_name,city,country,bio,languages,avatar_url').single().then(({data,error})=>{
          if(connectedSession.current!==owner)return;
          if(error || !data){pushToast(error?.message ?? 'Unable to save host profile.','error');return;}
          setHosts(prev=>prev.map(h=>h.id===hostId?{...h,name:data.display_name,city:data.city,country:data.country,bio:data.bio,languages:data.languages,avatarUrl:data.avatar_url ?? ''}:h));
          pushToast('Host profile saved','success');
        });
        return;
      }
      if (!ownsHost(user, hostId) && !isActiveAdmin(user)) return;
      const target = hosts.find((h) => h.id === hostId);
      setHosts((prev) => {
        const safePatch = isActiveAdmin(user) ? patch : { name: patch.name, city: patch.city, country: patch.country, bio: patch.bio, languages: patch.languages, avatarUrl: patch.avatarUrl, planId: patch.planId };
        const definedPatch = Object.fromEntries(Object.entries(safePatch).filter(([, value]) => value !== undefined));
        const next = prev.map((h) => (h.id === hostId ? { ...h, ...definedPatch, id: h.id, userId: h.userId } : h));
        persistLocalRecord(STORAGE_KEYS.hosts, next);
        return next;
      });
      if (target) {
        addAuditEntry({
          actor,
          action: 'Host profile updated',
          targetType: 'host',
          targetId: hostId,
          targetLabel: patch.name ?? target.name,
          details: Object.keys(patch).join(', '),
        });
      }
      pushToast('Host profile saved', 'success');
    },
    [addAuditEntry, appMode, hosts, pushToast, user]
  );

  const properties = useMemo(() => {
    if (appMode === 'connected') {
      return marketProperties(connectedProperties);
    }
    const combined = [...customProperties, ...SEED_PROPERTIES, TUNISIA_PENDING_SAMPLE];
    return combined.map((p) => {
      const ov = propertyOverrides[p.id];
      const merged: Property = ov
        ? {
            ...p,
            ...ov,
            specialOffer:
              Object.prototype.hasOwnProperty.call(ov, 'specialOffer') ? ov.specialOffer ?? undefined : p.specialOffer,
            seasonalRates:
              ov.seasonalRates !== undefined ? ov.seasonalRates : p.seasonalRates,
          }
        : p;
      const ratingStats = computePropertyRating(
        merged.id,
        reviews,
        merged.rating,
        merged.reviewCount
      );
      return {
        ...merged,
        rating: ratingStats.rating,
        reviewCount: ratingStats.reviewCount,
      };
    }).filter(isTunisiaStay);
  }, [appMode, connectedProperties, customProperties, propertyOverrides, reviews]);

  const publishedProperties = useMemo(
    () => properties.filter((p) => p.status === 'published' && !hosts.some((h) => h.id === p.hostId && h.status === 'suspended')),
    [properties, hosts]
  );

  const submitHostProperty = useCallback(
    async (newProp: Property, initialBlocks: string[] = []) => {
      if(!isTunisiaStay(newProp)){pushToast('Only properties in Tunisia using Africa/Tunis are accepted during the beta.','error');return false;}
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!supabase || !user || connectedSession.current!==user.id || !ownsHost(user,newProp.hostId) || !user.roles?.includes('host') || hosts.some(h=>h.id===newProp.hostId && h.status==='suspended')){pushToast('An active host profile is required.','error');return false;}
        const error=listingSubmissionError(newProp);
        if(error){pushToast(error,'error');return false;}
        const owner=user.id;
        const result=await new SupabaseMarketplaceRepository(supabase).saveListing(newProp,owner,initialBlocks);
        if(connectedSession.current!==owner)return false;
        if(!result.ok){pushToast(result.error,'error');return false;}
        await refreshConnected.current().catch(()=>pushToast('Listing saved; refresh to reload the workspace.','info'));
        return true;
      }
      if (!ownsHost(user, newProp.hostId) || !hosts.some((h) => h.id === newProp.hostId && h.status !== 'suspended') || !validateSeasonalRates(newProp.seasonalRates ?? [])) return false;
      const nextStatus: PropertyStatus =
        newProp.status === 'draft'
          ? 'draft'
          : platformSettings.requireListingApproval
          ? 'pending_review'
          : 'published';
      if (properties.some(p => p.id === newProp.id || p.slug === newProp.slug)) { pushToast('This listing already exists.', 'error'); return false; }
      if (nextStatus !== 'draft') { const error = listingSubmissionError(newProp); if (error) { pushToast(error, 'error'); return false; } }
      const propToStore: Property = {
        ...newProp,
        status: nextStatus,
      };
      setCustomProperties((prev) => {
        const exists = prev.some((p) => p.id === propToStore.id);
        const next = exists
          ? prev.map((p) => (p.id === propToStore.id ? propToStore : p))
          : [propToStore, ...prev];
        persistLocalRecord(STORAGE_KEYS.customProperties, next);
        return next;
      });
      setBlockedDates((prev) => {
        const next = [...prev, ...Array.from(new Set(initialBlocks)).filter((date) => parseIsoDateUtc(date) && date >= getTodayIsoInTimezone(newProp.timezone)).filter((date) => !prev.some((b) => b.propertyId === newProp.id && b.date === date)).map((date) => ({ id: 'blk-' + newProp.id + '-' + date, propertyId: newProp.id, date, reason: 'Host initial block' }))];
        persistLocalRecord(STORAGE_KEYS.blockedDates, next);
        return next;
      });
      addAuditEntry({
        actor: newProp.hostId,
        action:
          nextStatus === 'draft'
            ? 'Listing draft saved'
            : nextStatus === 'pending_review'
            ? 'Listing submitted for review'
            : 'Listing published',
        targetType: 'property',
        targetId: newProp.id,
        targetLabel: newProp.title,
        details: `${newProp.city}, ${newProp.country}`,
      });
      if (nextStatus === 'pending_review') {
        pushNotification({
          roleTarget: 'admin',
          title: 'New listing submitted for review',
          body: `${newProp.title} (${newProp.city}, ${newProp.country}) awaits approval.`,
          href: '/admin',
          type: 'listing',
        });
      }
      return true;
    },
    [addAuditEntry, appMode, hosts, platformSettings.requireListingApproval, properties, pushNotification, pushToast, user]
  );

  const updatePropertyOverride = useCallback(
    async (
      propertyId: string,
      patch: PropertyOverride,
      auditMeta?: { actor: string; action: string; details: string },
      actorIsAdmin = false
    ) => {
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!supabase || !user || connectedSession.current!==user.id)return false;
        const owner=user.id;
        const target=properties.find(p=>p.id===propertyId);
        if(!target)return false;
        if(!isTunisiaStay({...target,...patch})){pushToast('Only properties in Tunisia are accepted.','error');return false;}
        if(actorIsAdmin){
          if(!isActiveAdmin(user))return false;
          const nextStatus=(patch.status ?? target.status) as DbPropertyStatus;
          const result=await new SupabaseMarketplaceRepository(supabase).moderateListing({propertyId,nextStatus,reason:patch.rejectionReason ?? patch.moderationNote ?? auditMeta?.details,selected:patch.selected});
          if(connectedSession.current!==owner)return false;
          if(!result.ok){pushToast(result.error,'error');return false;}
          await refreshConnected.current().catch(()=>{});pushToast('Listing moderation saved','success');return true;
        }
        if(!ownsHost(user,target.hostId))return false;
        if(patch.seasonalRates && !validateSeasonalRates(patch.seasonalRates)){pushToast('Enter valid seasonal rates.','error');return false;}
        if(patch.images || patch.amenities || patch.cancellationPolicy || patch.wifiMbps!==undefined){
          const merged={...target,...patch,specialOffer:patch.specialOffer===null?undefined:patch.specialOffer ?? target.specialOffer,status:'pending_review' as const};
          const error=listingSubmissionError(merged);
          if(error){pushToast(error,'error');return false;}
          const result=await new SupabaseMarketplaceRepository(supabase).saveListing(merged,owner,[],target);
          if(connectedSession.current!==owner)return false;
          if(!result.ok){pushToast(result.error,'error');return false;}
          await refreshConnected.current().catch(()=>{});pushToast('Listing submitted for re-review','success');return true;
        }
        const payload=JSON.parse(JSON.stringify({...patch,currencyMinorDigits:CURRENCIES[target.currencyCode].minorDigits})) as Json;
        const {error}=await supabase.rpc('edit_listing',{p_id:propertyId,p_patch:payload});
        if(connectedSession.current!==owner)return false;
        if(error){pushToast(error.message,'error');return false;}
        await refreshConnected.current().catch(()=>{});pushToast('Listing updated','success');return true;
      }
      const target = properties.find((p) => p.id === propertyId);
      if (!target || (actorIsAdmin ? !isActiveAdmin(user) : !ownsHost(user, target.hostId))) return false;
      if(!isTunisiaStay({...target,...patch})){pushToast('Only properties in Tunisia are accepted.','error');return false;}
      if (!actorIsAdmin && patch.selected !== undefined) return false;
      if (!actorIsAdmin && patch.status && !(patch.status === 'paused' && target.status === 'published') && !(patch.status === 'pending_review' && ['draft', 'paused', 'changes_requested', 'rejected'].includes(target.status)) && patch.status !== 'archived') return false;
      if ((patch.baseNightlyMinor !== undefined && (!Number.isSafeInteger(patch.baseNightlyMinor) || patch.baseNightlyMinor < 1)) || (patch.cleaningFeeMinor !== undefined && (!Number.isSafeInteger(patch.cleaningFeeMinor) || patch.cleaningFeeMinor < 0)) || (patch.seasonalRates && !validateSeasonalRates(patch.seasonalRates))) {
        pushToast('Enter valid, non-overlapping prices and dates.', 'error');
        return false;
      }

      if (patch.status === 'pending_review' && !actorIsAdmin && target.status === 'draft') { const error = listingSubmissionError(target); if (error) { pushToast(error, 'error'); return false; } }
      let resolvedPatch: PropertyOverride = { ...patch };
      let triggeredReReview = false;

      if (!actorIsAdmin && patch.status === undefined) {
        const needsReReview = requiresReReviewOnMaterialEdit(
          target.status === 'paused' ? 'published' : (target.status as never),
          {
            title: target.title,
            categorySlug: target.category,
            cityName: target.city,
            countryName: target.country,
            maxGuests: target.maxGuests,
          },
          {
            title: patch.title ?? target.title,
            categorySlug: patch.category ?? target.category,
            cityName: patch.city ?? target.city,
            countryName: patch.country ?? target.country,
            maxGuests: patch.maxGuests ?? target.maxGuests,
          }
        );
        if (needsReReview && platformSettings.requireListingApproval) {
          resolvedPatch = {
            ...resolvedPatch,
            status: 'pending_review',
            moderationNote: 'Core listing details edited — queued for admin re-review.',
          };
          triggeredReReview = true;
        }
      }

      setPropertyOverrides((prev) => {
        const next = {
          ...prev,
          [propertyId]: { ...(prev[propertyId] ?? {}), ...resolvedPatch },
        };
        persistLocalRecord(STORAGE_KEYS.propertyOverrides, next);
        return next;
      });

      if (auditMeta) {
        addAuditEntry({
          actor: auditMeta.actor,
          action: auditMeta.action,
          targetType: 'property',
          targetId: propertyId,
          targetLabel: patch.title ?? target.title,
          details: triggeredReReview
            ? `${auditMeta.details} (Returned to review queue after material edit)`
            : auditMeta.details,
        });
      }

      if (triggeredReReview) {
        pushNotification({
          roleTarget: 'admin',
          title: 'Edited listing awaiting re-review',
          body: `${patch.title ?? target.title} had material details updated by its host.`,
          href: '/admin',
          type: 'listing',
        });
        pushToast('Listing updated and sent back for review due to material changes.', 'info');
      } else if (actorIsAdmin && patch.status) {
        pushNotification({
          roleTarget: 'host',
          hostId: target.hostId,
          title: `Listing status: ${patch.status.replace('_', ' ')}`,
          body: `${target.title}${patch.moderationNote ? ` — ${patch.moderationNote}` : ''}`,
          href: '/host/dashboard',
          type: 'listing',
        });
      }
      return true;
    },
    [addAuditEntry, appMode, platformSettings.requireListingApproval, properties, pushNotification, pushToast, user]
  );

  const addDemoReservation = useCallback(
    (res: Reservation) => {
      if (appMode === 'connected') {
        setReservations((prev) => prev.some((r) => r.id === res.id) ? prev : [res, ...prev]);
        return true;
      }
      const prop = publishedProperties.find((item) => item.id === res.propertyId);
      if (!prop || !user || user.status === 'suspended' || ownsHost(user, prop.hostId) || !matchesGuest(res, user)) return false;
      const quote = calculateStayQuote({ property: prop, checkIn: res.checkIn, checkOut: res.checkOut, adults: res.adults, children: res.children, blockedDates, reservations });
      if (!quote.ok || reservations.some((r) => r.id === res.id || (r.propertyId === res.propertyId && matchesGuest(r, user) && ['pending','accepted','confirmed'].includes(r.status) && r.checkIn === res.checkIn && r.checkOut === res.checkOut))) return false;
      res = { ...res, guestId: user.id, guestEmail: user.email, hostId: prop.hostId, currencyCode: prop.currencyCode, status: prop.instantBook && platformSettings.allowInstantBooking ? 'confirmed' : 'pending', nightlyRateMinor: quote.quote.nightlyRateMinor, nights: quote.quote.nights, discountMinor: quote.quote.discountMinor, cleaningFeeMinor: quote.quote.cleaningFeeMinor, taxesMinor: quote.quote.taxesMinor, serviceFeeMinor: quote.quote.serviceFeeMinor, totalMinor: quote.quote.totalMinor };
      setReservations((prev) => {
        const next = [res, ...prev];
        persistLocalRecord(STORAGE_KEYS.reservations, next);
        return next;
      });
      pushNotification({
        roleTarget: 'host',
        hostId: res.hostId,
        title: `New reservation request: ${res.propertyTitle}`,
        body: `${res.guestName} requested ${res.checkIn} to ${res.checkOut} (${res.nights} nights).`,
        href: '/host/dashboard',
        type: 'reservation',
      });
      addAuditEntry({
        actor: res.guestName,
        action: 'Reservation request submitted',
        targetType: 'reservation',
        targetId: res.id,
        targetLabel: `${res.propertyTitle} (${res.guestName})`,
        details: `${res.checkIn} → ${res.checkOut}`,
      });
      return true;
    },
    [addAuditEntry, appMode, pushNotification, publishedProperties, user, blockedDates, reservations, platformSettings.allowInstantBooking]
  );

  const transitionReservation = useCallback(
    async (reservationId: string, nextStatus: ReservationStatus, actor = 'Host'): Promise<boolean> => {
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!supabase || !user || connectedSession.current!==user.id)return false;
        const owner=user.id;
        const result=await new SupabaseMarketplaceRepository(supabase).transitionReservationStatus({reservationId,nextStatus});
        if(connectedSession.current!==owner)return false;
        if(!result.ok){pushToast(result.error,'error');return false;}
        setReservations(prev=>prev.map(r=>r.id===reservationId?{...r,status:result.data.status}:r));
        await refreshConnected.current().catch(()=>{});
        pushToast('Reservation updated','success');return true;
      }

      const target = reservations.find((r) => r.id === reservationId);
      if (!target) return false;
      const prop = properties.find((item) => item.id === target.propertyId);
      if (!mayTransitionLocalReservation(target, nextStatus, user, getTodayIsoInTimezone(prop?.timezone ?? 'UTC'))) {
        pushToast('This reservation action is not available for your account or dates.', 'error');
        return false;
      }

      const check = canAcceptOrConfirmReservation({
        reservation: target,
        nextStatus,
        blockedDates,
        allReservations: reservations,
      });

      if (!check.ok) {
        pushToast(check.reason, 'error');
        return false;
      }

      setReservations((prev) => {
        const next = prev.map((r) =>
          r.id === reservationId ? { ...r, status: nextStatus } : r
        );
        persistLocalRecord(STORAGE_KEYS.reservations, next);
        return next;
      });

      addAuditEntry({
        actor,
        action: `Reservation ${nextStatus}`,
        targetType: 'reservation',
        targetId: reservationId,
        targetLabel: `${target.propertyTitle} (${target.guestName})`,
        details: `Transitioned to ${nextStatus}`,
      });

      if (nextStatus === 'cancelled') {
        pushNotification({
          roleTarget: 'host',
          hostId: target.hostId,
          title: `Reservation cancelled: ${target.propertyTitle}`,
          body: `${target.guestName} cancelled request for ${target.checkIn} → ${target.checkOut}.`,
          href: '/host/dashboard',
          type: 'reservation',
        });
      } else {
        pushNotification({
          userId: target.guestId,
          roleTarget: 'traveler',
          title: `Reservation ${nextStatus}: ${target.propertyTitle}`,
          body:
            nextStatus === 'completed'
              ? `Your stay is complete. You can now leave a review for ${target.propertyTitle}.`
              : `Your dates ${target.checkIn} → ${target.checkOut} were marked ${nextStatus}.`,
          href: '/account/trips',
          type: nextStatus === 'completed' ? 'review' : 'reservation',
        });
      }

      pushToast(`Reservation marked ${nextStatus}`, 'success');
      return true;
    },
    [addAuditEntry, appMode, blockedDates, properties, pushNotification, pushToast, reservations, user]
  );

  const toggleBlockedDate = useCallback(
    (propertyId: string, date: string, reason = 'Host block') => {
      if (!parseIsoDateUtc(date)) return;
      if (appMode==='connected') {
        const supabase=getSupabaseBrowserClient();const target=properties.find(p=>p.id===propertyId);
        if(!supabase || !user || !target || !ownsHost(user,target.hostId) || connectedSession.current!==user.id)return;
        const owner=user.id;const available=blockedDates.some(b=>b.propertyId===propertyId && b.date===date);
        void Promise.resolve(supabase.rpc('set_inventory_day',{p_id:propertyId,p_date:date,p_available:available})).then(async ({error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}await refreshConnected.current();}).catch(()=>pushToast('Unable to update calendar.','error'));
        return;
      }
      const target = properties.find((p) => p.id === propertyId);
      if (!target || !ownsHost(user, target.hostId)) return;
      if (date < getTodayIsoInTimezone(target.timezone)) return;
      const occupied = reservations.some((r) => r.propertyId === propertyId && (r.status === 'accepted' || r.status === 'confirmed') && r.checkIn <= date && date < r.checkOut);
      if (occupied && !blockedDates.some((b) => b.propertyId === propertyId && b.date === date)) {
        pushToast('This night already belongs to an accepted reservation.', 'error');
        return;
      }
      setBlockedDates((prev) => {
        const exists = prev.some((b) => b.propertyId === propertyId && b.date === date);
        const next = exists
          ? prev.filter((b) => !(b.propertyId === propertyId && b.date === date))
          : [...prev, { id: `blk-${Date.now()}-${date}`, propertyId, date, reason }];
        persistLocalRecord(STORAGE_KEYS.blockedDates, next);
        return next;
      });
    },
    [appMode, blockedDates, reservations, pushToast, properties, user]
  );

  const refreshCalendarData=useCallback(async()=>{if(appMode==='connected')await refreshConnected.current();},[appMode]);
  const setInventoryRange=useCallback(async (propertyId:string,start:string,end:string,available:boolean)=>{
    if(appMode!=='connected')return false;
    const supabase=getSupabaseBrowserClient();const property=properties.find(p=>p.id===propertyId);
    if(!supabase || !user || !property || !ownsHost(user,property.hostId) || connectedSession.current!==user.id)return false;
    const owner=user.id;
    const {data,error}=await supabase.rpc('set_inventory_range',{p_id:propertyId,p_start:start,p_end:end,p_available:available});
    if(connectedSession.current!==owner)return false;
    if(error){pushToast(error.message,'error');return false;}
    await refreshConnected.current().catch(()=>{});
    pushToast(`${data ?? 0} nights updated`,'success');return true;
  },[appMode,properties,pushToast,user]);

  const addReview = useCallback(
    async (params: {
      propertyId: string;
      reservationId: string;
      rating: number;
      authorLocation: string;
      comment: string;
    }): Promise<{ ok: true } | { ok: false; error: string }> => {
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!supabase || !user || connectedSession.current!==user.id)return {ok:false,error:'Sign in to review.'};
        if(!reviewSubmissionSchema.safeParse(params).success)return {ok:false,error:'Enter a valid review.'};
        const owner=user.id;
        const {error}=await supabase.from('reviews').insert({property_id:params.propertyId,reservation_id:params.reservationId,author_user_id:owner,author_location:params.authorLocation.trim(),rating:params.rating,comment:params.comment.trim()});
        if(error)return {ok:false,error:error.message};
        if(connectedSession.current===owner)await refreshConnected.current().catch(()=>{});
        pushToast(translate(locale,'reviewSubmitted'),'success');return {ok:true};
      }
      if (!reviewSubmissionSchema.safeParse(params).success) return { ok: false, error: 'Enter a valid rating, location and review.' };
      const res = reservations.find((r) => r.id === params.reservationId);
      if (!res || res.propertyId !== params.propertyId || !matchesGuest(res, user) || !Number.isInteger(params.rating) || params.rating < 1 || params.rating > 5 || params.comment.trim().length < 15) {
        return { ok: false, error: 'Matching completed stay not found.' };
      }
      if (!isReservationEligibleForReview(res, reviews, user?.email, user?.id)) {
        return {
          ok: false,
          error: 'Only completed stays without an existing review can be reviewed.',
        };
      }
      const newReview: Review = {
        id: `rev-${Date.now()}`,
        propertyId: params.propertyId,
        reservationId: params.reservationId,
        userId: user?.id,
        authorName: user?.name ?? res.guestName,
        authorLocation: params.authorLocation.trim(),
        rating: Math.min(5, Math.max(1, Number(params.rating))),
        date: new Date().toISOString().slice(0, 10),
        comment: params.comment.trim(),
      };
      setReviews((prev) => {
        if (prev.some(r => r.reservationId === newReview.reservationId)) return prev;
        const next = [newReview, ...prev];
        persistLocalRecord(STORAGE_KEYS.reviews, next);
        return next;
      });
      pushNotification({
        roleTarget: 'host',
        hostId: res.hostId,
        title: `New ${newReview.rating}★ review on ${res.propertyTitle}`,
        body: `${newReview.authorName}: "${newReview.comment.slice(0, 80)}"`,
        href: `/stays/${res.propertySlug}`,
        type: 'review',
      });
      pushToast(translate(locale, 'reviewSubmitted'), 'success');
      return { ok: true };
    },
    [appMode, locale, pushNotification, pushToast, reservations, reviews, user]
  );

  const reportReview = useCallback(
    (reviewId: string, reason: string) => {
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id){pushToast('Sign in to report a review.','info');return;}
        const owner=user.id;
        void supabase.rpc('report_review',{p_id:reviewId,p_reason:reason}).then(({error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}pushToast(translate(locale,'reportSubmitted'),'success');});
        return;
      }
      setReviews((prev) => {
        const next = prev.map((r) =>
          r.id === reviewId ? { ...r, reported: true, reportReason: reason } : r
        );
        persistLocalRecord(STORAGE_KEYS.reviews, next);
        return next;
      });
      pushNotification({
        roleTarget: 'admin',
        title: 'Review flagged for moderation',
        body: reason,
        href: '/admin',
        type: 'review',
      });
      pushToast(translate(locale, 'reportSubmitted'), 'info');
    },
    [appMode, locale, pushNotification, pushToast,user]
  );

  const resolveReportedReview = useCallback(
    (reviewId: string, action: 'dismiss' | 'remove', actor: string) => {
      if (!isActiveAdmin(user)) return;
      if(appMode==='connected'){
        const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id)return;
        const owner=user.id;
        void Promise.resolve(supabase.rpc('resolve_review_report',{p_id:reviewId,p_remove:action==='remove'})).then(async ({error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}await refreshConnected.current();pushToast('Review moderation saved','success');}).catch(()=>pushToast('Unable to refresh review reports','error'));
        return;
      }
      const target = reviews.find((r) => r.id === reviewId);
      setReviews((prev) => {
        const next =
          action === 'remove'
            ? prev.filter((r) => r.id !== reviewId)
            : prev.map((r) =>
                r.id === reviewId ? { ...r, reported: false, reportReason: undefined } : r
              );
        persistLocalRecord(STORAGE_KEYS.reviews, next);
        return next;
      });
      if (target) {
        addAuditEntry({
          actor,
          action: action === 'remove' ? 'Review removed' : 'Report dismissed',
          targetType: 'review',
          targetId: reviewId,
          targetLabel: `${target.authorName} on ${target.propertyId}`,
          details: target.reportReason ?? 'Moderation action',
        });
      }
    },
    [addAuditEntry, appMode, pushToast, reviews, user]
  );

  const sendMessage = useCallback(
    async (params: {
      propertyId: string;
      propertyTitle: string;
      hostId: string;
      hostName: string;
      text: string;
      sender: 'guest' | 'host';
      guestId?: string;
      guestEmail?: string;
      guestName?: string;
    }) => {
      if (appMode === 'connected') {
        const supabase=getSupabaseBrowserClient();
        if(!supabase || !user || connectedSession.current!==user.id || !params.text.trim() || params.text.trim().length>1000)return false;
        const owner=user.id;
        const thread=threads.find(th=>th.propertyId===params.propertyId && th.hostId===params.hostId && th.guestId===(params.sender==='host'?params.guestId:owner));
        if(!thread && params.sender==='host')return false;
        const response=thread ? await supabase.from('messages').insert({conversation_id:thread.id,sender_user_id:owner,body:params.text.trim()}) : await supabase.rpc('start_conversation',{p_property_id:params.propertyId,p_body:params.text.trim()});
        if(connectedSession.current!==owner)return false;
        if(response.error){pushToast(response.error.message,'error');return false;}
        await refreshConnected.current().catch(()=>{});
        pushToast('Message sent','success');return true;
      }
      if (!user || user.status === 'suspended' || !params.text.trim() || params.text.trim().length > 1000) {
        pushToast('Sign in and enter a message of up to 1000 characters.', 'error');
        return false;
      }
      const targetHost = hosts.find((h) => h.id === params.hostId && h.status !== 'suspended');
      const targetProperty = properties.find((p) => p.id === params.propertyId);
      if (!targetHost || (targetProperty ? targetProperty.hostId !== params.hostId : params.propertyId !== 'host-' + params.hostId)) return false;
      if (params.sender === 'host' && !ownsHost(user, params.hostId)) return false;
      if (params.sender === 'guest' && (ownsHost(user, params.hostId) || (targetProperty && targetProperty.status !== 'published'))) return false;
      const resolvedGuestName = params.sender === 'guest' ? user.name : params.guestName ?? 'Traveler';
      const resolvedGuestId = params.sender === 'guest' ? user.id : params.guestId;
      const resolvedGuestEmail = params.sender === 'guest' ? user.email : params.guestEmail;
      if (params.sender === 'host' && !threads.some((th) => th.hostId === params.hostId && th.propertyId === params.propertyId && sameGuest(th, { guestId: resolvedGuestId, guestEmail: resolvedGuestEmail }))) return false;
      const now = new Date().toISOString();

      setThreads((prev) => {
        const existingIdx = prev.findIndex(
          (th) =>
            th.propertyId === params.propertyId &&
            th.hostId === params.hostId &&
            sameGuest(th, { guestId: resolvedGuestId, guestEmail: resolvedGuestEmail })
        );
        const msg = {
          id: 'msg-' + crypto.randomUUID(),
          sender: params.sender,
          senderName: params.sender === 'host' ? targetHost.name : resolvedGuestName,
          text: params.text.trim(),
          sentAt: now,
        };
        let next: MessageThread[];
        if (existingIdx >= 0) {
          next = prev.map((th, i) =>
            i === existingIdx
              ? { ...th, updatedAt: now, messages: [...th.messages, msg] }
              : th
          );
        } else {
          next = [
            {
              id: 'thread-' + crypto.randomUUID(),
              propertyId: params.propertyId,
              propertyTitle: targetProperty?.title ?? targetHost.name,
              hostId: params.hostId,
              hostName: targetHost.name,
              guestId: resolvedGuestId,
              guestEmail: resolvedGuestEmail,
              guestName: resolvedGuestName,
              updatedAt: now,
              messages: [msg],
            },
            ...prev,
          ];
        }
        persistLocalRecord(STORAGE_KEYS.threads, next);
        return next;
      });

      if (params.sender === 'guest') {
        pushNotification({
          roleTarget: 'host',
          hostId: params.hostId,
          title: `New message about ${params.propertyTitle}`,
          body: `${resolvedGuestName}: ${params.text.slice(0, 75)}`,
          href: '/host/dashboard',
          type: 'message',
        });
      } else {
        pushNotification({
          userId: resolvedGuestId,
          roleTarget: 'traveler',
          title: `Reply from ${params.hostName}`,
          body: `${params.propertyTitle}: ${params.text.slice(0, 75)}`,
          href: '/account/trips',
          type: 'message',
        });
      }

      pushToast('Message sent', 'success');
      return true;
    },
    [appMode, hosts, properties, pushNotification, pushToast, threads, user]
  );

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>, actor = 'Platform Moderator') => {
      if(!isActiveAdmin(user))return;
      if(appMode==='connected'){
        const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id)return;
        if(patch.plans || patch.requireListingApproval!==undefined){pushToast('Billing and mandatory listing review cannot be changed here.','info');return;}
        const owner=user.id;
        const payload=JSON.parse(JSON.stringify({allow_instant_booking:patch.allowInstantBooking,maintenance_banner:patch.maintenanceBanner,enabled_currencies:patch.enabledCurrencies})) as Json;
        void Promise.resolve(supabase.rpc('admin_settings',{p_patch:payload})).then(async ({error})=>{if(connectedSession.current!==owner)return;if(error){pushToast(error.message,'error');return;}await refreshConnected.current();pushToast('Marketplace settings saved','success');}).catch(()=>pushToast('Unable to refresh settings','error'));
        return;
      }
      setPlatformSettings((prev) => {
        const next: PlatformSettings = { ...prev, ...patch };
        persistLocalRecord(STORAGE_KEYS.platformSettings, next);
        return next;
      });
      addAuditEntry({
        actor,
        action: 'Platform configuration updated',
        targetType: 'platform',
        targetId: 'platform-settings',
        targetLabel: 'WonderHost settings',
        details: Object.keys(patch).join(', '),
      });
      pushToast('Platform settings saved', 'success');
    },
    [addAuditEntry, appMode, pushToast, user]
  );

  const submitContactInquiry = useCallback(
    async (params: { name: string; email: string; message: string }):Promise<boolean> => {
      if(appMode==='connected'){
        const supabase=getSupabaseBrowserClient();if(!supabase || !user || connectedSession.current!==user.id){pushToast('Sign in to submit a support request.','info');return false;}
        const owner=user.id;
        const {error}=await supabase.rpc('submit_contact',{p_message:params.message});
        if(connectedSession.current!==owner)return false;
        if(error){pushToast(error.message,'error');return false;}
        pushToast('Support inquiry received','success');return true;
      }
      const inquiry: ContactInquiry = {
        id: `inq-${Date.now()}`,
        name: params.name.trim(),
        email: params.email.trim(),
        message: params.message.trim(),
        createdAt: new Date().toISOString(),
      };
      setContactInquiries((prev) => {
        const next = [inquiry, ...prev].slice(0, 50);
        persistLocalRecord(STORAGE_KEYS.contactInquiries, next);
        return next;
      });
      pushNotification({
        roleTarget: 'admin',
        title: `Contact inquiry from ${inquiry.name}`,
        body: inquiry.message.slice(0, 90),
        href: '/admin',
        type: 'system',
      });
      pushToast(translate(locale, 'contactSuccessNotice'), 'success');
      return true;
    },
    [appMode,locale, pushNotification, pushToast,user]
  );

  const requestExpandSearch = useCallback(() => {
    setExpandSearchRequestSeq((s) => s + 1);
  }, []);

  const value: AppContextValue = {
    hydrated,
    appMode,
    supabaseConfigured,
    connectedError,
    locale,
    setLocale,
    t,
    currency,
    setCurrency,
    formatPrice,
    favorites,
    toggleFavorite,
    isFavorite,
    savedSearches,
    saveSearch,
    removeSavedSearch,
    recentlyViewed,
    recordPropertyView,
    user,
    users: appMode === 'demo' && !isActiveAdmin(user) ? users.filter((u) => u.isDemoAccount || u.id === user?.id) : users,
    signInDemo,
    signInWithCredentials,
    registerAccount,
    signOutDemo,
    updateUserProfile,
    updateUserStatusOrRole,
    activateHostProfile,
    hosts,
    updateHostProfile,
    properties,
    publishedProperties,
    submitHostProperty,
    updatePropertyOverride,
    reservations,
    addDemoReservation,
    transitionReservation,
    blockedDates,
    toggleBlockedDate,
    setInventoryRange,
    refreshCalendarData,
    reviews,
    addReview,
    reportReview,
    resolveReportedReview,
    threads: appMode === 'demo' ? threads.filter((th) => ownsHost(user, th.hostId) || matchesGuest(th, user)) : threads,
    sendMessage,
    notifications: appMode === 'demo' ? notifications.filter((n) => canSeeNotification(n, user)) : notifications,
    markNotificationRead,
    markAllNotificationsRead,
    platformSettings,
    updatePlatformSettings,
    contactInquiries: isActiveAdmin(user) ? contactInquiries : [],
    submitContactInquiry,
    auditLog: isActiveAdmin(user) ? auditLog : [],
    addAuditEntry,
    toasts,
    pushToast,
    dismissToast,
    compactHeaderSearchActive,
    setCompactHeaderSearchActive,
    headerSearchValue,
    setHeaderSearchValue,
    expandSearchRequestSeq,
    requestExpandSearch,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
