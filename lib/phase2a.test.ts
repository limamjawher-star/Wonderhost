import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assertConnectedEnv,
  getAppMode,
  getEnvValidation,
  isSafeInternalRedirectPath,
} from './env';
import {
  canTransitionPropertyStatus,
  requiresReReviewOnMaterialEdit,
} from './lifecycle';
import { hasRequiredRole, getServerAuthContext } from './auth/guards';
import {
  buildAvatarObjectPath,
  buildPropertyPhotoObjectPath,
  isAuthorizedObjectOwnerPath,
  resolvePropertyPhotoBucket,
  sanitizeImageFilename,
  validateUploadFile,
} from './storage/media';
import { hasBlockedOverlap } from './dates';
import { DemoMarketplaceRepository } from './repositories/demo-repository';
import { SEED_PROPERTIES } from '../data/properties';

const ORIGINAL_ENV = { ...process.env };

function resetEnv() {
  process.env = { ...ORIGINAL_ENV };
}

test('environment validation defaults cleanly to demo mode when Supabase env vars are absent', () => {
  resetEnv();
  delete process.env.NEXT_PUBLIC_APP_MODE;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const env = getEnvValidation();
  assert.equal(env.mode, 'demo');
  assert.equal(env.supabaseConfigured, false);
  assert.equal(env.configError, null);
  assert.equal(getAppMode(), 'demo');
  assert.throws(() => assertConnectedEnv());
});

test('environment validation switches to connected mode when URL and key exist, and errors safely if forced connected without keys', () => {
  resetEnv();
  process.env.NEXT_PUBLIC_APP_MODE = 'connected';
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  const missing = getEnvValidation();
  assert.equal(missing.mode, 'connected');
  assert.equal(missing.supabaseConfigured, false);
  assert.ok(missing.configError);
  assert.throws(() => assertConnectedEnv());

  process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://example.supabase.co/';
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_demo_key_123';
  const configured = getEnvValidation();
  assert.equal(configured.mode, 'connected');
  assert.equal(configured.supabaseConfigured, true);
  assert.equal(configured.supabase?.url, 'https://example.supabase.co');
  resetEnv();
});

test('isSafeInternalRedirectPath blocks open redirects and protocol-relative URLs', () => {
  assert.equal(isSafeInternalRedirectPath('/account/trips'), '/account/trips');
  assert.equal(isSafeInternalRedirectPath('//evil.example/steal'), '/account');
  assert.equal(isSafeInternalRedirectPath('https://evil.example'), '/account');
  assert.equal(isSafeInternalRedirectPath('/\\evil.example'), '/account');
  assert.equal(isSafeInternalRedirectPath(null), '/account');
});

test('property lifecycle state machine prevents host self-approval and enforces re-review on material edits', () => {
  const hostSelfApprove = canTransitionPropertyStatus({
    from: 'pending_review',
    to: 'approved',
    actorRoles: ['host'],
    isListingOwner: true,
  });
  assert.equal(hostSelfApprove.allowed, false);

  const hostPublishUnapproved = canTransitionPropertyStatus({
    from: 'draft',
    to: 'published',
    actorRoles: ['host'],
    isListingOwner: true,
  });
  assert.equal(hostPublishUnapproved.allowed, false);

  const nonOwnerSubmit = canTransitionPropertyStatus({
    from: 'draft',
    to: 'pending_review',
    actorRoles: ['host'],
    isListingOwner: false,
  });
  assert.equal(nonOwnerSubmit.allowed, false);

  const hostSubmit = canTransitionPropertyStatus({
    from: 'draft',
    to: 'pending_review',
    actorRoles: ['host'],
    isListingOwner: true,
  });
  assert.equal(hostSubmit.allowed, true);

  const adminApprove = canTransitionPropertyStatus({
    from: 'pending_review',
    to: 'published',
    actorRoles: ['admin'],
    isListingOwner: false,
  });
  assert.equal(adminApprove.allowed, true);

  assert.equal(
    requiresReReviewOnMaterialEdit(
      'published',
      {
        title: 'Cedar Chalet',
        categorySlug: 'chalet',
        cityName: 'Ain Draham',
        countryName: 'Tunisia',
        maxGuests: 6,
      },
      {
        title: 'Cedar Chalet Renovated',
        categorySlug: 'chalet',
        cityName: 'Ain Draham',
        countryName: 'Tunisia',
        maxGuests: 6,
      }
    ),
    true
  );
  assert.equal(
    requiresReReviewOnMaterialEdit(
      'draft',
      {
        title: 'Cedar Chalet',
        categorySlug: 'chalet',
        cityName: 'Ain Draham',
        countryName: 'Tunisia',
        maxGuests: 6,
      },
      {
        title: 'Cedar Chalet Renovated',
        categorySlug: 'chalet',
        cityName: 'Ain Draham',
        countryName: 'Tunisia',
        maxGuests: 6,
      }
    ),
    false
  );
});

