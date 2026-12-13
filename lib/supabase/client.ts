'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getEnvValidation } from '@/lib/env';
import type { Database } from '@/types/database';

let browserClient: SupabaseClient<Database> | null = null;

/**
 * Returns a memoized Supabase browser client when Supabase environment variables
 * are configured. Returns null in demonstration mode without throwing.
 */
export function getSupabaseBrowserClient(): SupabaseClient<Database> | null {
  const env = getEnvValidation();
  if (env.mode !== 'connected' || !env.supabaseConfigured || !env.supabase) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient<Database>(
      env.supabase.url,
      env.supabase.publishableKey
    );
  }
  return browserClient;
}
