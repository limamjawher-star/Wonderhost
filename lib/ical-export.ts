import { parseIsoDateUtc } from './dates';
export function nextDate(iso:string,days=1):string {
 const parsed=parseIsoDateUtc(iso);
 if(!parsed)throw new Error('Invalid date');
 return new Date(parsed.getTime()+days*86400000).toISOString().slice(0,10);
}
export function buildBusyCalendar(propertyId:string,days:readonly string[],start:string,end:string,now=new Date()):string {
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(propertyId))throw Error('Invalid property identifier');
 const dates=[...new Set(days.filter(d=>parseIsoDateUtc(d)&&d>=start&&d<end))].sort();
 const ranges:{start:string;end:string}[]=[];
 for(const d of dates){const last=ranges.at(-1);if(last&&last.end===d)last.end=nextDate(d);else ranges.push({start:d,end:nextDate(d)});}
 const stamp=now.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}Z$/,'Z');
 const compact=(d:string)=>d.replaceAll('-','');
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//WonderHost//Availability export//EN','CALSCALE:GREGORIAN',...ranges.flatMap(r=>['BEGIN:VEVENT','UID:'+propertyId+'-'+compact(r.start)+'@wonderhost','DTSTAMP:'+stamp,'DTSTART;VALUE=DATE:'+compact(r.start),'DTEND;VALUE=DATE:'+compact(r.end),'SUMMARY:Unavailable','TRANSP:OPAQUE','END:VEVENT']),'END:VCALENDAR',''].join('\r\n');
}
