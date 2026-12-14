import type { CurrencyCode, Locale } from '@/data/types';

// Enable explicitly on a certified deployment. Never infer market from nationality.
export const TUNISIA_MARKET = process.env.NEXT_PUBLIC_MARKET === 'tn';
export const MARKET_LOCALE: Locale = TUNISIA_MARKET ? 'fr' : 'en';
export const MARKET_CURRENCY: CurrencyCode = TUNISIA_MARKET ? 'TND' : 'USD';
export const TUNISIA_DESTINATIONS = [
  'Tunis','La Marsa','Sidi Bou Said','Hammamet','Nabeul','Kelibia','Sousse','Monastir',
  'Mahdia','Djerba','Zarzis','Tabarka','Ain Draham','Bizerte','Tozeur',
] as const;
export function isTunisia(country:string) {
  return ['tunisia','tunisie','tn','تونس'].includes(country.normalize('NFC').trim().toLowerCase());
}
