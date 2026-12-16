import { isTrustedMutationOrigin, isUuid } from '@/lib/request-validation';
import { NextResponse, type NextRequest } from 'next/server';
import { getServerAuthContext } from '@/lib/auth/guards';
import { createMarketplaceRepository } from '@/lib/repositories';
import { bookingRequestSchema } from '@/lib/schemas';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export const dynamic='force-dynamic';
export async function GET() {
  const auth = await getServerAuthContext();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: auth.code }, { status: auth.status, headers: privateHeaders });
  }

  const supabase = await getSupabaseServerClient();
  const repo = createMarketplaceRepository(supabase);
  const result = await repo.listUserReservations(auth.data.userId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 400, headers: privateHeaders });
  }

  return NextResponse.json({ reservations: result.data }, {headers:privateHeaders});
}

export async function POST(request: NextRequest) {
  const auth = await getServerAuthContext();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: auth.code }, { status: auth.status, headers: privateHeaders });
  }
  if (!isTrustedMutationOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden origin', code: 'FORBIDDEN_ORIGIN' }, { status: 403, headers: privateHeaders });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body', code: 'INVALID_JSON' }, { status: 400, headers: privateHeaders });
  }

  const record = (typeof body === 'object' && body !== null ? body : {}) as Record<string, unknown>;
  const propertyId = typeof record.propertyId === 'string' ? record.propertyId : '';
  const idempotencyKey =
    typeof record.idempotencyKey === 'string' && record.idempotencyKey.trim().length > 0
      ? record.idempotencyKey.trim()
      : undefined;

  if (!propertyId) {
    return NextResponse.json({ error: 'propertyId is required', code: 'MISSING_PROPERTY' }, { status: 400, headers: privateHeaders });
  }

  if (!isUuid(propertyId)) {
    return NextResponse.json({ error: 'Invalid property UUID', code: 'INVALID_PROPERTY' }, { status: 400, headers: privateHeaders });
  }

  const parsed = bookingRequestSchema.safeParse(record);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Validation failed', code: 'VALIDATION_ERROR' },
      { status: 400, headers: privateHeaders }
    );
  }

  const supabase = await getSupabaseServerClient();
  const repo = createMarketplaceRepository(supabase);
  const result = await repo.createReservationRequest({
    propertyId,
    checkIn: parsed.data.checkIn,
    checkOut: parsed.data.checkOut,
    adults: parsed.data.adults,
    children: parsed.data.children,
    infants: parsed.data.infants,
    guestName: auth.data.fullName.trim() || parsed.data.guestName,
    guestEmail: auth.data.email,
    messageToHost: parsed.data.messageToHost,
    idempotencyKey,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 409, headers: privateHeaders });
  }

  return NextResponse.json({ reservation: result.data }, { status: 201, headers: privateHeaders });
}
