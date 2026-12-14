import { NextRequest, NextResponse } from 'next/server';
import { getAppMode } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
const headers = { 'Cache-Control': 'private, no-store, max-age=0', 'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff' };
const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const photoPath = new RegExp('^'+uuid+'/'+uuid+'/'+uuid+'\\.(?:jpg|jpeg|png|webp)$','i');

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get('path') ?? '';
  const missing = () => new NextResponse(null, { status: 404, headers });
  if (getAppMode() !== 'connected' || !photoPath.test(path)) return missing();
  const client = await getSupabaseServerClient();
  if (!client) return missing();
  // Request-scoped user/anon client, never a service key. Existing Storage SELECT
  // RLS determines whether this exact object may be signed for this caller.
  const result = await client.storage.from('property-photos-private').createSignedUrl(path, 60);
  if (result.error || !result.data?.signedUrl) return missing();
  return NextResponse.redirect(result.data.signedUrl, { status: 307, headers });
}
