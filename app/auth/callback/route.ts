import { NextResponse, type NextRequest } from 'next/server';
import { getAppMode, isSafeInternalRedirectPath } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const nextPath = isSafeInternalRedirectPath(searchParams.get('next'));

  if (getAppMode() !== 'connected') {
    return NextResponse.redirect(`${origin}/auth/signin`);
  }

  if (code) {
    const supabase = await getSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${nextPath}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/auth/signin?error=auth_callback_failed`);
}
