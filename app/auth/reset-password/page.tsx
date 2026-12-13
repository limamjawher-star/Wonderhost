'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Info } from 'lucide-react';
import { getAppMode } from '@/lib/env';
import { resetPasswordSchema } from '@/lib/schemas';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { useApp } from '@/i18n/context';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { pushToast } = useApp();
  const mode = getAppMode();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsed = resetPasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid password.');
      return;
    }

    if (mode !== 'connected') {
      setError('Password update requires connected Supabase mode.');
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase authentication client is not configured.');
      return;
    }

    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: parsed.data.password,
    });
    setSubmitting(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setDone(true);
    pushToast('Password updated successfully.', 'success');
    setTimeout(() => router.push('/account'), 1200);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 min-h-[70vh]">
      <div className="rounded-2xl border border-wh-border bg-wh-white p-6 sm:p-8 space-y-6">
        <div className="rounded-xl bg-wh-cream border border-wh-border p-3.5 flex items-start gap-2.5 text-xs text-wh-navy">
          <Info className="w-4 h-4 text-wh-coral shrink-0 mt-0.5" />
          <span>
            {mode === 'connected'
              ? 'Choose a new password for your WonderHost account.'
              : 'Demonstration mode active: real password reset emails require Supabase configuration.'}
          </span>
        </div>

        <h1 className="font-serif-display text-3xl font-bold text-wh-navy">
          Set new password
        </h1>

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-wh-success font-medium">
              Your password has been updated. Redirecting to your account...
            </p>
            <Link
              href="/account"
              className="inline-flex px-5 py-2.5 rounded-full bg-wh-navy text-wh-white text-sm font-semibold"
            >
              Continue to account
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">New password</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">Confirm password</span>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repeat password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy"
              />
            </label>

            {error && (
              <div role="alert" className="text-xs text-wh-error font-medium">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || mode !== 'connected'}
              className="w-full py-3 rounded-full bg-wh-coral hover:bg-wh-coral-hover disabled:opacity-50 text-wh-white text-sm font-semibold cursor-pointer"
            >
              {submitting ? 'Updating...' : 'Update password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
