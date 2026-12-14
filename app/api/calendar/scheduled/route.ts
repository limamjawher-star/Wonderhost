import {NextResponse,type NextRequest} from 'next/server';
import {requireRole} from '@/lib/auth/guards';
import {getSupabaseServerClient} from '@/lib/supabase/server';
import {getEnvValidation} from '@/lib/env';
import {calendarJobsConfigured,encryptCalendarUrl} from '@/lib/calendar-job-crypto';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'},env=getEnvValidation();
 if(request.headers.get('origin')!==new URL(env.supabase?.siteUrl??request.nextUrl.origin).origin)return NextResponse.json({error:'Forbidden origin'},{status:403,headers});
 const auth=await requireRole('host');if(!auth.ok)return NextResponse.json({error:auth.error},{status:auth.status,headers});
 const id=request.nextUrl.searchParams.get('propertyId')??'',action=request.nextUrl.searchParams.get('action')??'';
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(id)||!['status','enable','disable'].includes(action))return NextResponse.json({error:'Invalid calendar request'},{status:400,headers});
 if(action==='enable'&&!calendarJobsConfigured())return NextResponse.json({error:'Scheduled calendar sync is not configured'},{status:503,headers});
 const client=await getSupabaseServerClient();if(!client)return NextResponse.json({error:'Calendar unavailable'},{status:503,headers});
 let ciphertext='';
 if(action==='enable'){
  const reader=request.body?.getReader();if(!reader)return NextResponse.json({error:'Calendar URL required'},{status:400,headers});
  let bytes=0,raw='';const decoder=new TextDecoder('utf-8',{fatal:true});
  try{for(;;){const c=await reader.read();if(c.done)break;bytes+=c.value.byteLength;if(bytes>2048){await reader.cancel();throw Error('Oversize');}raw+=decoder.decode(c.value,{stream:true});}raw+=decoder.decode();ciphertext=encryptCalendarUrl(raw,id);}
  catch{return NextResponse.json({error:'Invalid supported calendar URL'},{status:400,headers});}
 }
 const result=await client.rpc('manage_remote_calendar_job',{p_id:id,p_ciphertext:ciphertext,p_action:action});
 if(result.error)return NextResponse.json({error:'Calendar schedule unavailable or pilot capacity reached'},{status:409,headers});
 return NextResponse.json({configured:calendarJobsConfigured(),job:result.data},{headers});
}
