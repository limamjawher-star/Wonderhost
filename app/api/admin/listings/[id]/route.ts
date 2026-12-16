import { isTrustedMutationOrigin, isUuid } from '@/lib/request-validation';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireRole } from '@/lib/auth/guards';
import { createMarketplaceRepository } from '@/lib/repositories';
import { getSupabaseServerClient } from '@/lib/supabase/server';

const moderateListingBodySchema = z.object({
  nextStatus: z.enum([
    'draft',
    'pending_review',
    'changes_requested',
    'approved',
    'published',
    'rejected',
    'suspended',
    'archived',
  ]),
  reason: z.string().max(500).optional(),
  selected: z.boolean().optional(),
});

const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export const dynamic='force-dynamic';
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireRole('admin');
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, code: auth.code }, { status: auth.status, headers: privateHeaders });
  }
  if (!isTrustedMutationOrigin(request)) {
    return NextResponse.json({ error: 'Forbidden origin', code: 'FORBIDDEN_ORIGIN' }, { status: 403, headers: privateHeaders });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: 'Invalid property UUID', code: 'INVALID_ID' }, { status: 400, headers: privateHeaders });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body', code: 'INVALID_JSON' }, { status: 400, headers: privateHeaders });
  }

  const parsed = moderateListingBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid moderation payload', code: 'VALIDATION_ERROR' },
      { status: 400, headers: privateHeaders }
    );
  }

  const supabase = await getSupabaseServerClient();
  const repo = createMarketplaceRepository(supabase);
  const result = await repo.moderateListing({
    propertyId: id,
    nextStatus: parsed.data.nextStatus,
    reason: parsed.data.reason,
    selected: parsed.data.selected,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: 400, headers: privateHeaders });
  }

  return NextResponse.json({ property: result.data }, {headers:privateHeaders});
}
