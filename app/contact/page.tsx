'use client';

import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { BRAND } from '@/config/platform';
import { useApp } from '@/i18n/context';

export default function ContactPage() {
  const { submitContactInquiry, t } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 min-h-[65vh] space-y-6">
      <div className="space-y-2 pb-6 border-b border-wh-border">
        <div className="text-xs font-semibold uppercase tracking-widest text-wh-coral">
          Support &amp; Inquiries
        </div>
        <h1 className="font-serif-display text-4xl font-bold text-wh-navy">
          Get in touch
        </h1>
        <p className="text-sm text-wh-muted">
          Support desk: {BRAND.supportEmail} (inquiries are saved locally in this browser session and visible in Admin).
        </p>
      </div>

      {sent ? (
        <div className="rounded-2xl border border-wh-success/40 bg-wh-cream p-6 flex items-center justify-between gap-3 text-sm text-wh-navy">
          <div className="flex items-center gap-3">
            <Check className="w-5 h-5 text-wh-success shrink-0" />
            <span>{t('contactSuccessNotice')} No external email was sent.</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setName('');
              setEmail('');
              setMessage('');
              setSent(false);
            }}
            className="px-4 py-1.5 rounded-full border border-wh-border bg-wh-white text-xs font-semibold cursor-pointer"
          >
            New message
          </button>
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || !email.trim() || !message.trim()) return;
            submitContactInquiry({
              name: name.trim(),
              email: email.trim(),
              message: message.trim(),
            });
            setSent(true);
          }}
          className="space-y-4"
        >
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">Message</span>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
            />
          </label>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold cursor-pointer"
          >
            Send message
          </button>
        </form>
      )}
    </div>
  );
}
