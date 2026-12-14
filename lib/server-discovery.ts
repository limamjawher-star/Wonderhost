import type { Property,BlockedDate } from '@/data/types';
import { filterProperties,sortProperties,type FilterState } from '@/lib/filters';
import { diffNights,getTodayIsoInTimezone } from '@/lib/dates';
import { nextDate } from '@/lib/ical-export';
import type { SupabaseMarketplaceRepository } from '@/lib/repositories/supabase-repository';
export const MAX_DISCOVERY_CANDIDATES=1000;
export const DISCOVERY_PAGE_SIZE=12;
export function validateDiscoveryDates(filters:FilterState,today=getTodayIsoInTimezone('Africa/Tunis')):boolean {
 if(!filters.checkIn&&!filters.checkOut)return true;
 if(!filters.checkIn||!filters.checkOut)return true; // partial date selection is not a stay range
 const nights=diffNights(filters.checkIn,filters.checkOut);
 return nights>0&&nights<=365&&filters.checkIn>=today&&filters.checkOut<=nextDate(today,365);
}
export function rankDiscovery(properties:Property[],filters:FilterState,calendar:BlockedDate[],instant:boolean):Property[]{
 // Stable ties across pages, with the same filter and ranking implementation as demo.
 const stable=[...properties].sort((a,b)=>b.createdAt.localeCompare(a.createdAt)||a.id.localeCompare(b.id));
 return sortProperties(filterProperties(instant?stable:stable.map(p=>({...p,instantBook:false})),filters,calendar,[]),filters.sort);
}
export async function searchConnectedCatalog(repo:SupabaseMarketplaceRepository,filters:FilterState,instant:boolean,offset:number){
 if(!validateDiscoveryDates(filters))return {items:[],total:0,nextOffset:null};
 const candidates:Property[]=[];
 let after:string|undefined;
 for(;;){
  const page=await repo.discoverPage({category:filters.category==='all'?undefined:filters.category,guests:Math.max(1,filters.adults+filters.children,filters.minGuests),after});
  if(!page.ok)throw Error(page.code);
  candidates.push(...page.data);
  if(candidates.length>MAX_DISCOVERY_CANDIDATES)throw Error('DISCOVERY_CANDIDATE_LIMIT');
  if(page.data.length<40)break;
  after=page.data.at(-1)?.id;
  if(!after)throw Error('DISCOVERY_CURSOR_MISSING');
 }
 let calendar:BlockedDate[]=[];
 if(filters.checkIn&&filters.checkOut&&candidates.length){
  const result=await repo.readCalendar(candidates);
  if(!result.ok)throw Error(result.code);
  calendar=result.data;
 }
 const matched=rankDiscovery(candidates,filters,calendar,instant);
 const items=matched.slice(offset,offset+DISCOVERY_PAGE_SIZE).map(p=>{
  // Explicit public projection: omit private media storage paths and moderation fields.
  const {photoPaths,rejectionReason,moderationNote,...publicProperty}=p;
  void photoPaths;void rejectionReason;void moderationNote;
  return publicProperty;
 });
 return {items,total:matched.length,nextOffset:offset+items.length<matched.length?offset+items.length:null};
}
