#!/usr/bin/env node
/**
 * WonderHost Phase 2A — Optional Development Demo Seed Script
 * Usage:
 *   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-demo.mjs
 *
 * Guardrails:
 * - Refuses to run when NODE_ENV === 'production' unless --allow-demo-seed is explicitly passed.
 * - Never prints secrets or assigns admin privileges.
 * - Marks all inserted fictional records with is_demo = true.
 */

import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

const args = new Set(process.argv.slice(2));
if (process.env.NODE_ENV === 'production' && !args.has('--allow-demo-seed')) {
  console.error('Refusing to run demo seed in production without --allow-demo-seed.');
  process.exit(1);
}

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();

if (!supabaseUrl || !serviceRoleKey || serviceRoleKey.startsWith('MY_')) {
  console.error(
    'Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Nothing was modified.'
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEMO_HOST_EMAIL = 'host-demo@wonderhost.local';
const DEMO_TRAVELER_EMAIL = 'traveler-demo@wonderhost.local';

async function ensureDemoUser(email, fullName) {
  const { data: listData, error: listErr } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listErr) throw listErr;

  const existing = (listData?.users ?? []).find(
    (u) => (u.email || '').toLowerCase() === email.toLowerCase()
  );
  if (existing) return existing.id;

  const randomPassword = crypto.randomBytes(24).toString('base64url');
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password: randomPassword,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createErr || !created.user) {
    throw createErr ?? new Error(`Failed to create demo user ${email}`);
  }
  return created.user.id;
}

async function run() {
  console.log('Ensuring fictional demo host & traveler users (non-admin)...');
  const hostUserId = await ensureDemoUser(DEMO_HOST_EMAIL, 'Nadia Ben Salem (Demo Host)');
  await ensureDemoUser(DEMO_TRAVELER_EMAIL, 'Amira Haddad (Demo Traveler)');

  const { data: hostProfile, error: hostErr } = await supabase
    .from('host_profiles')
    .upsert(
      {
        user_id: hostUserId,
        slug: 'nadia-ben-salem-demo',
        display_name: 'Nadia Ben Salem (Demo)',
        city: 'Ain Draham',
        country: 'Tunisia',
        bio: 'Fictional demo host showcasing editorial stays across Tunisia.',
        languages: ['English', 'French', 'Arabic'],
        response_rate_pct: 99,
        response_time_hours: 1,
        is_verified: true,
        is_demo: true,
      },
      { onConflict: 'user_id' }
    )
    .select('id')
    .single();

  if (hostErr || !hostProfile) {
    throw hostErr ?? new Error('Unable to upsert demo host profile.');
  }

  await supabase
    .from('user_roles')
    .upsert({ user_id: hostUserId, role: 'host' }, { onConflict: 'user_id,role' });

  const sampleProperties = [
    {
      slug: 'cedar-peak-chalet-ain-draham-demo',
      title: 'Cedar Peak Chalet (Demo)',
      category_slug: 'chalet',
      city_name: 'Ain Draham',
      region_name: 'Jendouba',
      country_name: 'Tunisia',
      timezone: 'Africa/Tunis',
      lat: 36.7791,
      lng: 8.6904,
      bedrooms: 3,
      beds: 4,
      bathrooms: 2,
      max_guests: 6,
      min_stay_nights: 2,
      cancellation_policy: 'moderate',
      instant_book: true,
      wifi_mbps: 120,
      description:
        'A timber-and-stone mountain sanctuary perched among Kroumirie cork oaks with panoramic forest views.',
      highlights: ['Stone wood-burning hearth', 'Private panoramic terrace', '120 Mbps fiber Wi-Fi'],
      selected: true,
      status: 'published',
      nightly_minor: 16500,
      cleaning_minor: 4500,
      image_url:
        'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80',
    },
    {
      slug: 'dar-jasmin-cliff-villa-sidi-bou-said-demo',
      title: 'Dar Jasmin Cliffside Villa (Demo)',
      category_slug: 'villa',
      city_name: 'Sidi Bou Said',
      region_name: 'Tunis',
      country_name: 'Tunisia',
      timezone: 'Africa/Tunis',
      lat: 36.8698,
      lng: 10.3461,
      bedrooms: 4,
      beds: 5,
      bathrooms: 3,
      max_guests: 8,
      min_stay_nights: 2,
      cancellation_policy: 'moderate',
      instant_book: false,
      wifi_mbps: 180,
      description:
        'Whitewashed Mediterranean villa overlooking the Gulf of Tunis with sunlit courtyard and infinity plunge pool.',
      highlights: ['Sea-facing stone terrace', 'Private courtyard pool', 'Dedicated study'],
      selected: true,
      status: 'published',
      nightly_minor: 28500,
      cleaning_minor: 7500,
      image_url:
        'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
    },
  ];

  for (const prop of sampleProperties) {
    const { data: existingProp } = await supabase
      .from('properties')
      .select('id')
      .eq('slug', prop.slug)
      .maybeSingle();

    let propertyId = existingProp?.id;
    if (!propertyId) {
      const { data: inserted, error: insertErr } = await supabase
        .from('properties')
        .insert({
          host_id: hostProfile.id,
          slug: prop.slug,
          title: prop.title,
          category_slug: prop.category_slug,
          city_name: prop.city_name,
          region_name: prop.region_name,
          country_name: prop.country_name,
          timezone: prop.timezone,
          lat: prop.lat,
          lng: prop.lng,
          bedrooms: prop.bedrooms,
          beds: prop.beds,
          bathrooms: prop.bathrooms,
          max_guests: prop.max_guests,
          min_stay_nights: prop.min_stay_nights,
          cancellation_policy: prop.cancellation_policy,
          instant_book: prop.instant_book,
          wifi_mbps: prop.wifi_mbps,
          description: prop.description,
          highlights: prop.highlights,
          selected: prop.selected,
          status: prop.status,
          is_demo: true,
        })
        .select('id')
        .single();
      if (insertErr || !inserted) {
        throw insertErr ?? new Error(`Failed to insert demo property ${prop.slug}`);
      }
      propertyId = inserted.id;
    }

    await supabase.from('property_pricing').upsert(
      {
        property_id: propertyId,
        base_nightly_minor: prop.nightly_minor,
        cleaning_fee_minor: prop.cleaning_minor,
        currency_code: 'USD',
      },
      { onConflict: 'property_id' }
    );

    await supabase.from('property_images').upsert(
      {
        property_id: propertyId,
        bucket_id: 'external-demo',
        storage_path: `demo/${prop.slug}/cover.jpg`,
        public_url: prop.image_url,
        alt_text: prop.title,
        sort_order: 0,
        is_cover: true,
      },
      { onConflict: 'property_id,storage_path' }
    );
  }

  console.log('Idempotent demo seed completed successfully.');
}

run().catch((err) => {
  console.error('Demo seed failed:', err?.message ?? err);
  process.exit(1);
});
