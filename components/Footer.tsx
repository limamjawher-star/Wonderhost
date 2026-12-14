'use client';

import React from 'react';
import Link from 'next/link';
import { CURRENCY_LIST } from '@/config/platform';
import type { CurrencyCode, Locale } from '@/data/types';
import { useApp } from '@/i18n/context';
import { WonderHostLogo } from './Logo';

export function Footer() {
  const { locale, setLocale, currency, setCurrency, t, platformSettings, appMode } = useApp();
  const enabledCurrencies = CURRENCY_LIST.filter((c) =>
    platformSettings.enabledCurrencies.includes(c.code)
  );
  const currencyOptions = enabledCurrencies.length > 0 ? enabledCurrencies : CURRENCY_LIST;

  return (
    <footer className="bg-wh-cream border-t border-wh-border mt-16 pb-20 md:pb-8">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand summary */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <WonderHostLogo />
            </Link>
            <p className="text-sm text-wh-muted max-w-sm leading-relaxed">
              {t('brandTagline')} {t('heroSubtitle')}
            </p>
            <p className="text-xs text-wh-muted border-t border-wh-border pt-3 max-w-sm">
              {t(appMode==='connected'?'connectedPilotFooter':'demoBannerFooter')}
            </p>
          </div>

          {/* Company */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-wh-navy">{t('footerCompany')}</h3>
            <ul className="space-y-2.5 text-sm text-wh-muted">
              <li>
                <Link href="/about" className="hover:text-wh-navy transition-colors">
                  {t('footerAbout')}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-wh-navy transition-colors">
                  {t('footerContact')}
                </Link>
              </li>
              <li>
                <Link href="/journal" className="hover:text-wh-navy transition-colors">
                  {t('footerJournal')}
                </Link>
              </li>
              <li>
                <Link href="/status" className="hover:text-wh-navy transition-colors">
                  {t('footerStatus')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Support */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-wh-navy">{t('footerSupport')}</h3>
            <ul className="space-y-2.5 text-sm text-wh-muted">
              <li>
                <Link href="/help" className="hover:text-wh-navy transition-colors">
                  {t('footerHelp')}
                </Link>
              </li>
              <li>
                <Link href="/help#cancellation" className="hover:text-wh-navy transition-colors">
                  {t('footerCancellation')}
                </Link>
              </li>
              <li>
                <Link href="/safety" className="hover:text-wh-navy transition-colors">
                  {t('footerSafety')}
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-wh-navy transition-colors">
                  {t('navAdmin')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Hosting & Legal */}
          <div className="space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-wh-navy">{t('footerHosting')}</h3>
              <ul className="space-y-2.5 text-sm text-wh-muted">
                <li>
                  <Link href="/host" className="hover:text-wh-navy transition-colors">
                    {t('footerBecomeHost')}
                  </Link>
                </li>
                <li>
                  <Link href="/host/onboarding" className="hover:text-wh-navy transition-colors">
                    {t('footerHostResources')}
                  </Link>
                </li>
                <li>
                  <Link href="/host/dashboard" className="hover:text-wh-navy transition-colors">
                    {t('footerHostDashboard')}
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-wh-navy">
                {t('footerLegal')}{' '}
                <span className="text-xs font-normal text-wh-muted">
                  ({t('draftTemplateNote')})
                </span>
              </h3>
              <ul className="space-y-2 text-sm text-wh-muted">
                <li>
                  <Link href="/legal/privacy" className="hover:text-wh-navy transition-colors">
                    {t('footerPrivacy')}
                  </Link>
                </li>
                <li>
                  <Link href="/legal/terms" className="hover:text-wh-navy transition-colors">
                    {t('footerTerms')}
                  </Link>
                </li>
                <li>
                  <Link href="/legal/cookies" className="hover:text-wh-navy transition-colors">
                    {t('footerCookies')}
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-wh-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-wh-muted">
          <div>
            © {new Date().getFullYear()} WonderHost. {t(appMode==='connected'?'connectedPilotFooter':'demoBannerFooter')}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex items-center gap-1.5">
              <span className="sr-only">Language</span>
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as Locale)}
                className="bg-wh-white border border-wh-border rounded-full px-3 py-1.5 text-xs font-medium text-wh-navy"
              >
                <option value="en">English (EN)</option>
                <option value="fr">Français (FR)</option>
                <option value="ar">العربية (AR)</option>
              </select>
            </label>

            <label className="inline-flex items-center gap-1.5">
              <span className="sr-only">Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="bg-wh-white border border-wh-border rounded-full px-3 py-1.5 text-xs font-medium text-wh-navy"
              >
                {currencyOptions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} ({c.symbol})
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </div>
    </footer>
  );
}
