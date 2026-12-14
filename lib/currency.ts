import { CURRENCIES } from '@/config/platform';
import type { CurrencyCode, Locale } from '@/data/types';

export function convertMinorUnits(
  amountMinor: number,
  from: CurrencyCode,
  to: CurrencyCode
): number {
  if (from === to) return Math.round(amountMinor);
  const fromCfg = CURRENCIES[from] ?? CURRENCIES.USD;
  const toCfg = CURRENCIES[to] ?? CURRENCIES.USD;
  const usdMajor = amountMinor / 10 ** fromCfg.minorDigits / fromCfg.demoRateFromUsd;
  const targetMajor = usdMajor * toCfg.demoRateFromUsd;
  return Math.round(targetMajor * 10 ** toCfg.minorDigits);
}

export function formatMoney(
  amountMinor: number,
  targetCurrency: CurrencyCode,
  locale: Locale = 'en',
  sourceCurrency: CurrencyCode = 'USD'
): string {
  const converted = convertMinorUnits(amountMinor, sourceCurrency, targetCurrency);
  const cfg = CURRENCIES[targetCurrency] ?? CURRENCIES.USD;
  const major = converted / 10 ** cfg.minorDigits;
  const intlLocale =
    locale === 'fr' ? 'fr-TN' : locale === 'ar' ? 'ar-TN' : 'en-US';
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: targetCurrency,
      minimumFractionDigits: Number.isInteger(major) ? 0 : cfg.minorDigits,
      maximumFractionDigits: cfg.minorDigits,
    }).format(major);
  } catch {
    return `${cfg.symbol}${major.toFixed(cfg.minorDigits)}`;
  }
}

/** Native amounts are never rounded through an indicative FX quote. */
export function majorToMinor(amount:number,currency:CurrencyCode):number {
  const scaled=Math.round(amount*10**CURRENCIES[currency].minorDigits);
  if(!Number.isFinite(amount)||amount<0||!Number.isSafeInteger(scaled))throw new RangeError('Invalid amount');
  return scaled;
}
export function minorToMajor(amount:number,currency:CurrencyCode):number {
  if(!Number.isSafeInteger(amount))throw new RangeError('Invalid minor amount');
  return amount/10**CURRENCIES[currency].minorDigits;
}
