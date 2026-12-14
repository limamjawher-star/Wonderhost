import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {parseRemoteCalendarUrl} from './remote-calendar-policy';
function getKey(raw:string|undefined){if(!raw||!/^[0-9a-f]{64}$/i.test(raw))throw Error('Calendar encryption not configured');return Buffer.from(raw,'hex');}
export function calendarJobsConfigured(){return process.env.WH_CALENDAR_SYNC_ENABLED==='true'&&/^[0-9a-f]{64}$/i.test(process.env.WH_CALENDAR_ENCRYPTION_KEY??'')&&Boolean(process.env.WH_CALENDAR_WORKER_KEY);}
export function encryptCalendarUrl(url:string,id:string,key:string|undefined=process.env.WH_CALENDAR_ENCRYPTION_KEY){
 const parsed=parseRemoteCalendarUrl(url),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',getKey(key),iv);
 cipher.setAAD(Buffer.from('wonderhost-calendar-v1:'+id));
 const encrypted=Buffer.concat([cipher.update(parsed.toString(),'utf8'),cipher.final()]);
 return ['v1',iv.toString('base64url'),cipher.getAuthTag().toString('base64url'),encrypted.toString('base64url')].join('.');
}
export function decryptCalendarUrl(blob:string,id:string,key:string|undefined=process.env.WH_CALENDAR_ENCRYPTION_KEY){
 if(blob.length>4096)throw Error('Invalid encrypted calendar');
 const [version,iv,tag,encrypted,...rest]=blob.split('.');
 if(version!=='v1'||!iv||!tag||!encrypted||rest.length)throw Error('Invalid encrypted calendar');
 const decipher=createDecipheriv('aes-256-gcm',getKey(key),Buffer.from(iv,'base64url'));
 decipher.setAAD(Buffer.from('wonderhost-calendar-v1:'+id));decipher.setAuthTag(Buffer.from(tag,'base64url'));
 return parseRemoteCalendarUrl(Buffer.concat([decipher.update(Buffer.from(encrypted,'base64url')),decipher.final()]).toString('utf8')).toString();
}
