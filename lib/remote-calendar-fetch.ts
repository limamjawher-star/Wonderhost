import { resolve4 } from 'node:dns/promises';
import { request } from 'node:https';
import { parseRemoteCalendarUrl,isPublicIPv4 } from './remote-calendar-policy';
import {MAX_ICAL_BYTES} from './ical-import';
/** DNS is resolved once and the actual TLS connection is pinned to that public IP.
 * No redirect handling, user-specified headers, compression or URL logging. */
export async function fetchRemoteCalendar(raw:string):Promise<string>{
 const url=parseRemoteCalendarUrl(raw);
 let timer:ReturnType<typeof setTimeout>|undefined;
 let addresses:string[];
 try{addresses=await Promise.race([resolve4(url.hostname),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Calendar DNS timeout')),3000);})]);}finally{clearTimeout(timer);}
 if(!addresses.length||addresses.some(a=>!isPublicIPv4(a)))throw Error('Calendar address rejected.');
 return new Promise((resolve,reject)=>{
  const req=request({hostname:addresses[0],port:443,servername:url.hostname,method:'GET',path:url.pathname+url.search,agent:false,rejectUnauthorized:true,headers:{Host:url.hostname,Accept:'text/calendar, text/plain;q=0.8','Accept-Encoding':'identity','User-Agent':'WonderHost-Calendar/1.0'}},res=>{
   if(res.statusCode!==200||(res.headers['content-encoding']&&res.headers['content-encoding']!=='identity')){res.resume();req.destroy(Error('Calendar provider did not return an uncompressed calendar.'));return;}
   if(Number(res.headers['content-length']??0)>MAX_ICAL_BYTES){req.destroy(Error('Calendar exceeds size limit.'));return;}
   const chunks:Buffer[]=[];let total=0;
   res.on('data',(chunk:Buffer)=>{total+=chunk.length;if(total>MAX_ICAL_BYTES){req.destroy(Error('Calendar exceeds size limit.'));return;}chunks.push(chunk);});
   res.on('end',()=>{try{resolve(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));}catch{reject(Error('Invalid calendar encoding.'));}});
   res.on('error',reject);
   res.on('aborted',()=>reject(Error('Incomplete calendar response.')));
  });
  const deadline=setTimeout(()=>req.destroy(Error('Calendar download timeout.')),7000);
  req.on('close',()=>clearTimeout(deadline));
  req.on('error',reject);req.end();
 });
}
