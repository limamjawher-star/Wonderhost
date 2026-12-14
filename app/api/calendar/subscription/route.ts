import {NextResponse,type NextRequest} from 'next/server';
import {requireRole} from '@/lib/auth/guards';
import {getSupabaseServerClient} from '@/lib/supabase/server';
import {getEnvValidation} from '@/lib/env';
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 const env=getEnvValidation();
 // Browser cookie-authenticated mutation: reject foreign origins.
 if(request.headers.get('origin')!==new URL(env.supabase?.siteUrl??request.nextUrl.origin).origin)return NextResponse.json({error:'Forbidden origin'},{status:403,headers});
 const auth=await requireRole('host');if(!auth.ok)return NextResponse.json({error:auth.error},{status:auth.status,headers});
 const body=await request.json().catch(()=>null);
 if(!body||typeof body.propertyId!=='string'||!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(body.propertyId)||typeof body.rotate!=='boolean')return NextResponse.json({error:'Invalid request'},{status:400,headers});
 const client=await getSupabaseServerClient();if(!client)return NextResponse.json({error:'Calendar unavailable'},{status:503,headers});
 const result=await client.rpc('manage_calendar_subscription',{p_id:body.propertyId,p_rotate:body.rotate});
 if(result.error)return NextResponse.json({error:'Calendar subscription unavailable'},{status:403,headers});
 return NextResponse.json({url:result.data?new URL('/api/calendar/feed/'+result.data,env.supabase?.siteUrl??request.nextUrl.origin).toString():null},{headers});
}