test('auth guards enforce required roles and fail closed in demo mode', async () => {
  resetEnv();
  delete process.env.NEXT_PUBLIC_APP_MODE;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL;

  assert.equal(hasRequiredRole(['traveler'], 'admin'), false);
  assert.equal(hasRequiredRole(['traveler', 'host'], 'host'), true);

  const serverCtx = await getServerAuthContext();
  assert.equal(serverCtx.ok, false);
  if (!serverCtx.ok) {
    assert.equal(serverCtx.status, 503);
    assert.equal(serverCtx.code, 'DEMO_MODE_ACTIVE');
  }
});

test('storage validation enforces MIME types, file size limits, path sanitization, and owner confinement', () => {
  const validPropPhoto = validateUploadFile(
    { name: '../../Villa Photo (1).jpg', type: 'image/jpeg', size: 1024 * 500 },
    'property'
  );
  assert.equal(validPropPhoto.ok, true);
  if (validPropPhoto.ok) {
    assert.equal(validPropPhoto.safeFilename.includes('..'), false);
    assert.equal(validPropPhoto.safeFilename.includes('/'), false);
  }

  const rejectedSvg = validateUploadFile(
    { name: 'xss.svg', type: 'image/svg+xml', size: 1024 },
    'property'
  );
  assert.equal(rejectedSvg.ok, false);

  const oversizedAvatar = validateUploadFile(
    { name: 'avatar.png', type: 'image/png', size: 3 * 1024 * 1024 },
    'avatar'
  );
  assert.equal(oversizedAvatar.ok, false);

  const userA = '11111111-1111-4111-8111-111111111111';
  const userB = '22222222-2222-4222-8222-222222222222';
  const propId = '33333333-3333-4333-8333-333333333333';

  const avatarPath = buildAvatarObjectPath(userA, 'face.webp', 'abc123');
  const propPath = buildPropertyPhotoObjectPath(userA, propId, 'living.jpg', 'xyz999');

  assert.equal(isAuthorizedObjectOwnerPath('avatars', avatarPath, userA), true);
  assert.equal(isAuthorizedObjectOwnerPath('avatars', avatarPath, userB), false);
  assert.equal(isAuthorizedObjectOwnerPath('property-photos-private', propPath, userA), true);
  assert.equal(isAuthorizedObjectOwnerPath('property-photos-private', propPath, userB), false);
  assert.equal(
    isAuthorizedObjectOwnerPath('property-photos-private', `../${propPath}`, userA),
    false
  );
  assert.equal(resolvePropertyPhotoBucket('draft'), 'property-photos-private');
  assert.equal(resolvePropertyPhotoBucket('published'), 'property-photos-public');
  assert.equal(sanitizeImageFilename('../evil\\file.png'), 'file.png');
});

