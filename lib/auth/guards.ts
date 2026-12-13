import { assertConnectedEnv, getAppMode } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import type { DbAppRole } from '@/types/database';

export interface ServerAuthContext {
  userId: string;
  email: string;
  fullName: string;
  roles: DbAppRole[];
  hostProfileId: string | null;
  preferredLocale: 'en' | 'fr' | 'ar';
  preferredCurrency: string;
}

export type AuthGuardResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: 401 | 403 | 500 | 503; code: string; error: string };

/**
 * Authorizes requests strictly from Supabase Auth + PostgreSQL `user_roles`.
 * Never trusts client-submitted headers or user_metadata for role checks.
 */
export async function getServerAuthContext(): Promise<AuthGuardResult<ServerAuthContext>> {
  const mode = getAppMode();
  if (mode !== 'connected') {
    return {
      ok: false,
      status: 503,
      code: 'DEMO_MODE_ACTIVE',
      error: 'Connected backend authentication is not active in demonstration mode.',
    };
  }

  try {
    assertConnectedEnv();
  } catch (err) {
    return {
      ok: false,
      status: 503,
      code: 'SUPABASE_NOT_CONFIGURED',
      error: err instanceof Error ? err.message : 'Supabase credentials missing.',
    };
  }

  const supabase = await getSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      code: 'SUPABASE_CLIENT_UNAVAILABLE',
      error: 'Unable to initialize Supabase server client.',
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHENTICATED',
      error: 'Authentication required.',
    };
  }

  const [profileRes, rolesRes, hostRes, prefsRes] = await Promise.all([
    supabase.from('profiles').select('email, full_name, account_status').eq('id', user.id).maybeSingle(),
    supabase.from('user_roles').select('role').eq('user_id', user.id),
    supabase.from('host_profiles').select('id').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('user_preferences')
      .select('preferred_locale, preferred_currency')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);

  if (profileRes.error || hostRes.error || prefsRes.error || !profileRes.data) {
    return { ok: false, status: 500, code: 'ACCOUNT_LOOKUP_FAILED', error: 'Failed to verify account details from database.' };
  }

  if(profileRes.data.account_status==='suspended')return {ok:false,status:403,code:'ACCOUNT_SUSPENDED',error:'Account suspended; contact support.'};

  if (rolesRes.error) {
    return {
      ok: false,
      status: 500,
      code: 'ROLE_LOOKUP_FAILED',
      error: 'Failed to verify user roles from database.',
    };
  }

  const roles: DbAppRole[] = (rolesRes.data ?? []).map((r) => r.role);
  if (roles.length === 0) {
    return { ok: false, status: 403, code: 'NO_ACCOUNT_ROLE', error: 'No authorized account role was found.' };
  }

  return {
    ok: true,
    data: {
      userId: user.id,
      email: profileRes.data?.email ?? user.email ?? '',
      fullName: profileRes.data?.full_name ?? '',
      roles,
      hostProfileId: hostRes.data?.id ?? null,
      preferredLocale: prefsRes.data?.preferred_locale ?? 'en',
      preferredCurrency: prefsRes.data?.preferred_currency ?? 'USD',
    },
  };
}

export function hasRequiredRole(roles: readonly DbAppRole[], required: DbAppRole): boolean {
  return roles.includes(required);
}

export async function requireRole(
  required: DbAppRole
): Promise<AuthGuardResult<ServerAuthContext>> {
  const ctx = await getServerAuthContext();
  if (!ctx.ok) return ctx;
  if (!hasRequiredRole(ctx.data.roles, required)) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN',
      error: `Missing required '${required}' role.`,
    };
  }
  return ctx;
}
