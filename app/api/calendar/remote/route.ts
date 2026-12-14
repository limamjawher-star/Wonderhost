import {NextResponse,type NextRequest} from 'next/server';
import {requireRole} from '@/lib/auth/guards';
import {getSupabaseServerClient} from '@/lib/supabase/server';
import {getEnvValidation} from '@/lib/env';
import {getTodayIsoInTimezone,eachNight} from '@/lib/dates';
import {buildBusyCalendar,nextDate} from '@/lib/ical-export';
import {parseCalendarSnapshot} from '@/lib/ical-import';
import {parseRemoteCalendarUrl} from '@/lib/remote-calendar-policy';
import {fetchRemoteCalendar} from '@/lib/remote-calendar-fetch';
export const runtime='nodejs';
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 const env=getEnvValidation();
 if(request.headers.get('origin')!==new URL(env.supabase?.siteUrl??request.nextUrl.origin).origin)return NextResponse.json({error:'Forbidden origin'},{status:403,headers});
 const auth=await requireRole('host');if(!auth.ok)return NextResponse.json({error:auth.error},{status:auth.status,headers});
 const id=request.nextUrl.searchParams.get('propertyId')??'';
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id))return NextResponse.json({error:'Invalid property'},{status:400,headers});
 const client=await getSupabaseServerClient();if(!client||!auth.data.hostProfileId)return NextResponse.json({error:'Host access required'},{status:403,headers});
 const [property,host]=await Promise.all([client.from('properties').select('id,timezone,status').eq('id',id).eq('host_id',auth.data.hostProfileId).maybeSingle(),client.from('host_profiles').select('hosting_suspended').eq('id',auth.data.hostProfileId).single()]);
 if(property.error||host.error)return NextResponse.json({error:'Calendar unavailable'},{status:503,headers});
 if(!property.data||host.data?.hosting_suspended||['archived','suspended'].includes(property.data.status))return NextResponse.json({error:'Host access required'},{status:403,headers});
 // Bound request bodies before parsing, including requests without Content-Length.
 const reader=request.body?.getReader();if(!reader)return NextResponse.json({error:'Calendar URL required'},{status:400,headers});
 let bytes=0;const decoder=new TextDecoder('utf-8',{fatal:true});let raw='';
 try{for(;;){const c=await reader.read();if(c.done)break;bytes+=c.value.byteLength;if(bytes>2048){await reader.cancel();return NextResponse.json({error:'Calendar URL too long'},{status:413,headers});}raw+=decoder.decode(c.value,{stream:true});}raw+=decoder.decode();parseRemoteCalendarUrl(raw);}
 catch{return NextResponse.json({error:'Only supported Airbnb or Booking.com HTTPS calendar export links are accepted.'},{status:400,headers});}
 try{
  const today=getTodayIsoInTimezone(property.data.timezone);
  const ranges=parseCalendarSnapshot(await fetchRemoteCalendar(raw),today);
  // Return only sanitized date ranges and a generated snapshot. Never echo or persist provider URLs or event metadata.
  const calendar=buildBusyCalendar(id,ranges.flatMap(r=>eachNight(r.start,r.end)),today,nextDate(today,365));
  return NextResponse.json({ranges,calendar},{headers});
 }catch{return NextResponse.json({error:'Unable to retrieve a supported all-day calendar. Existing availability has not changed.'},{status:422,headers});}
}
