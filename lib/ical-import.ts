import { parseIsoDateUtc,eachNight } from './dates';
import { nextDate } from './ical-export';
export const MAX_ICAL_BYTES=256*1024;
export type ImportRange={start:string;end:string};
/** Deliberately accepts only non-recurring all-day busy events. No URLs or personal event fields are persisted. */
export function parseCalendarSnapshot(raw:string,today:string):ImportRange[]{
 if(new TextEncoder().encode(raw).length>MAX_ICAL_BYTES)throw Error('Calendar file exceeds 256 KB.');
 if(!parseIsoDateUtc(today))throw Error('Invalid calendar horizon.');
 const lines=raw.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').replace(/\r/g,'\n').replace(/\n[ \t]/g,'').split('\n').filter(l=>l.trim()!=='');
 if(lines[0]?.toUpperCase()!=='BEGIN:VCALENDAR'||lines.at(-1)?.toUpperCase()!=='END:VCALENDAR')throw Error('Invalid iCalendar file.');
 const until=nextDate(today,365),days=new Set<string>();
 let event:Map<string,string>|null=null,count=0,alarm=false;
 const parseDate=(value:string)=>{if(!/^\d{8}$/.test(value))throw Error('Only all-day date events are supported.');const iso=value.slice(0,4)+'-'+value.slice(4,6)+'-'+value.slice(6);if(!parseIsoDateUtc(iso))throw Error('Invalid event date.');return iso;};
 for(const line of lines.slice(1,-1)){
  const colon=line.indexOf(':');if(colon<1)throw Error('Invalid calendar line.');
  const key=line.slice(0,colon).toUpperCase(),value=line.slice(colon+1),name=key.split(';')[0];
  if(key==='BEGIN'&&value.toUpperCase()==='VEVENT'){if(event||++count>1000)throw Error('Invalid or oversized calendar.');event=new Map();continue;}
  if(!event)continue;
  if(key==='BEGIN'&&value.toUpperCase()==='VALARM'){alarm=true;continue;}
  if(key==='END'&&value.toUpperCase()==='VALARM'){alarm=false;continue;}
  if(alarm)continue;
  if(key==='END'&&value.toUpperCase()==='VEVENT'){
   if(event.get('STATUS')!=='CANCELLED'&&event.get('TRANSP')!=='TRANSPARENT'){
    if(!event.has('DTSTART')||!event.has('DTEND'))throw Error('All-day events must include start and exclusive end dates.');
    const start=parseDate(event.get('DTSTART')!),end=parseDate(event.get('DTEND')!);
    if(end<=start)throw Error('Invalid event date range.');
    if(start<until&&end>today)for(const day of eachNight(start<today?today:start,end>until?until:end))days.add(day);
   }event=null;continue;
  }
  if(['RRULE','RDATE','EXDATE','RECURRENCE-ID','DURATION','EXRULE'].includes(name))throw Error('Recurring events or durations are not supported. Export individual all-day date ranges.');
  if(name==='BEGIN'||name==='END')throw Error('Unsupported nested event.');
  if(['DTSTART','DTEND','STATUS','TRANSP'].includes(name)){
   if(event.has(name))throw Error('Duplicate event field.');
   if((name==='DTSTART'||name==='DTEND')&&key!==name&&key!==name+';VALUE=DATE')throw Error('Only all-day date events are supported.');
   event.set(name,value.toUpperCase());
  }
 }
 if(event||alarm)throw Error('Incomplete calendar event.');
 if(!days.size)throw Error('No unavailable nights in the next 365 days. Clear existing imports explicitly instead.');
 const result:ImportRange[]=[];
 for(const day of [...days].sort()){const previous=result.at(-1);if(previous?.end===day)previous.end=nextDate(day);else result.push({start:day,end:nextDate(day)});}
 return result;
}
