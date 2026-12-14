'use client';

import { useEffect, useRef, useState } from 'react';
import { COMPARISON_LABELS } from '@/i18n/dictionaries';
import Link from 'next/link';
import { X, Check } from 'lucide-react';
import type { Property } from '@/data/types';
import { useApp } from '@/i18n/context';
import { AMENITIES } from '@/config/platform';
import { calculateStayQuote, getEffectiveNightlyMinor } from '@/lib/pricing';
import { nativeMoney } from '@/lib/host-report';
import { StayImage } from './StayImage';
import {stayHref,type TripSelection} from '@/lib/trip-selection';

export function useStayComparison(properties:Property[]){
 const {locale}=useApp();
 const [ids,setIds]=useState<string[]>([]);
 const [open,setOpen]=useState(false);
 const selected=ids.map(id=>properties.find(p=>p.id===id && p.status==='published')).filter((p):p is Property=>!!p);
 const copy=COMPARISON_LABELS[locale];
 function toggle(id:string){
  setIds(prev=>{
   const valid=prev.filter(x=>properties.some(p=>p.id===x && p.status==='published'));
   if(valid.includes(id))return valid.filter(x=>x!==id);
   return valid.length<3 && properties.some(p=>p.id===id && p.status==='published')?[...valid,id]:valid;
  });
 }
 function control(id:string){
  const active=selected.some(p=>p.id===id);
  return {selected:active,disabled:!active && selected.length>=3,label:copy.add,removeLabel:copy.remove,onToggle:()=>toggle(id)};
 }
 return {selected,open,setOpen,copy,control,remove:toggle,clear:()=>{setIds([]);setOpen(false);}};
}

type Comparison=ReturnType<typeof useStayComparison>;
export function StayComparison({comparison,dates}:{comparison:Comparison;dates?:TripSelection}){
 const {t,locale,blockedDates,reservations}=useApp();
 const {selected,copy,open,setOpen,remove,clear}=comparison;
 const tableRef=useRef<HTMLDivElement>(null);
 const toggleRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{if(open && selected.length>=2)tableRef.current?.focus();},[open,selected.length]);
 if(!selected.length)return null;
 const hasDates=!!(dates?.checkIn && dates?.checkOut);
 const amenities=AMENITIES.filter(a=>selected.some(p=>p.amenities.includes(a.id)));
 const rows=[
  {label:copy.night,value:(p:Property)=>nativeMoney(getEffectiveNightlyMinor(p),p.currencyCode,locale)},
  ...(hasDates?[{label:copy.total,value:(p:Property)=>{const q=calculateStayQuote({property:p,...dates!,blockedDates,reservations});return q.ok?nativeMoney(q.quote.totalMinor,q.quote.currencyCode,locale):copy.unavailable;}}]:[]),
  {label:copy.guests,value:(p:Property)=>p.maxGuests},
  {label:copy.rooms,value:(p:Property)=>p.bedrooms},
  {label:copy.baths,value:(p:Property)=>p.bathrooms},
  {label:copy.rating,value:(p:Property)=>p.reviewCount?p.rating.toFixed(2)+' ('+p.reviewCount+')':copy.none},
  {label:copy.min,value:(p:Property)=>p.minStayNights},
  {label:copy.policy,value:(p:Property)=>copy[p.cancellationPolicy]}
 ];
 return <section aria-label={copy.compare} className={`mb-6 rounded-2xl border border-wh-border bg-wh-white p-4 space-y-4 ${open ? "" : "sticky top-20 z-20 shadow-sm"}`}>
  <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-serif-display text-2xl font-semibold text-wh-navy">{copy.compare} ({selected.length}/3)</h2><p className="text-xs text-wh-muted">{copy.limit}</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={clear} className="text-xs underline underline-offset-4 px-3 py-2">{copy.clear}</button><button type="button" disabled={selected.length<2} ref={toggleRef} aria-expanded={open} onClick={()=>{setOpen(!open);if(open)toggleRef.current?.focus();}} className="rounded-full bg-wh-navy text-wh-white px-4 py-2 text-xs font-semibold disabled:opacity-40">{copy.compare}</button></div></div>
  <div className="flex flex-wrap gap-2">{selected.map(p=><button type="button" key={p.id} aria-label={copy.remove+': '+p.title} onClick={()=>remove(p.id)} className="max-w-full inline-flex items-center gap-2 border border-wh-border rounded-full px-3 py-1.5 text-xs"><span className="truncate">{p.title}</span><X className="w-3 h-3 shrink-0"/></button>)}</div>
  {open && selected.length>=2 && <><div ref={tableRef} tabIndex={-1} aria-label={copy.compare} onKeyDown={event=>{if(event.key==="Escape"){setOpen(false);toggleRef.current?.focus();}}} className="overflow-x-auto focus-visible:outline focus-visible:outline-2"><table className="w-full text-start text-sm border-collapse"><thead><tr><th scope="col" className="p-2 min-w-28"></th>{selected.map(p=><th scope="col" key={p.id} className="p-2 min-w-40 align-top text-start"><StayImage src={p.images[0]??''} alt={p.title} category={p.category} aspectClass="aspect-[4/3]" className="rounded-xl"/><Link className="block mt-2 font-semibold text-wh-navy" href={stayHref(p.slug,dates)}>{p.title}</Link><span className="text-xs font-normal text-wh-muted">{p.city}, {p.country}</span></th>)}</tr></thead><tbody>{rows.map(r=><tr key={r.label} className="border-t border-wh-border"><th scope="row" className="p-3 text-xs text-wh-muted text-start font-medium">{r.label}</th>{selected.map(p=><td className="p-3 text-xs font-semibold" key={p.id}>{r.value(p)}</td>)}</tr>)}{amenities.map(a=><tr key={a.id} className="border-t border-wh-border"><th scope="row" className="p-3 text-xs text-wh-muted text-start font-medium">{t(a.labelKey as never)}</th>{selected.map(p=><td className="p-3" key={p.id}>{p.amenities.includes(a.id)?<Check aria-label="Yes" className="w-4 h-4 text-wh-success"/>:<span>—</span>}</td>)}</tr>)}<tr className="border-t border-wh-border"><td></td>{selected.map(p=><td className="p-3" key={p.id}><Link href={stayHref(p.slug,dates)} className="inline-flex rounded-full bg-wh-navy text-wh-white text-xs font-semibold px-3 py-2">{copy.open}</Link></td>)}</tr></tbody></table></div><p className="text-xs text-wh-muted">{copy.note}</p></>}
 </section>;
}
