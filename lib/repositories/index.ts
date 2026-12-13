import type { SupabaseClient } from '@supabase/supabase-js';
import { getEnvValidation } from '@/lib/env';
import type { Database } from '@/types/database';
import { DemoMarketplaceRepository } from './demo-repository';
import { SupabaseMarketplaceRepository } from './supabase-repository';
import type { MarketplaceRepository } from './types';

/**
 * Selects the repository matching the active operating mode.
 * Never falls back to DemoMarketplaceRepository when connected mode is active.
 */
export function createMarketplaceRepository(
  supabaseClient?: SupabaseClient<Database> | null
): MarketplaceRepository {
  const env = getEnvValidation();

  if (env.mode === 'demo') {
    return new DemoMarketplaceRepository();
  }

  if (!env.supabaseConfigured || !supabaseClient) {
    throw new Error(
      env.configError ??
        'Connected mode is active, but no authenticated Supabase client is available.'
    );
  }

  return new SupabaseMarketplaceRepository(supabaseClient);
}

export * from './types';
export { DemoMarketplaceRepository } from './demo-repository';
export { SupabaseMarketplaceRepository } from './supabase-repository';
