'use client';

import React, { Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Info } from 'lucide-react';
import { SEED_USERS, useApp } from '@/i18n/context';
import { isSafeInternalRedirectPath } from '@/lib/env';
import {
  connectedSignInSchema,
  connectedSignUpSchema,
  signInSchema,
  signUpSchema,
} from '@/lib/schemas';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

function SignInFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    appMode,
    hydrated,
    connectedError,
    t,
    users,
    signInDemo,
    signInWithCredentials,
    registerAccount,
    pushToast,
  } = useApp();

  const isConnected = appMode === 'connected';
  const rawNext = searchParams.get('next');
  const explicitNext = rawNext ? isSafeInternalRedirectPath(rawNext) : null;
  const nextPath = explicitNext ?? '/account';
  const callbackError = searchParams.get('error');

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'traveler' | 'host'>('traveler');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [error, setError] = useState(
    callbackError === 'auth_callback_failed'
      ? 'Authentication link expired or could not be verified. Please try again.'
      : ''
  );
  const [statusMessage, setStatusMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleQuickProfile = (seedId: string, redirect: string) => {
    if (isConnected || !hydrated) return;
    const match =
      users.find((u) => u.id === seedId) ?? SEED_USERS.find((u) => u.id === seedId);
    if (!match) return;
    if (match.status === 'suspended') {
      setError('This account is currently suspended.');
      return;
    }
    if (!signInDemo(match)) return;
    router.push(explicitNext ?? redirect);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMessage('');

    if (isConnected) {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        setError(connectedError ?? 'Supabase authentication is not configured.');
        return;
      }

      const siteOrigin =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

      if (mode === 'forgot') {
        if (!email.includes('@')) {
          setError('Please enter a valid email address.');
          return;
        }
        setSubmitting(true);
        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${siteOrigin}/auth/callback?next=/auth/reset-password`,
        });
        setSubmitting(false);
        if (resetErr) {
          setError(resetErr.message);
          return;
        }
        setStatusMessage(
          'If an account exists for that email, a password recovery link has been sent.'
        );
        pushToast('Password reset email requested.', 'success');
        return;
      }

      if (mode === 'signin') {
        const parsed = connectedSignInSchema.safeParse({ email, password });
        if (!parsed.success) {
          setError(parsed.error.issues[0]?.message ?? 'Invalid email or password.');
          return;
        }
        setSubmitting(true);
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: parsed.data.email.trim(),
          password: parsed.data.password,
        });
        setSubmitting(false);
        if (signInErr) {
          setError(signInErr.message);
          return;
        }
        pushToast('Signed in successfully.', 'success');
        router.push(nextPath);
        router.refresh();
        return;
      }

      const parsed = connectedSignUpSchema.safeParse({ name, email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Invalid sign up fields.');
        return;
      }

      setSubmitting(true);
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: parsed.data.email.trim(),
        password: parsed.data.password,
        options: {
          data: {
            full_name: parsed.data.name.trim(),
          },
          emailRedirectTo: `${siteOrigin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      setSubmitting(false);

      if (signUpErr) {
        setError(signUpErr.message);
        return;
      }

      if (signUpData.session) {
        pushToast('Account created and signed in.', 'success');
        router.push(nextPath);
        router.refresh();
      } else {
        setStatusMessage(
          'Account created. Please check your inbox to confirm your email before signing in.'
        );
      }
      return;
    }

    // Local persistent profile authentication flow
    if (mode === 'forgot') {
      if (!email.includes('@')) {
        setError('Please enter a valid email address.');
        return;
      }
      setStatusMessage(
        'Email delivery is inactive in this local environment. Create a new local profile or use a sample profile below.'
      );
      pushToast('Password reset notice displayed (email delivery inactive).', 'info');
      return;
    }

    if (mode === 'signin') {
      const parsed = signInSchema.safeParse({ email, password });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Invalid input.');
        return;
      }
      const res = signInWithCredentials(parsed.data.email, parsed.data.password);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const defaultDest =
        res.user.role === 'admin'
          ? '/admin'
          : res.user.role === 'host'
          ? '/host/dashboard'
          : '/account';
      router.push(explicitNext ?? defaultDest);
      return;
    }

    const parsed = signUpSchema.safeParse({ name, email, password, role });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid sign up fields.');
      return;
    }
    const res = registerAccount({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      role: parsed.data.role,
      city: city.trim() || undefined,
      country: country.trim() || undefined,
    });
    if (!res.ok) {
      setError(res.error);
      return;
    }
    const defaultDest = res.user.role === 'host' ? '/host/dashboard' : '/account';
    router.push(explicitNext ?? defaultDest);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 min-h-[70vh]">
      <div className="rounded-2xl border border-wh-border bg-wh-white p-6 sm:p-8 space-y-6">
        <div className="rounded-xl bg-wh-cream border border-wh-border p-3.5 flex items-start gap-2.5 text-xs text-wh-navy">
          <Info className="w-4 h-4 text-wh-coral shrink-0 mt-0.5" />
          <span>
            {isConnected
              ? connectedError ??
                'Connected mode active. Sign in with your WonderHost account credentials.'
              : t('demoAuthBanner')}
          </span>
        </div>

        <div className="space-y-1">
          <h1 className="font-serif-display text-3xl font-bold text-wh-navy">
            {mode === 'signin'
              ? t('signInTitle')
              : mode === 'signup'
              ? t('createAccountTitle')
              : t('forgotPasswordTitle')}
          </h1>
          <div className="flex gap-4 pt-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
                setStatusMessage('');
              }}
              className={`pb-1 border-b-2 cursor-pointer ${
                mode === 'signin'
                  ? 'border-wh-coral text-wh-navy'
                  : 'border-transparent text-wh-muted'
              }`}
            >
              {t('signInBtn')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
                setStatusMessage('');
              }}
              className={`pb-1 border-b-2 cursor-pointer ${
                mode === 'signup'
                  ? 'border-wh-coral text-wh-navy'
                  : 'border-transparent text-wh-muted'
              }`}
            >
              {t('createAccountBtn')}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('forgot');
                setError('');
                setStatusMessage('');
              }}
              className={`pb-1 border-b-2 cursor-pointer ${
                mode === 'forgot'
                  ? 'border-wh-coral text-wh-navy'
                  : 'border-transparent text-wh-muted'
              }`}
            >
              Reset
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-wh-navy">{t('fullNameLabel')}</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy"
                  placeholder="Amira Haddad"
                />
              </label>
              {!isConnected && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRole('traveler')}
                      className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        role === 'traveler'
                          ? 'bg-wh-navy text-wh-white border-wh-navy'
                          : 'border-wh-border text-wh-navy'
                      }`}
                    >
                      Traveler
                    </button>
                    <button
                      type="button"
                      onClick={() => setRole('host')}
                      className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        role === 'host'
                          ? 'bg-wh-navy text-wh-white border-wh-navy'
                          : 'border-wh-border text-wh-navy'
                      }`}
                    >
                      Host
                    </button>
                  </div>
                  {role === 'host' && (
                    <div className="grid grid-cols-2 gap-2">
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-wh-navy">City</span>
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="Lisbon"
                          className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm text-wh-navy"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-xs font-semibold text-wh-navy">Country</span>
                        <input
                          type="text"
                          value={country}
                          onChange={(e) => setCountry(e.target.value)}
                          placeholder="Portugal"
                          className="w-full px-3 py-2 rounded-xl border border-wh-border text-sm text-wh-navy"
                        />
                      </label>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-wh-navy">{t('emailLabel')}</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy"
              placeholder="you@example.com"
            />
          </label>

          {mode !== 'forgot' && (
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-wh-navy">{t('passwordLabel')}</span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-wh-border text-sm text-wh-navy"
                placeholder={isConnected ? 'At least 8 characters' : '••••••'}
              />
            </label>
          )}

          {error && (
            <div role="alert" className="text-xs text-wh-error font-medium">
              {error}
            </div>
          )}

          {statusMessage && (
            <div className="text-xs text-wh-success font-medium">{statusMessage}</div>
          )}

          <button
            type="submit"
            disabled={submitting || !hydrated}
            className="w-full py-3 rounded-full bg-wh-coral hover:bg-wh-coral-hover disabled:opacity-60 text-wh-white text-sm font-semibold cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'signin'
              ? t('signInBtn')
              : mode === 'signup'
              ? t('createAccountBtn')
              : t('resetPasswordBtn')}
          </button>
        </form>

        {!isConnected && (
          <div className="pt-4 border-t border-wh-border space-y-2.5">
            <div className="text-xs font-semibold text-wh-muted uppercase tracking-wider">
              {t('quickDemoAccounts')}
            </div>
            <div className="grid grid-cols-1 gap-2">
              <button
                type="button"
                disabled={!hydrated}
                onClick={() => handleQuickProfile('user-traveler-1', '/account')}
                className="w-full px-4 py-2.5 rounded-xl border border-wh-border hover:bg-wh-cream text-start text-xs font-medium text-wh-navy flex items-center justify-between cursor-pointer"
              >
                <span>Amira Haddad (Traveler)</span>
                <span className="text-wh-coral font-semibold">Enter →</span>
              </button>
              <button
                type="button"
                disabled={!hydrated}
                onClick={() => handleQuickProfile('user-host-1', '/host/dashboard')}
                className="w-full px-4 py-2.5 rounded-xl border border-wh-border hover:bg-wh-cream text-start text-xs font-medium text-wh-navy flex items-center justify-between cursor-pointer"
              >
                <span>Nadia Ben Salem (Host)</span>
                <span className="text-wh-coral font-semibold">Enter →</span>
              </button>
              <button
                type="button"
                disabled={!hydrated}
                onClick={() => handleQuickProfile('user-admin-1', '/admin')}
                className="w-full px-4 py-2.5 rounded-xl border border-wh-border hover:bg-wh-cream text-start text-xs font-medium text-wh-navy flex items-center justify-between cursor-pointer"
              >
                <span>Platform Moderator (Admin)</span>
                <span className="text-wh-coral font-semibold">Enter →</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-md mx-auto px-4 py-12 min-h-[70vh]">
          <div className="rounded-2xl border border-wh-border bg-wh-white p-8 text-sm text-wh-muted">
            Loading sign in...
          </div>
        </div>
      }
    >
      <SignInFormContent />
    </Suspense>
  );
}
