import type {
  AmenityKey,
  CurrencyCode,
  CurrencyConfig,
  ExperienceTag,
  Plan,
  PropertyCategory,
} from '@/data/types';

export const BRAND = {
  name: 'WonderHost',
  tagline: 'Wonderful stays. Everywhere.',
  supportEmail: 'hello@wonderhost.example',
  demoNotice: 'Sample catalog for preview. No real reservations or payments are processed.',
} as const;

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  USD: { code: 'USD', symbol: '$', name: 'US Dollar', minorDigits: 2, demoRateFromUsd: 1 },
  EUR: { code: 'EUR', symbol: '€', name: 'Euro', minorDigits: 2, demoRateFromUsd: 0.92 },
  GBP: { code: 'GBP', symbol: '£', name: 'British Pound', minorDigits: 2, demoRateFromUsd: 0.79 },
  AED: { code: 'AED', symbol: 'AED', name: 'UAE Dirham', minorDigits: 2, demoRateFromUsd: 3.67 },
  TND: { code: 'TND', symbol: 'DT', name: 'Tunisian Dinar', minorDigits: 2, demoRateFromUsd: 3.12 },
  CAD: { code: 'CAD', symbol: 'CA$', name: 'Canadian Dollar', minorDigits: 2, demoRateFromUsd: 1.38 },
  CHF: { code: 'CHF', symbol: 'CHF', name: 'Swiss Franc', minorDigits: 2, demoRateFromUsd: 0.88 },
  AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', minorDigits: 2, demoRateFromUsd: 1.53 },
};

export const CURRENCY_LIST: CurrencyConfig[] = Object.values(CURRENCIES);

export const DEMO_RATES_NOTE =
  'Reference exchange rates for display estimates only (not live market rates).';

export const SUBSCRIPTION_PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    monthlyPriceMinorUsd: 0,
    annualPriceMinorUsd: 0,
    maxProperties: 1,
    commissionPercent: 10,
    features: [
      '1 published property listing',
      'Direct reservation request inbox',
      'Availability calendar & manual date blocks',
      '10% provisional booking commission',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    monthlyPriceMinorUsd: 999,
    annualPriceMinorUsd: 9900,
    maxProperties: 5,
    commissionPercent: 5,
    features: [
      'Up to 5 published property listings',
      'Personal public host storefront page',
      'Reservation value, occupancy & ADR analytics',
      '5% provisional booking commission',
    ],
  },
];

export const PRICING_FEES = {
  estimatedTaxRate: 0.08,
  serviceFeeRate: 0.1,
  defaultCleaningFeeRatio: 0.35,
} as const;

export const PROPERTY_CATEGORIES: { id: PropertyCategory; labelKey: string }[] = [
  { id: 'villa', labelKey: 'cat_villa' },
  { id: 'apartment', labelKey: 'cat_apartment' },
  { id: 'chalet', labelKey: 'cat_chalet' },
  { id: 'guesthouse', labelKey: 'cat_guesthouse' },
  { id: 'boutique_hotel', labelKey: 'cat_boutique_hotel' },
  { id: 'cabin', labelKey: 'cat_cabin' },
  { id: 'beachfront', labelKey: 'cat_beachfront' },
  { id: 'unique_stay', labelKey: 'cat_unique_stay' },
];

export const EXPERIENCE_TAGS: { id: ExperienceTag; labelKey: string }[] = [
  { id: 'romantic', labelKey: 'exp_romantic' },
  { id: 'family', labelKey: 'exp_family' },
  { id: 'digital_detox', labelKey: 'exp_digital_detox' },
  { id: 'remote_work', labelKey: 'exp_remote_work' },
  { id: 'nature', labelKey: 'exp_nature' },
  { id: 'luxury', labelKey: 'exp_luxury' },
  { id: 'beach', labelKey: 'exp_beach' },
  { id: 'mountain', labelKey: 'exp_mountain' },
  { id: 'pet_friendly', labelKey: 'exp_pet_friendly' },
  { id: 'last_minute', labelKey: 'exp_last_minute' },
];

export const AMENITIES: { id: AmenityKey; labelKey: string }[] = [
  { id: 'wifi', labelKey: 'am_wifi' },
  { id: 'pool', labelKey: 'am_pool' },
  { id: 'ac', labelKey: 'am_ac' },
  { id: 'free_parking', labelKey: 'am_free_parking' },
  { id: 'kitchen', labelKey: 'am_kitchen' },
  { id: 'pet_friendly', labelKey: 'am_pet_friendly' },
  { id: 'workspace', labelKey: 'am_workspace' },
  { id: 'beachfront', labelKey: 'am_beachfront' },
  { id: 'fireplace', labelKey: 'am_fireplace' },
  { id: 'washer', labelKey: 'am_washer' },
  { id: 'ev_charger', labelKey: 'am_ev_charger' },
  { id: 'step_free', labelKey: 'am_step_free' },
];

export const POPULAR_DESTINATIONS = [
  { city: 'Ain Draham', region: 'Jendouba', country: 'Tunisia', image: '/images/stays/chalet.jpg' },
  { city: 'Bali', region: 'Indonesia', country: 'Indonesia', image: '/images/stays/beachfront.jpg' },
  { city: 'Marrakech', region: 'Marrakech-Safi', country: 'Morocco', image: '/images/stays/riad.jpg' },
  { city: 'Santorini', region: 'Cyclades', country: 'Greece', image: '/images/stays/hero-villa.jpg' },
  { city: 'Lisbon', region: 'Lisboa', country: 'Portugal', image: '/images/stays/apartment.jpg' },
  { city: 'Swiss Alps', region: 'Valais', country: 'Switzerland', image: '/images/stays/cabin.jpg' },
] as const;
