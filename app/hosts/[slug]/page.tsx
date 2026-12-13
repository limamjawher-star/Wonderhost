'use client';

import React, { useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { MapPin, MessageSquare, ShieldCheck, X } from 'lucide-react';
import { PropertyCard } from '@/components/PropertyCard';
import { useApp } from '@/i18n/context';

export default function HostStorefrontPage() {
  const params = useParams<{ slug: string }>();
  const { hosts, publishedProperties, sendMessage } = useApp();
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgText, setMsgText] = useState('');

  const host = useMemo(
    () => hosts.find((h) => h.slug === params?.slug) ?? hosts[0],
    [hosts, params?.slug]
  );

  const hostListings = useMemo(
    () => publishedProperties.filter((p) => p.hostId === host.id),
    [publishedProperties, host.id]
  );

  return (
    <div className="bg-wh-white min-h-[70vh]">
      <section className="bg-wh-cream border-b border-wh-border py-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-wh-coral">
              <ShieldCheck className="w-4 h-4" />
              <span>Independent Host Storefront (Demo)</span>
            </div>
            <h1 className="font-serif-display text-4xl sm:text-5xl font-bold text-wh-navy">
              {host.name}
            </h1>
            <p className="text-xs text-wh-muted flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                {host.city}, {host.country}
              </span>
              <span>·</span>
              <span>Joined {host.joinedYear}</span>
              <span>·</span>
              <span>Response rate {host.responseRate}%</span>
              <span>·</span>
              <span>Languages: {host.languages.join(', ')}</span>
            </p>
            <p className="text-sm text-wh-navy leading-relaxed pt-2">{host.bio}</p>
          </div>

          <button
            type="button"
            onClick={() => setMsgOpen(true)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-wh-navy text-wh-white text-sm font-semibold self-start cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Contact {host.name}</span>
          </button>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 py-10">
        <h2 className="font-serif-display text-3xl font-semibold text-wh-navy mb-6">
          Published stays ({hostListings.length})
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
          {hostListings.map((prop) => (
            <PropertyCard key={prop.id} property={prop} />
          ))}
        </div>
      </section>

      {msgOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-wh-navy/50 flex items-center justify-center p-4"
          onClick={() => setMsgOpen(false)}
        >
          <div
            className="bg-wh-white rounded-2xl border border-wh-border max-w-md w-full p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif-display text-2xl font-bold text-wh-navy">
                Message {host.name}
              </h3>
              <button type="button" onClick={() => setMsgOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={4}
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Ask about availability, group stays, or custom check-in..."
              className="w-full p-3 rounded-xl border border-wh-border text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgOpen(false)}
                className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!msgText.trim() || !hostListings[0]) return;
                  sendMessage({
                    propertyId: hostListings[0].id,
                    propertyTitle: hostListings[0].title,
                    hostId: host.id,
                    hostName: host.name,
                    text: msgText.trim(),
                    sender: 'guest',
                  });
                  setMsgText('');
                  setMsgOpen(false);
                }}
                className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold"
              >
                Send demo inquiry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
