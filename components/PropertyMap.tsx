'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { Property } from '@/data/types';
import { useApp } from '@/i18n/context';
import { getEffectiveNightlyMinor } from '@/lib/pricing';

interface PropertyMapProps {
  properties: Property[];
  heightClass?: string;
}

export function PropertyMap({ properties, heightClass = 'h-[520px]' }: PropertyMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const { formatPrice } = useApp();

  useEffect(() => {
    if (!containerRef.current) return;

    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const first = properties[0];
    const center: [number, number] = first ? [first.lat, first.lng] : [36.7785, 8.6869];

    const map = L.map(containerRef.current, {
      center,
      zoom: properties.length === 1 ? 11 : 4,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    const bounds: [number, number][] = [];

    for (const p of properties) {
      bounds.push([p.lat, p.lng]);
      const priceStr = formatPrice(getEffectiveNightlyMinor(p), p.currencyCode);
      const icon = L.divIcon({
        className: 'wh-map-pin',
        html: `<div style="background:#172B4D;color:#FFFFFF;font-family:sans-serif;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;border:1px solid #FFFFFF;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.18);">${priceStr}</div>`,
        iconSize: [72, 28],
        iconAnchor: [36, 14],
      });

      const marker = L.marker([p.lat, p.lng], { icon }).addTo(map);
      marker.bindPopup(
        `<div style="font-family:sans-serif;min-width:170px;">
          <div style="font-weight:700;color:#172B4D;margin-bottom:2px;">${p.title}</div>
          <div style="font-size:12px;color:#667085;margin-bottom:6px;">${p.city}, ${p.country}</div>
          <a href="/stays/${p.slug}" style="font-size:12px;font-weight:600;color:#FF595E;text-decoration:underline;">View stay →</a>
        </div>`
      );
    }

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 12 });
    }

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [properties, formatPrice]);

  return (
    <div className="relative w-full rounded-2xl overflow-hidden border border-wh-border bg-wh-cream">
      <div ref={containerRef} className={`w-full ${heightClass}`} />
      <div className="px-3 py-1.5 bg-wh-white border-t border-wh-border text-[11px] text-wh-muted flex items-center justify-between">
        <span>Map powered by Leaflet &amp; OpenStreetMap contributors (approximate coordinates)</span>
        <span className="tabular-nums">{properties.length} stays</span>
      </div>
    </div>
  );
}
