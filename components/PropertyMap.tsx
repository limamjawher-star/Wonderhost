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

    const first = properties.find(p => p.mapLocationKnown !== false && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 90 && Math.abs(p.lng) <= 180);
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
      if (p.mapLocationKnown === false || !Number.isFinite(p.lat) || !Number.isFinite(p.lng) || Math.abs(p.lat) > 90 || Math.abs(p.lng) > 180) continue;
      bounds.push([p.lat, p.lng]);
      const priceStr = formatPrice(getEffectiveNightlyMinor(p), p.currencyCode);
      const icon = L.divIcon({
        className: 'wh-map-pin',
        html: `<div style="background:#172B4D;color:#FFFFFF;font-family:sans-serif;font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;border:1px solid #FFFFFF;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.18);">${priceStr}</div>`,
        iconSize: [72, 28],
        iconAnchor: [36, 14],
      });

      const marker = L.marker([p.lat, p.lng], { icon }).addTo(map);
      // Use DOM text nodes, never interpolate host-supplied content into HTML.
      const popup = document.createElement('div');
      popup.style.cssText = 'font-family:sans-serif;min-width:170px;';
      const title = document.createElement('div');
      title.style.cssText = 'font-weight:700;color:#172B4D;margin-bottom:2px;';
      title.textContent = p.title;
      const location = document.createElement('div');
      location.style.cssText = 'font-size:12px;color:#667085;margin-bottom:6px;';
      location.textContent = p.city + ', ' + p.country;
      const link = document.createElement('a');
      link.href = '/stays/' + encodeURIComponent(p.slug);
      link.style.cssText = 'font-size:12px;font-weight:600;color:#FF595E;text-decoration:underline;';
      link.textContent = 'View stay →';
      popup.append(title, location, link);
      marker.bindPopup(popup);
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
