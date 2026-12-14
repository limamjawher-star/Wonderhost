import {NextResponse,type NextRequest} from 'next/server';
import {requireRole} from '@/lib/auth/guards';
import {getSupabaseServerClient} from '@/lib/supabase/server';
import {getEnvValidation} from '@/lib/env';
import {getTodayIsoInTimezone} from '@/lib/dates';
import {parseCalendarSnapshot,MAX_ICAL_BYTES} from '@/lib/ical-import';
import type {Json} from '@/types/database';
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 const env=getEnvValidation();
 if(request.headers.get('origin')!==new URL(env.supabase?.siteUrl??request.nextUrl.origin).origin)return NextResponse.json({error:'Forbidden origin'},{status:403,headers});
 const auth=await requireRole('host');if(!auth.ok)return NextResponse.json({error:auth.error},{status:auth.status,headers});
 const id=request.nextUrl.searchParams.get('propertyId')??'',action=request.nextUrl.searchParams.get('action');
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)||!['preview','apply','clear'].includes(action??''))return NextResponse.json({error:'Invalid import request'},{status:400,headers});
 const client=await getSupabaseServerClient();if(!client||!auth.data.hostProfileId)return NextResponse.json({error:'Host access required'},{status:403,headers});
 const [property,host]=await Promise.all([client.from('properties').select('id,timezone,status').eq('id',id).eq('host_id',auth.data.hostProfileId).maybeSingle(),client.from('host_profiles').select('hosting_suspended').eq('id',auth.data.hostProfileId).single()]);
 if(property.error||host.error)return NextResponse.json({error:'Calendar unavailable'},{status:503,headers});
 if(!property.data||host.data?.hosting_suspended||['archived','suspended'].includes(property.data.status))return NextResponse.json({error:'Host access required'},{status:403,headers});
 let ranges:ReturnType<typeof parseCalendarSnapshot>=[];
 if(action!=='clear'){
  const reader=request.body?.getReader();if(!reader)return NextResponse.json({error:'Calendar file required'},{status:400,headers});
  const decoder=new TextDecoder('utf-8',{fatal:true});let total=0,raw='';
  try{for(;;){const chunk=await reader.read();if(chunk.done)break;total+=chunk.value.byteLength;if(total>MAX_ICAL_BYTES){await reader.cancel();return NextResponse.json({error:'Calendar file exceeds 256 KB'},{status:413,headers});}raw+=decoder.decode(chunk.value,{stream:true});}raw+=decoder.decode();ranges=parseCalendarSnapshot(raw,getTodayIsoInTimezone(property.data.timezone));}catch(e){return NextResponse.json({error:e instanceof Error?e.message:'Invalid calendar'},{status:400,headers});}
 }
 if(action==='preview')return NextResponse.json({ranges},{headers});
 const result=await client.rpc('replace_calendar_snapshot',{p_id:id,p_ranges:ranges as Json,p_clear:action==='clear'});
 if(result.error)return NextResponse.json({error:'Import not applied. Check overlapping reservations or existing date-range blocks. Previous imports were retained.'},{status:409,headers});
 return NextResponse.json({nights:result.data},{headers});
}
