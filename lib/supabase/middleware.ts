import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getEnvValidation } from '@/lib/env';
import type { Database } from '@/types/database';

const CONNECTED_PROTECTED_PREFIXES = [
  '/account',
  '/host/dashboard',
  '/host/onboarding',
  '/admin',
];

function requiresAuthenticatedSession(pathname: string): boolean {
  return CONNECTED_PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function updateSession(request: NextRequest): Promise<NextResponse> {
  const env = getEnvValidation();

  // Demonstration mode: leave existing Phase 1 prototype routes accessible locally
  if (env.mode === 'demo' || !env.supabase) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    env.supabase.url,
    env.supabase.publishableKey,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  // IMPORTANT: Always verify user session via auth.getUser() rather than trusting cookies/getSession()
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && requiresAuthenticatedSession(request.nextUrl.pathname)) {
    const signInUrl = request.nextUrl.clone();
    signInUrl.pathname = '/auth/signin';
    signInUrl.searchParams.set('next', `${request.nextUrl.pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(signInUrl);
  }

  return supabaseResponse;
}
