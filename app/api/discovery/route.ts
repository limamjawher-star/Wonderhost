import { NextRequest, NextResponse } from 'next/server';
import { getAppMode } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { SupabaseMarketplaceRepository } from '@/lib/repositories/supabase-repository';
import { PROPERTY_CATEGORIES } from '@/config/platform';

export const dynamic='force-dynamic';
export async function GET(request:NextRequest) {
  const headers={'Cache-Control':'private, no-store'};
  const fail=(status:number,error:string)=>NextResponse.json({error},{status,headers});
  if(getAppMode()!=='connected')return fail(503,'Connected discovery unavailable');
  const p=request.nextUrl.searchParams;
  const city=p.get('city')?.trim()||undefined, category=p.get('category')||undefined, after=p.get('after')||undefined;
  const guests=p.has('guests')?Number(p.get('guests')):undefined;
  if((city && city.length>100)||(category && !PROPERTY_CATEGORIES.some(x=>x.id===category))||(after&&!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(after))||(guests!==undefined&&(!Number.isInteger(guests)||guests<1||guests>100)))return fail(400,'Invalid discovery query');
  const client=await getSupabaseServerClient();if(!client)return fail(503,'Connected discovery unavailable');
  const result=await new SupabaseMarketplaceRepository(client).discoverPage({city,category:PROPERTY_CATEGORIES.find(x=>x.id===category)?.id,guests,after});
  if(!result.ok)return fail(503,'Discovery temporarily unavailable');
  // Return only public published properties; no private account data.
  const items=result.data;
  return NextResponse.json({items,nextCursor:items.length===40?items.at(-1)?.id:null,sort:'id_asc'},{headers});
}
