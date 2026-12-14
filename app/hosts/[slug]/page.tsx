'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { MapPin, MessageSquare, ShieldCheck, X } from 'lucide-react';
import { PropertyCard } from '@/components/PropertyCard';
import { StayImage } from '@/components/StayImage';
import { useApp } from '@/i18n/context';

export default function HostStorefrontPage() {
  const params = useParams<{ slug: string }>();
  const { hosts, publishedProperties, sendMessage, user } = useApp();
  const [msgOpen, setMsgOpen] = useState(false);
  const [msgText, setMsgText] = useState('');

  const host = useMemo(
    () => hosts.find((h) => h.slug === params?.slug && h.status !== 'suspended' && publishedProperties.some(p=>p.hostId===h.id)) ?? null,
    [hosts, params?.slug, publishedProperties]
  );

  const hostListings = useMemo(
    () => (host ? publishedProperties.filter((p) => p.hostId === host.id) : []),
    [publishedProperties, host]
  );

  if (!host) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 min-h-[65vh] text-center space-y-4">
        <h1 className="font-serif-display text-4xl font-bold text-wh-navy">
          Host profile not found
        </h1>
        <p className="text-sm text-wh-muted">
          The requested host storefront could not be found in this workspace.
        </p>
        <Link
          href="/search"
          className="inline-flex px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold"
        >
          Explore stays
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-wh-white min-h-[70vh]">
      <section className="bg-wh-cream border-b border-wh-border py-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 max-w-2xl">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-wh-border bg-wh-white shrink-0">
              {host.avatarUrl ? (
                <StayImage
                  src={host.avatarUrl}
                  alt={host.name}
                  category="villa"
                  aspectClass="aspect-square"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center font-serif-display text-3xl font-bold text-wh-navy">
                  {host.name.slice(0, 1).toUpperCase()}
                </div>
              )}
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-wh-coral">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  Independent Host Storefront
                </span>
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
              <p className="text-sm text-wh-navy leading-relaxed pt-1">{host.bio}</p>
            </div>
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
        {hostListings.length === 0 ? (
          <p className="text-sm text-wh-muted">
            This host does not have any published listings yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10">
            {hostListings.map((prop) => (
              <PropertyCard key={prop.id} property={prop} />
            ))}
          </div>
        )}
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
              <button type="button" aria-label="Close message dialog" onClick={() => setMsgOpen(false)} className="p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <textarea
              rows={4}
              maxLength={1000}
              aria-label="Message to host"
              value={msgText}
              onChange={(e) => setMsgText(e.target.value)}
              placeholder="Ask about availability, group stays, or custom check-in..."
              className="w-full p-3 rounded-xl border border-wh-border text-sm"
            />
            {!user && <Link href={`/auth/signin?next=${encodeURIComponent(`/hosts/${host.slug}`)}`} className="block text-sm text-wh-navy underline">Sign in to message this host</Link>}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMsgOpen(false)}
                className="px-4 py-2 rounded-full border border-wh-border text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!msgText.trim() || !user}
                onClick={async () => {
                  if (!msgText.trim() || !user) return;
                  if (!(await sendMessage({
                    propertyId: hostListings[0]?.id ?? `host-${host.id}`,
                    propertyTitle: hostListings[0]?.title ?? host.name,
                    hostId: host.id,
                    hostName: host.name,
                    text: msgText.trim(),
                    sender: 'guest',
                    guestId: user?.id,
                    guestEmail: user?.email,
                    guestName: user?.name,
                  }))) return;
                  setMsgText('');
                  setMsgOpen(false);
                }}
                className="px-5 py-2 rounded-full bg-wh-navy text-wh-white text-xs font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Send message
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
