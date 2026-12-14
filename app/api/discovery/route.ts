import { NextResponse,type NextRequest } from 'next/server';
import { getAppMode } from '@/lib/env';
import { getSupabaseServerClient } from '@/lib/supabase/server';
import { SupabaseMarketplaceRepository } from '@/lib/repositories/supabase-repository';
import { PROPERTY_CATEGORIES } from '@/config/platform';
import type { PropertyCategory } from '@/data/types';
export const dynamic='force-dynamic';
export async function GET(request:NextRequest){
 if(getAppMode()!=='connected')return NextResponse.json({error:'Connected catalog unavailable'},{status:503});
 const q=request.nextUrl.searchParams;
 const city=q.get('city')?.trim()||undefined;
 const category=q.get('category')||undefined;
 const rawGuests=q.get('guests');const guests=rawGuests===null?undefined:Number(rawGuests);
 const after=q.get('after')||undefined;
 if((city&&city.length>100)||(category&&!PROPERTY_CATEGORIES.some(c=>c.id===category))||(guests!==undefined&&(!Number.isInteger(guests)||guests<1||guests>100))||(after&&!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(after)))return NextResponse.json({error:'Invalid discovery query'},{status:400});
 const client=await getSupabaseServerClient();
 if(!client)return NextResponse.json({error:'Catalog unavailable'},{status:503});
 const result=await new SupabaseMarketplaceRepository(client).discoverPage({city,category:category as PropertyCategory|undefined,guests,after});
 if(!result.ok)return NextResponse.json({error:'Catalog unavailable',code:result.code},{status:503});
 const items=result.data.map(p=>({id:p.id,slug:p.slug,title:p.title,city:p.city,region:p.region,country:p.country,status:p.status,category:p.category,maxGuests:p.maxGuests,images:p.images,baseNightlyMinor:p.baseNightlyMinor,currencyCode:p.currencyCode,rating:p.rating,reviewCount:p.reviewCount}));
 return NextResponse.json({items,nextCursor:items.length===40?items.at(-1)?.id:null,sort:'id_asc'},{headers:{'Cache-Control':'private, no-store'}});
}
