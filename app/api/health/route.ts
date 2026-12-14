import { NextResponse } from 'next/server';
import { getEnvValidation } from '@/lib/env';

export async function GET() {
  const env = getEnvValidation();
  return NextResponse.json(
    {
      status: env.configError ? 'misconfigured' : 'ok',
      mode: env.mode,
      supabaseConfigured: env.supabaseConfigured,
      paymentsActive: false,
      releaseCommit: process.env.NEXT_PUBLIC_RELEASE_COMMIT || null,
      tndMinorDigits: 3,
      discoveryVersion:'server-v1',
      calendarSubscriptionVersion:'revocable-v1',
      remoteCalendarVersion:'preview-v1',
      scheduledCalendarVersion:'worker-v1',
      scheduledCalendarConfigured:process.env.WH_CALENDAR_SYNC_ENABLED==='true'&&/^[0-9a-f]{64}$/i.test(process.env.WH_CALENDAR_ENCRYPTION_KEY??'')&&Boolean(process.env.WH_CALENDAR_WORKER_KEY),
    },
    { status: env.configError ? 503 : 200 }
  );
}
