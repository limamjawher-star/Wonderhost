import type {Metadata} from 'next';
import Link from 'next/link';
import {getEnvValidation} from '@/lib/env';
import {getSupabaseServerClient} from '@/lib/supabase/server';
import {calendarJobsConfigured} from '@/lib/calendar-job-crypto';
export const metadata:Metadata={title:'Platform Status',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';
export default async function StatusPage(){
 const env=getEnvValidation(),connected=env.mode==='connected';
 const client=connected?await getSupabaseServerClient():null;
 const result=client?await client.from('currencies').select('minor_digits').eq('code','TND').maybeSingle():null;
 const ready=!!result&&!result.error&&result.data?.minor_digits===3;
 const rows=[
 ['Operating mode',connected?(ready?'Connected · database reachable':'Connected · database not certified'):'Demo workspace','Live database reachability and TND precision checked on this page.'],
 ['Search and availability',connected?(ready?'Connected catalog':'Unavailable'):'Sample catalog','Published local inventory, filters and availability; booking engine checks dates again.'],
 ['Reservations and host workspace',connected?'Connected implementation':'Demo workflows','Requests and host decisions are recorded. No online payments are collected.'],
 ['External calendar integration',connected?'Import and export implemented':'Not connected','Manual file and supported URL imports, private subscription links.'],
 ['Scheduled calendar refresh',connected&&calendarJobsConfigured()?'Configured · execution not certified':'Disabled','Real provider feeds and scheduled runs must be verified before reliance.'],
 ['Property review','Human verification required','An administrative approval is not proof of ownership or licensing.'],
 ['Support','In-app inquiries','External email delivery is not certified.'],
 ['Payments and payouts','Disabled','No payment processing or subscription charges.'],
 ['Commercial readiness','Controlled pilot preparation','Real property checks, legal review and operational support required.']
 ];
 return <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 min-h-[70vh] space-y-6"><header className="space-y-2"><p className="text-xs uppercase tracking-widest font-semibold text-wh-coral">Platform transparency</p><h1 className="font-serif-display text-4xl font-bold text-wh-navy">WonderHost Feature Status</h1><p className="text-sm text-wh-muted">Implementation status is not a guarantee of commercial readiness or external service uptime.</p></header><div className="grid gap-3 sm:grid-cols-2">{rows.map(([name,status,detail])=><section key={name} className="rounded-2xl border border-wh-border p-5 space-y-2"><h2 className="text-sm font-semibold">{name}</h2><p className="text-base font-semibold text-wh-navy">{status}</p><p className="text-xs text-wh-muted leading-relaxed">{detail}</p></section>)}</div><Link href="/search" className="text-sm font-semibold underline">Return to Explore stays</Link></div>;
}
