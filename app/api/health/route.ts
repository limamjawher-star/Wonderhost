import { NextResponse } from 'next/server';
import { getEnvValidation } from '@/lib/env';
import {getSupabaseServerClient} from '@/lib/supabase/server';
export const dynamic='force-dynamic';

export async function GET() {
  const env = getEnvValidation();
  let pilotRequestOnly:boolean|null=null;
  if(env.mode==='connected'&&env.supabaseConfigured){
    try{const client=await getSupabaseServerClient();const result=client?await client.rpc('read_marketplace_settings',{}):null;const settings=result?.data as {allow_instant_booking?:boolean}|null|undefined;if(result&&!result.error&&typeof settings?.allow_instant_booking==='boolean')pilotRequestOnly=!settings.allow_instant_booking;}catch{/* Unverified state remains null. */}
  }
  return NextResponse.json(
    {
      status: env.configError ? 'misconfigured' : 'ok',
      mode: env.mode,
      supabaseConfigured: env.supabaseConfigured,
      paymentsActive: false,
      pilotRequestOnly,
      releaseCommit: process.env.NEXT_PUBLIC_RELEASE_COMMIT || null,
      tndMinorDigits: 3,
      discoveryVersion:'server-v1',
      calendarSubscriptionVersion:'revocable-v1',
      remoteCalendarVersion:'preview-v1',
      scheduledCalendarVersion:'worker-v1',
      scheduledCalendarConfigured:process.env.WH_CALENDAR_SYNC_ENABLED==='true'&&/^[0-9a-f]{64}$/i.test(process.env.WH_CALENDAR_ENCRYPTION_KEY??'')&&Boolean(process.env.WH_CALENDAR_WORKER_KEY),
    },
    { status: env.configError ? 503 : 200, headers:{'Cache-Control':'no-store'} }
  );
}
