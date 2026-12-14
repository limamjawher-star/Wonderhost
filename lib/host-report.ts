import type { CurrencyCode, Locale, Property, Reservation } from '@/data/types';
import { CURRENCIES } from '@/config/platform';
import { diffNights } from './dates';

export function monthWindow(month:string):{start:string;end:string;days:number}|null {
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))return null;
  const [year,m]=month.split('-').map(Number);
  if(year<2000 || year>2100)return null;
  const start=month+'-01';
  const end=new Date(Date.UTC(year,m,1)).toISOString().slice(0,10);
  return {start,end,days:diffNights(start,end)};
}
export function buildHostReport(hostId:string,properties:Property[],reservations:Reservation[],month:string){
  const window=monthWindow(month);
  if(!window)return null;
  const portfolio=properties.filter(p=>p.hostId===hostId && p.status!=='archived');
  const ids=new Set(portfolio.map(p=>p.id));
  const overlapping=reservations.filter(r=>r.hostId===hostId && ids.has(r.propertyId) && r.checkIn<window.end && r.checkOut>window.start);
  const active=overlapping.filter(r=>['accepted','confirmed','completed'].includes(r.status));
  const rows=portfolio.map(p=>{
    const records=active.filter(r=>r.propertyId===p.id);
    const nights=records.reduce((sum,r)=>sum+Math.max(0,diffNights(r.checkIn>window.start?r.checkIn:window.start,r.checkOut<window.end?r.checkOut:window.end)),0);
    return {propertyId:p.id,title:p.title,status:p.status,bookedNights:nights,calendarNights:window.days,occupancy:Math.min(100,Math.round(100*nights/window.days)),arrivals:records.filter(r=>r.checkIn>=window.start).length,departures:records.filter(r=>r.checkOut<window.end).length};
  });
  const byCurrency=new Map<CurrencyCode,{currency:CurrencyCode;arrivals:number;quoteMinor:number;nightCount:number;nightlySum:number}>();
  for(const r of active){
    const row=byCurrency.get(r.currencyCode) ?? {currency:r.currencyCode,arrivals:0,quoteMinor:0,nightCount:0,nightlySum:0};
    const n=Math.max(0,diffNights(r.checkIn>window.start?r.checkIn:window.start,r.checkOut<window.end?r.checkOut:window.end));
    if(r.checkIn>=window.start){row.arrivals++;row.quoteMinor+=r.totalMinor-r.taxesMinor-r.serviceFeeMinor;}
    row.nightCount+=n;row.nightlySum+=n*r.nightlyRateMinor;
    byCurrency.set(r.currencyCode,row);
  }
  const booked=rows.reduce((sum,r)=>sum+r.bookedNights,0);
  const capacity=rows.reduce((sum,r)=>sum+r.calendarNights,0);
  return {...window,rows,reservations:overlapping,booked,capacity,occupancy:capacity?Math.min(100,Math.round(100*booked/capacity)):0,currencies:Array.from(byCurrency.values()).map(r=>({...r,averageNightlyMinor:r.nightCount?Math.round(r.nightlySum/r.nightCount):0}))};
}
export function nativeAmount(minor:number,currency:CurrencyCode){
  const digits=CURRENCIES[currency].minorDigits;
  return (minor/10**digits).toFixed(digits);
}
export function nativeMoney(minor:number,currency:CurrencyCode,locale:Locale='en'){
  const formatLocale=locale==='fr'?'fr-TN':locale==='ar'?'ar-TN':'en';
  return new Intl.NumberFormat(formatLocale,{style:'currency',currency,minimumFractionDigits:CURRENCIES[currency].minorDigits,maximumFractionDigits:CURRENCIES[currency].minorDigits}).format(Number(nativeAmount(minor,currency)));
}
// Quote every field and neutralize spreadsheet formula injection from user-controlled text.
export function safeCsv(rows:(string|number)[][]):string {
  return rows.map(row=>row.map(value=>{
    const raw=String(value);
    const safe=typeof value==='string' && /^[\s\u0000-\u001f]*[=+\-@]/.test(raw)?"'"+raw:raw;
    return '"'+safe.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n')+'\r\n';
}
export function reservationCsv(rows:Reservation[]):string{
  return safeCsv([['Reservation ID','Property','Status','Check-in','Check-out','Guests','Currency','Quote total (major units)','Tax (major units)','Service fee (major units)'],...rows.map(r=>[r.id,r.propertyTitle,r.status,r.checkIn,r.checkOut,r.adults+r.children+r.infants,r.currencyCode,nativeAmount(r.totalMinor,r.currencyCode),nativeAmount(r.taxesMinor,r.currencyCode),nativeAmount(r.serviceFeeMinor,r.currencyCode)])]);
}
export function downloadCsv(filename:string,contents:string){
  const url=URL.createObjectURL(new Blob(['\uFEFF',contents],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download=filename;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
