export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'AED' | 'TND' | 'CAD' | 'CHF' | 'AUD';

export type Locale = 'en' | 'fr' | 'ar';

export type PropertyCategory =
  | 'villa'
  | 'apartment'
  | 'chalet'
  | 'guesthouse'
  | 'boutique_hotel'
  | 'cabin'
  | 'beachfront'
  | 'unique_stay';

export type ExperienceTag =
  | 'romantic'
  | 'family'
  | 'digital_detox'
  | 'remote_work'
  | 'nature'
  | 'luxury'
  | 'beach'
  | 'mountain'
  | 'pet_friendly'
  | 'last_minute';

export type AmenityKey =
  | 'wifi'
  | 'pool'
  | 'ac'
  | 'free_parking'
  | 'kitchen'
  | 'pet_friendly'
  | 'workspace'
  | 'beachfront'
  | 'fireplace'
  | 'washer'
  | 'ev_charger'
  | 'step_free';

export type PropertyStatus =
  | 'draft'
  | 'pending_review'
  | 'changes_requested'
  | 'approved'
  | 'published'
  | 'rejected'
  | 'suspended'
  | 'paused'
  | 'archived';

export type ReservationStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'confirmed'
  | 'completed'
  | 'cancelled';

export type UserRole = 'traveler' | 'host' | 'admin';

export interface Host {
  id: string;
  userId?: string;
  slug: string;
  name: string;
  city: string;
  country: string;
  joinedYear: number;
  responseRate: number;
  responseTimeHours: number;
  languages: string[];
  bio: string;
  avatarUrl: string;
  verifiedDemo: boolean;
  planId: 'free' | 'pro';
  status?: 'active' | 'suspended';
}

export interface SpecialOffer {
  discountPercent: number;
  label: string;
  validUntil: string;
}

export interface SeasonalRate {
  id: string;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  nightlyMinor: number;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  category: PropertyCategory;
  city: string;
  region: string;
  country: string;
  timezone: string;
  lat: number;
  lng: number;
  mapLocationKnown?: boolean;
  baseNightlyMinor: number; // integer minor units in currencyCode (USD cents by default)
  cleaningFeeMinor: number;
  currencyCode: CurrencyCode;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  maxGuests: number;
  minStayNights: number;
  rating: number;
  reviewCount: number;
  images: string[];
  photoPaths?: string[];
  description: string;
  highlights: string[];
  amenities: AmenityKey[];
  experienceTags: ExperienceTag[];
  instantBook: boolean;
  accessibilityFeatures: string[];
  houseRules: string[];
  cancellationPolicy: 'flexible' | 'moderate' | 'strict';
  wifiMbps?: number;
  workspaceDetails?: string;
  hostId: string;
  selected: boolean;
  specialOffer?: SpecialOffer;
  seasonalRates?: SeasonalRate[];
  status: PropertyStatus;
  rejectionReason?: string;
  moderationNote?: string;
  createdAt: string;
  isDemo: boolean;
}

export interface Review {
  id: string;
  propertyId: string;
  reservationId?: string;
  userId?: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  date: string;
  comment: string;
  reported?: boolean;
  reportReason?: string;
}

export interface Reservation {
  id: string;
  propertyId: string;
  propertySlug: string;
  propertyTitle: string;
  guestId?: string;
  guestName: string;
  guestEmail: string;
  hostId: string;
  checkIn: string; // YYYY-MM-DD in property local timezone
  checkOut: string; // YYYY-MM-DD
  adults: number;
  children: number;
  infants: number;
  nightlyRateMinor: number;
  nights: number;
  discountMinor: number;
  cleaningFeeMinor: number;
  taxesMinor: number;
  serviceFeeMinor: number;
  totalMinor: number;
  currencyCode: CurrencyCode;
  status: ReservationStatus;
  messageToHost?: string;
  createdAt: string;
  isDemoRequest: boolean;
}

export interface BlockedDate {
  id: string;
  propertyId: string;
  date: string; // YYYY-MM-DD
  reason: string;
}

export interface SavedSearch {
  id: string;
  label: string;
  queryString: string;
  destination?: string;
  category?: string;
  createdAt: string;
}

export interface Plan {
  id: 'free' | 'pro';
  name: string;
  monthlyPriceMinorUsd: number;
  annualPriceMinorUsd: number;
  maxProperties: number;
  commissionPercent: number;
  features: string[];
}

export interface CurrencyConfig {
  code: CurrencyCode;
  symbol: string;
  name: string;
  minorDigits: number;
  demoRateFromUsd: number; // reference display conversion rate, not live FX
  enabled?: boolean;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  roles?: UserRole[];
  hostId?: string;
  preferredLocale: Locale;
  preferredCurrency: CurrencyCode;
  phone?: string;
  bio?: string;
  avatarUrl?: string;
  status?: 'active' | 'suspended';
  createdAt?: string;
  passwordHash?: string;
  isDemoAccount: boolean;
}

export interface MessageThread {
  id: string;
  propertyId: string;
  propertyTitle: string;
  hostId: string;
  hostName: string;
  guestId?: string;
  guestEmail?: string;
  guestName: string;
  updatedAt: string;
  messages: {
    id: string;
    sender: 'guest' | 'host';
    senderName: string;
    text: string;
    sentAt: string;
  }[];
}

export interface NotificationItem {
  id: string;
  userId?: string;
  roleTarget: UserRole | 'all';
  hostId?: string;
  title: string;
  body: string;
  href: string;
  read: boolean;
  createdAt: string;
  type: 'reservation' | 'message' | 'listing' | 'review' | 'system';
}

export interface PlatformSettings {
  requireListingApproval: boolean;
  allowInstantBooking: boolean;
  maintenanceBanner: string;
  plans: Plan[];
  enabledCurrencies: CurrencyCode[];
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  action: string;
  targetType: 'property' | 'review' | 'reservation' | 'platform' | 'user' | 'host';
  targetId: string;
  targetLabel: string;
  details: string;
}
