'use client';

import { useCallback, useEffect } from 'react';
import type { CurrencyCode, Locale } from '@/data/types';
import { formatMoney } from '@/lib/currency';
import { translate, type Dictionary } from './dictionaries';

/** Presentation only; account persistence and authentication stay in the app provider. */
export function useLocalePresentation(locale: Locale, currency: CurrencyCode) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === 'ar' ? 'rtl' : 'ltr';
  }, [locale]);
  const t = useCallback((key: keyof Dictionary, vars?: Record<string, string | number>) => translate(locale, key, vars), [locale]);
  const formatPrice = useCallback((amountMinor: number, sourceCurrency: CurrencyCode = 'USD') => formatMoney(amountMinor, currency, locale, sourceCurrency), [currency, locale]);
  return { t, formatPrice };
}
