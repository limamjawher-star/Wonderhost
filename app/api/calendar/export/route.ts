import { NextResponse,type NextRequest } from 'next/server';
import { requireRole } from '@/lib/auth/guards';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { readOrderedPages } from '@/lib/repositories/supabase-repository';
import { buildBusyCalendar,nextDate } from '@/lib/ical-export';
import { eachNight,getTodayIsoInTimezone } from '@/lib/dates';
export const dynamic='force-dynamic';
const privateHeaders={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function GET(request:NextRequest){
 const auth=await requireRole('host');
 if(!auth.ok)return NextResponse.json({error:auth.error},{status:auth.status,headers:privateHeaders});
 const propertyId=request.nextUrl.searchParams.get('propertyId')??'';
 if(!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(propertyId))return NextResponse.json({error:'Invalid property ID'},{status:400,headers:privateHeaders});
 const client=await getSupabaseServerClient();
 if(!client||!auth.data.hostProfileId)return NextResponse.json({error:'Host access required'},{status:403,headers:privateHeaders});
 const [property,host]=await Promise.all([client.from('properties').select('id,timezone').eq('id',propertyId).eq('host_id',auth.data.hostProfileId).maybeSingle(),client.from('host_profiles').select('hosting_suspended').eq('id',auth.data.hostProfileId).single()]);
 if(property.error||host.error)return NextResponse.json({error:'Calendar unavailable'},{status:503,headers:privateHeaders});
 if(!property.data||host.data?.hosting_suspended)return NextResponse.json({error:'Host access required'},{status:403,headers:privateHeaders});
 const start=getTodayIsoInTimezone(property.data.timezone),end=nextDate(start,365);
 const [blocks,bookings,ranges]=await Promise.all([
 readOrderedPages((from,to)=>client.from('property_availability').select('stay_date').eq('property_id',propertyId).eq('is_available',false).gte('stay_date',start).lt('stay_date',end).order('stay_date').range(from,to)),
 readOrderedPages((from,to)=>client.from('reservations').select('check_in,check_out').eq('property_id',propertyId).eq('host_id',auth.data.hostProfileId!).in('status',['accepted','confirmed','completed']).lt('check_in',end).gt('check_out',start).order('id').range(from,to)),
 client.rpc('read_host_calendar_ranges',{p_id:propertyId})
 ]);
 if(blocks.error||bookings.error||ranges.error)return NextResponse.json({error:'Calendar unavailable'},{status:503,headers:privateHeaders});
 const days=[...(blocks.data??[]).map(b=>b.stay_date),...(ranges.data??[]).flatMap(b=>eachNight(b.start_date>start?b.start_date:start,b.end_date<end?b.end_date:end)),...(bookings.data??[]).flatMap(b=>eachNight(b.check_in>start?b.check_in:start,b.check_out<end?b.check_out:end))];
 return new NextResponse(buildBusyCalendar(propertyId,days,start,end),{headers:{'Content-Type':'text/calendar; charset=utf-8','Content-Disposition':'attachment; filename="wonderhost-availability.ics"','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
}
