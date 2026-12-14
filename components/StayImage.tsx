'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import {
  Building2,
  Compass,
  Home,
  Hotel,
  Mountain,
  Tent,
  Trees,
  Waves,
} from 'lucide-react';
import type { PropertyCategory } from '@/data/types';
import { TUNISIA_EDITORIAL_PATHS } from '@/config/tunisia-editorial';

export function canUseNextImage(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('/api/media/property?')) return false; // Never cache private media in the image optimizer.
  if (src.startsWith('/')) return true;
  try {
    const parsed = new URL(src);
    if (parsed.protocol !== 'https:') return false;
    return (
      parsed.hostname === 'images.unsplash.com' ||
      parsed.hostname === 'picsum.photos' ||
      (parsed.hostname==='upload.wikimedia.org'&&TUNISIA_EDITORIAL_PATHS.includes(parsed.pathname)&&!parsed.search) ||
      (parsed.hostname.endsWith('.supabase.co') && parsed.pathname.startsWith('/storage/v1/object/public/'))
    );
  } catch {
    return false;
  }
}

function CategoryFallbackIcon({ category }: { category: PropertyCategory }) {
  const cls = 'w-8 h-8 text-wh-muted';
  switch (category) {
    case 'villa':
      return <Home className={cls} strokeWidth={1.5} />;
    case 'apartment':
      return <Building2 className={cls} strokeWidth={1.5} />;
    case 'chalet':
      return <Mountain className={cls} strokeWidth={1.5} />;
    case 'boutique_hotel':
      return <Hotel className={cls} strokeWidth={1.5} />;
    case 'cabin':
      return <Trees className={cls} strokeWidth={1.5} />;
    case 'beachfront':
      return <Waves className={cls} strokeWidth={1.5} />;
    case 'unique_stay':
      return <Tent className={cls} strokeWidth={1.5} />;
    case 'guesthouse':
    default:
      return <Compass className={cls} strokeWidth={1.5} />;
  }
}

interface StayImageProps {
  src: string;
  alt: string;
  category: PropertyCategory;
  priority?: boolean;
  aspectClass?: string;
  className?: string;
  sizes?: string;
}

export function StayImage({
  src,
  alt,
  category,
  priority = false,
  aspectClass = 'aspect-[4/3]',
  className = '',
  sizes = '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, 25vw',
}: StayImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc === src;

  return (
    <div
      className={`relative w-full overflow-hidden bg-wh-cream ${aspectClass} ${className}`}
    >
      {failed || !src ? (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-wh-cream text-wh-muted px-4 text-center">
          <CategoryFallbackIcon category={category} />
          <span className="text-xs font-medium text-wh-muted line-clamp-1">{alt}</span>
        </div>
      ) : canUseNextImage(src) ? (
        <Image
          src={src}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="object-cover object-center transition-transform duration-300"
        />
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          loading={priority ? 'eager' : 'lazy'}
          sizes={sizes}
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(src)}
          className="object-cover object-center transition-transform duration-300"
        />
      )}
    </div>
  );
}
