import { NextResponse,type NextRequest } from 'next/server';
import { getAppMode } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { SupabaseMarketplaceRepository } from '@/lib/repositories/supabase-repository';
import { searchParamsToFilterState } from '@/lib/filters';
import { searchConnectedCatalog,MAX_DISCOVERY_CANDIDATES } from '@/lib/server-discovery';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 const headers={'Cache-Control':'private, no-store'};
 if(getAppMode()!=='connected')return NextResponse.json({error:'Connected catalog unavailable'},{status:503,headers});
 const params=request.nextUrl.searchParams,offset=Number(params.get('offset')??0);
 if(request.nextUrl.search.length>2048||!Number.isSafeInteger(offset)||offset<0||offset>MAX_DISCOVERY_CANDIDATES)return NextResponse.json({error:'Invalid search query'},{status:400,headers});
 const client=await getSupabaseServerClient();
 if(!client)return NextResponse.json({error:'Catalog unavailable'},{status:503,headers});
 const settings=await client.rpc('read_marketplace_settings',{});
 if(settings.error)return NextResponse.json({error:'Catalog unavailable'},{status:503,headers});
 try{
 const config=settings.data as {allow_instant_booking?:boolean}|null;
 const result=await searchConnectedCatalog(new SupabaseMarketplaceRepository(client),searchParamsToFilterState(params),config?.allow_instant_booking!==false,offset);
 return NextResponse.json(result,{headers});
 }catch{return NextResponse.json({error:'Search temporarily unavailable. Try a narrower search.'},{status:503,headers});}
}
