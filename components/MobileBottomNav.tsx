'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Briefcase, Heart, Search, User } from 'lucide-react';
import { useApp } from '@/i18n/context';

export function MobileBottomNav() {
  const pathname = usePathname();
  const { t, user } = useApp();

  // Hide bottom bar on property detail where the sticky booking bar lives
  if (pathname?.startsWith('/stays/')) return null;

  const items = [
    { href: '/search', label: t('mobileExplore'), icon: Search, active: pathname === '/' || pathname === '/search' },
    { href: '/favorites', label: t('mobileFavorites'), icon: Heart, active: pathname === '/favorites' },
    { href: '/account/trips', label: t('mobileTrips'), icon: Briefcase, active: pathname?.startsWith('/account/trips') },
    {
      href: user ? '/account' : '/auth/signin',
      label: t('mobileProfile'),
      icon: User,
      active: pathname === '/account' || pathname === '/auth/signin',
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 bg-wh-white/95 backdrop-blur-md border-t border-wh-border grid grid-cols-4 items-center"
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center gap-0.5 h-full min-h-[44px] ${
              item.active ? 'text-wh-coral' : 'text-wh-muted'
            }`}
          >
            <Icon className="w-5 h-5" strokeWidth={item.active ? 2.2 : 1.75} />
            <span className="text-[11px] font-medium leading-none">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
