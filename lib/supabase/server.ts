import { createServerClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';
import { getEnvValidation } from '@/lib/env';
import type { Database } from '@/types/database';

/**
 * Creates a request-scoped Supabase server client using Next.js 15 async cookies().
 * Returns null cleanly when running in local demonstration mode without Supabase vars.
 */
export async function getSupabaseServerClient(): Promise<SupabaseClient<Database> | null> {
  const env = getEnvValidation();
  if (!env.supabaseConfigured || !env.supabase) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.supabase.url,
    env.supabase.publishableKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Cookie mutation is safely ignored inside read-only Server Components;
            // session refresh cookies are persisted by middleware.ts and Route Handlers.
          }
        },
      },
    }
  );
}
