'use client';
import {useState} from 'react';
export function CalendarSubscription({propertyId}:{propertyId:string}){
 const [url,setUrl]=useState<string|null>(null);
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');
 async function manage(rotate:boolean){
  if(busy)return;setBusy(true);setStatus('');
  try{const response=await fetch('/api/calendar/subscription',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({propertyId,rotate})});
  if(!response.ok)throw Error('Calendar subscription unavailable');
  const result=await response.json();setUrl(result.url);setStatus(rotate?'New link created. Previous links no longer work.':'Subscription revoked.');
  }catch{setStatus('Unable to update the subscription.');}finally{setBusy(false);}
 }
 return <div className="rounded-xl border border-wh-border p-4 space-y-3"><h3 className="font-semibold text-sm">Calendar subscription</h3><p className="text-xs text-wh-muted">Generate a secret link to subscribe to unavailable dates in another calendar. External platforms decide how often to refresh. Only share it with trusted calendar services. Generating a new link revokes the previous one. External calendar import is not enabled.</p><div className="flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={()=>void manage(true)} className="rounded-full border px-4 py-2 text-xs font-semibold disabled:opacity-40">Generate / replace link</button><button type="button" disabled={busy} onClick={()=>void manage(false)} className="rounded-full border px-4 py-2 text-xs font-semibold disabled:opacity-40">Revoke link</button></div>{url&&<label className="block text-xs font-medium">Secret calendar link<input readOnly value={url} onFocus={e=>e.target.select()} className="block w-full border rounded-lg px-3 py-2 mt-1 text-xs"/></label>}{status&&<p role="status" className="text-xs text-wh-muted">{status}</p>}</div>;
}
