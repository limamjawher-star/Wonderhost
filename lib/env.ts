export type AppOperatingMode = 'demo' | 'connected';

export interface SupabaseEnvConfig {
  url: string;
  publishableKey: string;
  siteUrl: string;
}

export interface EnvValidationResult {
  mode: AppOperatingMode;
  supabaseConfigured: boolean;
  configError: string | null;
  supabase: SupabaseEnvConfig | null;
}

function normalizeUrl(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/\/+$/, '');
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Resolves and validates environment configuration without throwing on import
 * in demonstration mode, while failing safely if connected mode is explicitly
 * requested (or in production connected deployments) without valid credentials.
 */
export function getEnvValidation(): EnvValidationResult {
  const url = normalizeUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const publishableKey = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '').trim();
  const requestedMode = (process.env.NEXT_PUBLIC_APP_MODE ?? '').trim().toLowerCase();
  const siteUrl =
    normalizeUrl(process.env.NEXT_PUBLIC_SITE_URL) ||
    normalizeUrl(process.env.APP_URL) ||
    'http://localhost:3000';

  const hasUrl = url.length > 0 && isValidHttpUrl(url);
  const hasKey = publishableKey.length > 0 && !publishableKey.startsWith('MY_');
  const supabaseConfigured = hasUrl && hasKey;

  if (requestedMode === 'connected') {
    if (!supabaseConfigured) {
      return {
        mode: 'connected',
        supabaseConfigured: false,
        configError:
          'Connected mode requires valid NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY environment variables.',
        supabase: null,
      };
    }
    return {
      mode: 'connected',
      supabaseConfigured: true,
      configError: null,
      supabase: { url, publishableKey, siteUrl },
    };
  }

  if (requestedMode === 'demo') {
    return {
      mode: 'demo',
      supabaseConfigured,
      configError: null,
      supabase: supabaseConfigured ? { url, publishableKey, siteUrl } : null,
    };
  }

  // Default behavior when NEXT_PUBLIC_APP_MODE is unset:
  // If valid Supabase credentials are provided, run in connected mode; otherwise demo mode.
  if (supabaseConfigured) {
    return {
      mode: 'connected',
      supabaseConfigured: true,
      configError: null,
      supabase: { url, publishableKey, siteUrl },
    };
  }

  return {
    mode: 'demo',
    supabaseConfigured: false,
    configError: null,
    supabase: null,
  };
}

export function getAppMode(): AppOperatingMode {
  return getEnvValidation().mode;
}

export function isSupabaseConfigured(): boolean {
  return getEnvValidation().supabaseConfigured;
}

export function assertConnectedEnv(): SupabaseEnvConfig {
  const env = getEnvValidation();
  if (env.mode !== 'connected' || !env.supabase) {
    throw new Error(
      env.configError ??
        'Supabase connected mode is not configured. Refusing to fall back to demonstration data.'
    );
  }
  return env.supabase;
}

export function isSafeInternalRedirectPath(candidate: string | null | undefined): string {
  if (!candidate || Array.from(candidate).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127)) return '/account';
  const trimmed = candidate.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return '/account';
  }
  const base = 'https://internal.invalid';
  const parsed = new URL(trimmed, base);
  if (parsed.origin !== base || parsed.pathname.startsWith('//')) return '/account';
  return trimmed;
}
