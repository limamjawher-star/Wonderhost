// Safe, anonymous production regression probes. No credentials, real property IDs or writes.
import assert from 'node:assert/strict';
const base='https://wonderhost.netlify.app';
const id='00000000-0000-4000-8000-000000000000';
async function probe(path,status,init={},noStore=false){
 const response=await fetch(base+path,{...init,redirect:'manual',signal:AbortSignal.timeout(15000)});
 assert.equal(response.status,status,path);
 if(noStore)assert.match(response.headers.get('cache-control')??'',/no-store/i,path+' cache policy');
 return response;
}
const health=await probe('/api/health',200,{},true);
const info=await health.json();
assert.equal(info.mode,'connected');
assert.equal(info.pilotRequestOnly,true);
assert.equal(info.paymentsActive,false);
assert.equal(info.tndMinorDigits,3);
const sameOrigin={Origin:base,'Content-Type':'application/json'};
await probe('/api/reservations',401,{},true);
await probe('/api/reservations',401,{method:'POST',headers:sameOrigin,body:'{}'},true);
await probe('/api/admin/listings/'+id,401,{method:'PATCH',headers:sameOrigin,body:'{}'},true);
await probe('/api/calendar/export?propertyId='+id,401,{},true);
const calendarPaths=[
 '/api/calendar/subscription',
 '/api/calendar/import?action=preview&propertyId='+id,
 '/api/calendar/remote?propertyId='+id,
 '/api/calendar/scheduled?action=status&propertyId='+id
];
for(const path of calendarPaths){
 await probe(path,403,{method:'POST',headers:{Origin:'https://example.invalid','Content-Type':'text/plain'},body:''},true);
 await probe(path,401,{method:'POST',headers:{Origin:base,'Content-Type':'text/plain'},body:''},true);
}
const feed=await probe('/api/calendar/feed/invalid-token',404,{},true);
assert.match(feed.headers.get('x-robots-tag')??'',/noindex/i);
await probe('/api/calendar/feed/'+'0'.repeat(64),404,{},true);
await probe('/api/media/property?path='+encodeURIComponent('../invalid'),404,{},true);
await probe('/api/discovery/search?offset=-1',400,{},true);
const catalog=await probe('/api/discovery/search?offset=0',200,{},true);
const data=await catalog.json();
assert.ok(Array.isArray(data.items));
for(const p of data.items){
 assert.equal(p.country,'Tunisia');
 assert.equal(p.status,'published');
 assert.equal(p.isDemo,false);
 for(const key of ['photoPaths','rejectionReason','moderationNote','guestEmail','email'])assert.ok(!(key in p),'Private field: '+key);
}
console.log('PASS: hosted anonymous access, cross-origin calendar denial, private caching, invalid media/feed and public catalog projection');
