'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check } from 'lucide-react';
import { BRAND } from '@/config/platform';
import { useApp } from '@/i18n/context';

export default function ContactPage() {
  const { submitContactInquiry, t, appMode, user, hydrated } = useApp();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');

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
          {appMode==='connected'?'Send a private inquiry to the WonderHost support team. Sign in to submit a request.':<>Support desk: {BRAND.supportEmail} (inquiries are saved locally in this browser session and visible in Admin).</>}
        </p>
      </div>

      {appMode==='connected' && !hydrated ? <p role="status">Loading…</p> : appMode==='connected' && !user ? <Link href="/auth/signin?next=%2Fcontact" className="inline-flex px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm">Sign in to contact support</Link> : sent ? (
        <div className="rounded-2xl border border-wh-success/40 bg-wh-cream p-6 flex items-center justify-between gap-3 text-sm text-wh-navy">
          <div className="flex items-center gap-3">
            <Check className="w-5 h-5 text-wh-success shrink-0" />
            <span>{appMode==='connected'?'Your inquiry has been received by the support team.':t('contactSuccessNotice')} No external email was sent.</span>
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
          onSubmit={async(e) => {
            e.preventDefault();
            if(busy || !message.trim() || (appMode!=='connected' && (!name.trim() || !email.trim()))) return;
            setBusy(true);setError('');
            try{const ok=await submitContactInquiry({name:appMode==='connected'?user?.name ?? '':name.trim(),email:appMode==='connected'?user?.email ?? '':email.trim(),message:message.trim()});if(ok)setSent(true);else setError('Unable to submit the inquiry. Please try again.');}catch{setError('Unable to submit the inquiry. Please try again.');}finally{setBusy(false);}
          }}
          className="space-y-4"
        >
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">Name</span>
            <input
              type="text"
              required
              value={appMode==='connected'?user?.name ?? '':name}
              readOnly={appMode==='connected'}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">Email</span>
            <input
              type="email"
              required
              value={appMode==='connected'?user?.email ?? '':email}
              readOnly={appMode==='connected'}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">Message</span>
            <textarea
              rows={4}
              minLength={appMode==='connected'?5:1}
              maxLength={3000}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm"
            />
          </label>
          {error && <p role="alert" className="text-sm text-wh-error">{error}</p>}
          <button
            type="submit"
            disabled={busy}
            className="px-6 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold cursor-pointer"
          >
            {busy?'Sending…':'Send message'}
          </button>
        </form>
      )}
    </div>
  );
}
