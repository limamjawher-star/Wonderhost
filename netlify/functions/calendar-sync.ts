import {createClient} from '@supabase/supabase-js';
import type {Database,Json} from '../../types/database';
import {calendarJobsConfigured,decryptCalendarUrl} from '../../lib/calendar-job-crypto';
import {fetchRemoteCalendar} from '../../lib/remote-calendar-fetch';
import {parseCalendarSnapshot} from '../../lib/ical-import';
import {getTodayIsoInTimezone} from '../../lib/dates';
// At most one job per invocation, six-hour cooldown, twelve pilot properties.
export const config={schedule:'*/30 * * * *'};
export default async function handler(){
 if(process.env.CONTEXT!=='production'||!calendarJobsConfigured()||process.env.NEXT_PUBLIC_APP_MODE!=='connected')return new Response(null,{status:204});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 if(!url||new URL(url).protocol!=='https:')return new Response(null,{status:503});
 const client=createClient<Database>(url,process.env.WH_CALENDAR_WORKER_KEY!,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(5000)})}});
 const claim=await client.rpc('claim_remote_calendar_job',{});
 if(claim.error)return new Response(null,{status:503});
 if(!claim.data)return new Response(null,{status:204});
 const job=claim.data as {propertyId:string;lease:string;ciphertext:string};
 let ranges:ReturnType<typeof parseCalendarSnapshot>=[],ok=false;
 try{const raw=await fetchRemoteCalendar(decryptCalendarUrl(job.ciphertext,job.propertyId));ranges=parseCalendarSnapshot(raw,getTodayIsoInTimezone('Africa/Tunis'));ok=true;}catch{/* Retain old availability on any failure. Never log credential or provider error. */}
 const finish=await client.rpc('finish_remote_calendar_job',{p_id:job.propertyId,p_lease:job.lease,p_ranges:ranges as Json,p_ok:ok});
 return new Response(null,{status:finish.error?503:204});
}
