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
    locale === 'fr' ? 'fr-FR' : locale === 'ar' ? 'ar-TN' : 'en-US';
  try {
    return new Intl.NumberFormat(intlLocale, {
      style: 'currency',
      currency: targetCurrency,
      minimumFractionDigits: Number.isInteger(major) ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${cfg.symbol}${major.toFixed(2)}`;
  }
}