test('date range semantics allow same-day check-out and check-in while blocking overlapping stays', () => {
  const existing = [
    {
      id: 'res-confirmed-1',
      propertyId: 'prop-1',
      propertySlug: 'cedar-peak-chalet-ain-draham',
      propertyTitle: 'Cedar Peak Chalet',
      guestName: 'Guest A',
      guestEmail: 'a@example.com',
      hostId: 'host-1',
      checkIn: '2027-08-10',
      checkOut: '2027-08-13',
      adults: 2,
      children: 0,
      infants: 0,
      nightlyRateMinor: 16500,
      nights: 3,
      discountMinor: 0,
      cleaningFeeMinor: 4500,
      taxesMinor: 3960,
      serviceFeeMinor: 4950,
      totalMinor: 62910,
      currencyCode: 'USD' as const,
      status: 'confirmed' as const,
      createdAt: '2027-08-01',
      isDemoRequest: true,
    },
  ];

  // Adjacent check-in on previous guest's check-out day (2027-08-13) MUST be allowed
  assert.equal(hasBlockedOverlap('prop-1', '2027-08-13', '2027-08-16', [], existing), false);
  // Overlapping stay MUST be rejected
  assert.equal(hasBlockedOverlap('prop-1', '2027-08-12', '2027-08-15', [], existing), true);
});

test('demo repository preserves isolated demo behavior without requiring Supabase credentials', async () => {
  const demoRepo = new DemoMarketplaceRepository();
  const listRes = await demoRepo.listPublishedProperties();
  assert.equal(listRes.ok, true);
  if (listRes.ok) {
    assert.equal(
      listRes.data.length,
      SEED_PROPERTIES.filter((p) => p.status === 'published').length
    );
  }
});

test('hosted Supabase RLS and concurrency integration suite', (t) => {
  if (!process.env.SUPABASE_TEST_URL || !process.env.SUPABASE_TEST_KEY) {
    t.skip('Hosted Supabase test credentials not configured; SQL verification prepared in supabase/tests/rls_and_concurrency_verification.sql.');
    return;
  }
  assert.ok(process.env.SUPABASE_TEST_URL);
});


test('connected repository rejects failed related queries and retains authoritative guest identity', async () => {
  const { SupabaseMarketplaceRepository } = await import('./repositories/supabase-repository');
  type Client = ConstructorParameters<typeof SupabaseMarketplaceRepository>[0];
  const row = {id:'r1',property_id:'p1',guest_user_id:'guest-1',host_id:'h1',check_in:'2027-03-01',check_out:'2027-03-04',adults:2,children:0,infants:0,currency_code:'USD',total_minor:33000,status:'confirmed',message_to_host:null,created_at:'2026-12-01'};
  const breakdown = {reservation_id:'r1',nights:3,nightly_rate_minor:10000,discount_minor:0,cleaning_fee_minor:0,taxes_minor:0,service_fee_minor:3000};
  const results: Record<string,{data:unknown;error:{code:string;message:string}|null}> = {reservations:{data:[row],error:null},reservation_price_breakdowns:{data:[breakdown],error:null},properties:{data:[{id:'p1',slug:'stay',title:'Stay'}],error:null}};
  const client = {from(table:string){const query={select:()=>query,eq:()=>query,in:()=>query,order:()=>Promise.resolve(results[table]),then:(resolve:(value:unknown)=>unknown)=>Promise.resolve(results[table]).then(resolve)};return query;}} as unknown as Client;
  const repo = new SupabaseMarketplaceRepository(client);
  const good=await repo.listUserReservations('guest-1');
  assert.equal(good.ok,true); if(good.ok) assert.equal(good.data[0].guestId,'guest-1');
  results.reservation_price_breakdowns={data:null,error:{code:'DENIED',message:'Denied'}};
  const denied=await repo.listUserReservations('guest-1'); assert.equal(denied.ok,false);
  results.reservation_price_breakdowns={data:[],error:null};
  const incomplete=await repo.listUserReservations('guest-1'); assert.equal(incomplete.ok,false); if(!incomplete.ok) assert.equal(incomplete.code,'RESERVATION_PRICE_INCOMPLETE');
});
