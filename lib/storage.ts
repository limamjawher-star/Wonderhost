'use client';

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeStorage<T>(key: string, value: T): boolean {
  if (typeof window === 'undefined') return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStorage(key: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export const STORAGE_KEYS = {
  locale: 'wh_locale_v1',
  currency: 'wh_currency_v1',
  localCollections: 'wh_local_collections_v2',
  favorites: 'wh_favorites_v1',
  savedSearches: 'wh_saved_searches_v1',
  recentlyViewed: 'wh_recently_viewed_v1',
  user: 'wh_demo_user_v1',
  users: 'wh_users_v1',
  hosts: 'wh_hosts_v1',
  reservations: 'wh_demo_reservations_v1',
  customProperties: 'wh_custom_properties_v1',
  propertyOverrides: 'wh_property_overrides_v1',
  blockedDates: 'wh_blocked_dates_v1',
  onboardingDraft: 'wh_host_onboarding_draft_v1',
  threads: 'wh_demo_threads_v1',
  reviews: 'wh_demo_reviews_v1',
  notifications: 'wh_notifications_v1',
  platformSettings: 'wh_platform_settings_v1',
  contactInquiries: 'wh_contact_inquiries_v1',
  auditLog: 'wh_admin_audit_log_v1',
} as const;
