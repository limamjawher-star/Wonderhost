'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bell,
  ChevronDown,
  Globe,
  Heart,
  Menu,
  Search,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { CURRENCY_LIST } from '@/config/platform';
import type { CurrencyCode, Locale } from '@/data/types';
import { useApp } from '@/i18n/context';
import { WonderHostLogo } from './Logo';

const LOCALES: { code: Locale; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'fr', label: 'FR' },
  { code: 'ar', label: 'AR' },
];

export function Header() {
  const pathname = usePathname();
  const {
    locale,
    setLocale,
    currency,
    setCurrency,
    t,
    user,
    signOutDemo,
    favorites,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    platformSettings,
    compactHeaderSearchActive,
    headerSearchValue,
    requestExpandSearch,
  } = useApp();

  const canAccessAdminMenu =
    Boolean(user && user.status !== 'suspended' && (user.roles?.includes('admin') || user.role === 'admin'));

  const availableCurrencies = useMemo(() => {
    const enabled = new Set(platformSettings.enabledCurrencies);
    const list = CURRENCY_LIST.filter((c) => enabled.has(c.code));
    return list.length > 0 ? list : CURRENCY_LIST;
  }, [platformSettings.enabledCurrencies]);

  const userNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (n.roleTarget === 'all') return true;
      if (!user) return false;
      if (user.role === 'admin' || user.roles?.includes('admin')) {
        if (n.roleTarget === 'admin') return true;
      }
      if (user.hostId && n.roleTarget === 'host' && (!n.hostId || n.hostId === user.hostId)) {
        return true;
      }
      if (n.roleTarget === 'traveler' && (!n.userId || n.userId === user.id)) {
        return true;
      }
      return false;
    });
  }, [notifications, user]);

  const unreadCount = useMemo(
    () => userNotifications.filter((n) => !n.read).length,
    [userNotifications]
  );

  const [scrolled, setScrolled] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [currOpen, setCurrOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const langRef = useRef<HTMLDivElement>(null);
  const currRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const accRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) setLangOpen(false);
      if (currRef.current && !currRef.current.contains(e.target as Node)) setCurrOpen(false);
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (accRef.current && !accRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const showCompactSearch = pathname === '/search' && compactHeaderSearchActive;

  return (
    <header
      className={`sticky top-0 z-40 w-full bg-wh-white transition-shadow duration-200 border-b border-wh-border/70 ${
        scrolled ? 'shadow-sm' : ''
      }`}
    >
      {platformSettings.maintenanceBanner.trim() && (
        <div className="bg-wh-navy text-wh-white text-xs text-center py-1.5 px-4">
          {platformSettings.maintenanceBanner}
        </div>
      )}

      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 h-16 md:h-[72px] flex items-center justify-between gap-4">
        {/* Zone 1: Brand + subtle primary nav */}
        <div className="flex items-center gap-6 lg:gap-8 shrink-0">
          <Link
            href="/"
            aria-label="WonderHost home"
            className="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-wh-navy rounded-md"
          >
            <WonderHostLogo />
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-5 text-sm font-medium text-wh-navy"
          >
            <Link
              href="/search"
              className={`whitespace-nowrap shrink-0 hover:text-wh-coral transition-colors ${
                pathname === '/search' ? 'text-wh-coral' : ''
              }`}
            >
              {t('navExplore')}
            </Link>
            <Link
              href="/select"
              className={`whitespace-nowrap shrink-0 hover:text-wh-coral transition-colors ${
                pathname === '/select' ? 'text-wh-coral' : ''
              }`}
            >
              {t('navSelect')}
            </Link>
          </nav>
        </div>

        {/* Zone 2 (contextual): Compact search pill when /search is scrolled */}
        {showCompactSearch && (
          <button
            type="button"
            onClick={() => {
              requestExpandSearch();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            aria-label={t('searchButton')}
            className="hidden md:flex items-center justify-between gap-3 max-w-md w-full bg-wh-white border border-wh-border rounded-full ps-4 pe-1.5 py-1.5 shadow-sm hover:border-wh-navy/40 transition-colors cursor-pointer"
          >
            <span className="text-sm font-medium text-wh-navy truncate">
              {headerSearchValue || t('searchAnywhere')}
            </span>
            <span className="h-4 w-px bg-wh-border shrink-0" aria-hidden="true" />
            <span className="text-sm text-wh-muted whitespace-nowrap">
              {t('searchCompactDates')}
            </span>
            <span className="h-4 w-px bg-wh-border shrink-0" aria-hidden="true" />
            <span className="text-sm text-wh-muted whitespace-nowrap">
              {t('searchCompactGuests')}
            </span>
            <span className="w-8 h-8 rounded-full bg-wh-coral text-wh-white flex items-center justify-center shrink-0">
              <Search className="w-4 h-4" />
            </span>
          </button>
        )}

        {/* Zone 3: Language, Currency, Favorites, Notifications, Sign in / Account, Become a host */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          {/* Language dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => {
                setLangOpen((v) => !v);
                setCurrOpen(false);
                setNotifOpen(false);
                setAccountOpen(false);
              }}
              aria-expanded={langOpen}
              aria-label="Language selector"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-wh-coral/60 text-xs font-semibold text-wh-navy hover:border-wh-coral transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-wh-navy" />
              <span>{locale.toUpperCase()}</span>
              <ChevronDown className="w-3.5 h-3.5 text-wh-muted" />
            </button>
            {langOpen && (
              <div
                role="menu"
                className="absolute end-0 mt-2 w-36 bg-wh-white border border-wh-border rounded-xl shadow-lg py-1 z-50"
              >
                {LOCALES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setLocale(item.code);
                      setLangOpen(false);
                    }}
                    className={`w-full text-start px-3.5 py-2 text-sm hover:bg-wh-cream transition-colors flex items-center justify-between ${
                      locale === item.code ? 'font-semibold text-wh-coral' : 'text-wh-navy'
                    }`}
                  >
                    <span>
                      {item.code === 'en' ? 'English' : item.code === 'fr' ? 'Français' : 'العربية'}
                    </span>
                    <span className="text-xs text-wh-muted">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Currency dropdown */}
          <div className="relative" ref={currRef}>
            <button
              type="button"
              onClick={() => {
                setCurrOpen((v) => !v);
                setLangOpen(false);
                setNotifOpen(false);
                setAccountOpen(false);
              }}
              aria-expanded={currOpen}
              aria-label="Currency selector"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-wh-border text-xs font-semibold text-wh-navy hover:border-wh-navy/40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="tabular-nums">{currency}</span>
              <ChevronDown className="w-3.5 h-3.5 text-wh-muted" />
            </button>
            {currOpen && (
              <div
                role="menu"
                className="absolute end-0 mt-2 w-52 bg-wh-white border border-wh-border rounded-xl shadow-lg py-1.5 z-50"
              >
                {availableCurrencies.map((cur) => (
                  <button
                    key={cur.code}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setCurrency(cur.code as CurrencyCode);
                      setCurrOpen(false);
                    }}
                    className={`w-full text-start px-3.5 py-2 text-sm hover:bg-wh-cream transition-colors flex items-center justify-between ${
                      currency === cur.code ? 'font-semibold text-wh-coral' : 'text-wh-navy'
                    }`}
                  >
                    <span>{cur.code}</span>
                    <span className="text-xs text-wh-muted">{cur.symbol} · {cur.name}</span>
                  </button>
                ))}
                <div className="px-3.5 pt-1.5 pb-1 border-t border-wh-border text-[11px] text-wh-muted">
                  {t('demoRatesNote')}
                </div>
              </div>
            )}
          </div>

          {/* Favorites icon link */}
          <Link
            href="/favorites"
            aria-label={t('navFavorites')}
            className="relative inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-wh-cream text-wh-navy transition-colors shrink-0"
          >
            <Heart className="w-4 h-4" />
            {favorites.length > 0 && (
              <span className="absolute top-1 end-1 w-2 h-2 rounded-full bg-wh-coral" />
            )}
          </Link>

          {/* Notifications bell */}
          {user && (
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setLangOpen(false);
                  setCurrOpen(false);
                  setAccountOpen(false);
                }}
                aria-expanded={notifOpen}
                aria-label={t('navNotifications')}
                className="relative inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-wh-cream text-wh-navy transition-colors shrink-0 cursor-pointer"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-4 h-4 px-1 rounded-full bg-wh-coral text-wh-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute end-0 mt-2 w-80 bg-wh-white border border-wh-border rounded-2xl shadow-lg py-2 z-50">
                  <div className="px-4 py-2 border-b border-wh-border flex items-center justify-between">
                    <span className="text-xs font-semibold text-wh-navy">
                      {t('navNotifications')}
                    </span>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-[11px] font-semibold text-wh-coral hover:underline cursor-pointer"
                      >
                        {t('markAllRead')}
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-wh-border">
                    {userNotifications.length === 0 ? (
                      <div className="px-4 py-6 text-xs text-wh-muted text-center">
                        {t('notificationsEmpty')}
                      </div>
                    ) : (
                      userNotifications.slice(0, 8).map((n) => (
                        <Link
                          key={n.id}
                          href={n.href}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setNotifOpen(false);
                          }}
                          className={`block px-4 py-3 hover:bg-wh-cream transition-colors ${
                            n.read ? 'opacity-75' : 'bg-wh-cream/40'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-wh-navy truncate">
                              {n.title}
                            </span>
                            {!n.read && (
                              <span className="w-2 h-2 rounded-full bg-wh-coral shrink-0" />
                            )}
                          </div>
                          <p className="text-[11px] text-wh-muted line-clamp-2 mt-0.5">{n.body}</p>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Sign in / Account menu */}
          {user ? (
            <div className="relative" ref={accRef}>
              <button
                type="button"
                onClick={() => {
                  setAccountOpen((v) => !v);
                  setLangOpen(false);
                  setCurrOpen(false);
                  setNotifOpen(false);
                }}
                aria-expanded={accountOpen}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-wh-border text-sm font-medium text-wh-navy hover:bg-wh-cream transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-4 h-4 text-wh-navy" />
                <span className="max-w-[110px] truncate">{user.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-wh-muted" />
              </button>
              {accountOpen && (
                <div
                  role="menu"
                  className="absolute end-0 mt-2 w-56 bg-wh-white border border-wh-border rounded-xl shadow-lg py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-wh-border text-xs text-wh-muted capitalize">
                    {user.role} · {t('localProfileLabel')}
                  </div>
                  <Link
                    href="/account"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3.5 py-2 text-sm text-wh-navy hover:bg-wh-cream"
                  >
                    {t('navAccount')}
                  </Link>
                  <Link
                    href="/account/trips"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3.5 py-2 text-sm text-wh-navy hover:bg-wh-cream"
                  >
                    {t('navTrips')}
                  </Link>
                  <Link
                    href="/host/dashboard"
                    onClick={() => setAccountOpen(false)}
                    className="block px-3.5 py-2 text-sm text-wh-navy hover:bg-wh-cream"
                  >
                    {t('navHostDashboard')}
                  </Link>
                  {canAccessAdminMenu && (
                    <Link
                      href="/admin"
                      onClick={() => setAccountOpen(false)}
                      className="flex items-center gap-2 px-3.5 py-2 text-sm text-wh-navy hover:bg-wh-cream"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-wh-muted" />
                      <span>{t('navAdmin')}</span>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      signOutDemo();
                      setAccountOpen(false);
                    }}
                    className="w-full text-start px-3.5 py-2 text-sm text-wh-error hover:bg-wh-cream border-t border-wh-border mt-1 cursor-pointer"
                  >
                    {t('navSignOut')}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/auth/signin"
              className="px-3 py-1.5 text-sm font-medium text-wh-navy hover:text-wh-coral transition-colors whitespace-nowrap shrink-0"
            >
              {t('navSignIn')}
            </Link>
          )}

          {/* Become a host outlined pill */}
          <Link
            href="/host"
            className="px-4 py-2 rounded-full border border-wh-border text-sm font-medium text-wh-navy hover:border-wh-navy transition-colors whitespace-nowrap shrink-0"
          >
            {t('navHostCta')}
          </Link>
        </div>

        {/* Mobile right quick actions */}
        <div className="flex md:hidden items-center gap-2 shrink-0">
          <Link
            href="/search"
            aria-label={t('searchButton')}
            className="w-10 h-10 rounded-full border border-wh-border flex items-center justify-center text-wh-navy"
          >
            <Search className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
            className="w-10 h-10 rounded-full border border-wh-border flex items-center justify-center text-wh-navy"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile slide-down menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-wh-border bg-wh-white px-4 py-4 space-y-4">
          <nav className="flex flex-col gap-2 text-sm font-medium">
            <Link
              href="/search"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-wh-navy"
            >
              {t('navExplore')}
            </Link>
            <Link
              href="/select"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-wh-navy"
            >
              {t('navSelect')}
            </Link>
            <Link
              href="/favorites"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-wh-navy"
            >
              {t('navFavorites')} ({favorites.length})
            </Link>
            <Link
              href="/host"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-wh-navy"
            >
              {t('navHostCta')}
            </Link>
            <Link
              href="/host/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-wh-navy"
            >
              {t('navHostDashboard')}
            </Link>
            {canAccessAdminMenu && (
              <Link
                href="/admin"
                onClick={() => setMobileMenuOpen(false)}
                className="py-2 text-wh-navy"
              >
                {t('navAdmin')}
              </Link>
            )}
            <Link
              href={user ? '/account' : '/auth/signin'}
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-wh-coral font-semibold"
            >
              {user ? `${t('navAccount')} (${user.name})` : t('navSignIn')}
            </Link>
          </nav>

          <div className="pt-3 border-t border-wh-border flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1">
              {LOCALES.map((loc) => (
                <button
                  key={loc.code}
                  type="button"
                  onClick={() => setLocale(loc.code)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border ${
                    locale === loc.code
                      ? 'bg-wh-navy text-wh-white border-wh-navy'
                      : 'border-wh-border text-wh-navy'
                  }`}
                >
                  {loc.label}
                </button>
              ))}
            </div>
            <select
              aria-label="Select currency"
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="px-3 py-1.5 rounded-full border border-wh-border text-xs font-semibold text-wh-navy bg-wh-white"
            >
              {availableCurrencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code} ({c.symbol})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </header>
  );
}
