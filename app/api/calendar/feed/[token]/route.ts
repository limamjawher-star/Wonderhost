import {NextResponse} from 'next/server';
import {getAppMode} from '@/lib/env';
import {getSupabaseServerClient} from '@/lib/supabase/server';
import {buildBusyCalendar} from '@/lib/ical-export';
export const dynamic='force-dynamic';
export async function GET(_request:Request,{params}:{params:Promise<{token:string}>}){
 const headers={'Cache-Control':'private, no-store','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
 const {token}=await params;
 if(getAppMode()!=='connected'||!/^[0-9a-f]{64}$/.test(token))return new NextResponse(null,{status:404,headers});
 const client=await getSupabaseServerClient();if(!client)return new NextResponse(null,{status:503,headers});
 const r=await client.rpc('read_calendar_subscription',{p_token:token});
 if(r.error)return new NextResponse(null,{status:503,headers});
 if(!r.data)return new NextResponse(null,{status:404,headers});
 const value=r.data as {calendarId:string;start:string;end:string;days:string[]};
 return new NextResponse(buildBusyCalendar(value.calendarId,value.days,value.start,value.end),{headers:{...headers,'Content-Type':'text/calendar; charset=utf-8','X-Content-Type-Options':'nosniff'}});
}
