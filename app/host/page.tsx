'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  CalendarCheck,
  Check,
  Globe2,
  LayoutDashboard,
  Sparkles,
  Store,
  Wallet,
} from 'lucide-react';
import { StayImage } from '@/components/StayImage';
import { useApp } from '@/i18n/context';

const BENEFITS = [
  {
    icon: Globe2,
    title: 'International visibility',
    body: 'Reach global travelers searching across destinations, categories, and multi-currency previews.',
  },
  {
    icon: Sparkles,
    title: 'Editorial listings',
    body: 'Present your architecture and interiors with generous 4:3 photography and clean typography.',
  },
  {
    icon: Store,
    title: 'Personal storefront',
    body: 'Share a dedicated public host page showcasing all your published homes in one place.',
  },
  {
    icon: CalendarCheck,
    title: 'Reservation management',
    body: 'Review requests, accept or decline dates, and track clear reservation lifecycle statuses.',
  },
  {
    icon: LayoutDashboard,
    title: 'Availability calendar',
    body: 'Block personal stays or maintenance days effortlessly while keeping booked dates protected.',
  },
  {
    icon: Wallet,
    title: 'Transparent pricing',
    body: 'Configure nightly rates, cleaning fees, and special last-minute offers with clear breakdowns.',
  },
  {
    icon: BarChart3,
    title: 'Calculated insights',
    body: 'Monitor occupancy, average nightly rate, and estimated revenue computed from real records.',
  },
];

export default function HostLandingPage() {
  const { t, formatPrice, platformSettings } = useApp();
  const [annual, setAnnual] = useState(false);
  const plans = platformSettings.plans;

  return (
    <div className="bg-wh-white">
      {/* Hero */}
      <section className="border-b border-wh-border bg-wh-cream">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
              {t('becomeHostEyebrow')}
            </div>
            <h1 className="font-serif-display text-4xl sm:text-5xl lg:text-6xl font-bold text-wh-navy leading-[1.08] [text-wrap:balance]">
              {t('hostLandingHeadline')}
            </h1>
            <p className="text-base text-wh-muted max-w-xl leading-relaxed">
              {t('hostLandingSub')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/host/onboarding"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-wh-coral hover:bg-wh-coral-hover text-wh-white text-sm font-semibold transition-colors"
              >
                <span>{t('hostStartOnboarding')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/host/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-wh-navy text-wh-navy hover:bg-wh-white text-sm font-semibold transition-colors"
              >
                <span>{t('hostGoDashboard')}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl overflow-hidden border border-wh-border">
            <StayImage
              src="/images/stays/chalet.jpg"
              alt="Architectural timber chalet hosted on WonderHost"
              category="chalet"
              priority
              aspectClass="aspect-[4/3]"
            />
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16">
        <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-wh-navy mb-8">
          Built for thoughtful independent hosts
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-wh-border bg-wh-white p-6 space-y-3"
              >
                <Icon className="w-5 h-5 text-wh-coral" strokeWidth={1.8} />
                <h3 className="font-serif-display text-2xl font-semibold text-wh-navy">
                  {b.title}
                </h3>
                <p className="text-sm text-wh-muted leading-relaxed">{b.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Plans from central config / admin settings */}
      <section className="bg-wh-cream border-t border-wh-border py-16">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-10 space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-2">
              <h2 className="font-serif-display text-3xl sm:text-4xl font-semibold text-wh-navy">
                Simple, transparent host plans
              </h2>
              <p className="text-sm text-wh-muted">{t('pricingProvisionalNote')}</p>
            </div>

            <div className="inline-flex items-center p-1 rounded-full bg-wh-white border border-wh-border self-start">
              <button
                type="button"
                onClick={() => setAnnual(false)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  !annual ? 'bg-wh-navy text-wh-white' : 'text-wh-navy'
                }`}
              >
                Monthly
              </button>
              <button
                type="button"
                onClick={() => setAnnual(true)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                  annual ? 'bg-wh-navy text-wh-white' : 'text-wh-navy'
                }`}
              >
                Annual
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {plans.map((plan) => {
              const priceMinor = annual ? plan.annualPriceMinorUsd : plan.monthlyPriceMinorUsd;
              return (
                <div
                  key={plan.id}
                  className="rounded-2xl border border-wh-border bg-wh-white p-8 flex flex-col justify-between space-y-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-serif-display text-3xl font-bold text-wh-navy">
                        {plan.name}
                      </h3>
                      <span className="text-xs font-semibold text-wh-coral">
                        {plan.commissionPercent}% commission
                      </span>
                    </div>
                    <div className="tabular-nums">
                      <span className="text-3xl font-bold text-wh-navy">
                        {formatPrice(priceMinor, 'USD')}
                      </span>
                      <span className="text-sm text-wh-muted">
                        {' '}
                        {annual ? t('perYear') : t('perMonth')}
                      </span>
                    </div>
                    <p className="text-xs text-wh-muted">
                      Up to {plan.maxProperties} {plan.maxProperties === 1 ? 'property' : 'properties'} ·{' '}
                      {t('pricingProvisionalNote')}
                    </p>
                    <ul className="space-y-2.5 pt-2 border-t border-wh-border">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-2 text-sm text-wh-navy">
                          <Check className="w-4 h-4 text-wh-success mt-0.5 shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    href="/host/onboarding"
                    className={`w-full py-3 rounded-full text-center text-sm font-semibold transition-colors ${
                      plan.id === 'pro'
                        ? 'bg-wh-coral hover:bg-wh-coral-hover text-wh-white'
                        : 'bg-wh-navy hover:bg-wh-navy/90 text-wh-white'
                    }`}
                  >
                    {t('hostStartOnboarding')}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
