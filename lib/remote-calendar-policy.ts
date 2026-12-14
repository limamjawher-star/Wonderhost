/** Strict export URL policy. Do not widen to arbitrary hosts or follow redirects. */
export function parseRemoteCalendarUrl(raw:string):URL {
 if(typeof raw!=='string'||raw.length>2048||raw!==raw.trim())throw Error('Invalid calendar export URL.');
 let u:URL;try{u=new URL(raw);}catch{throw Error('Invalid calendar export URL.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port||u.hash)throw Error('Use a supported HTTPS calendar export URL.');
 const airbnb=u.hostname==='www.airbnb.com'&&/^\/calendar\/ical\/[0-9]{1,25}\.ics$/.test(u.pathname);
 const booking=u.hostname==='ical.booking.com'&&u.pathname==='/v1/export';
 const keys=airbnb?['s','locale']:booking?['key']:[];
 if(!keys.length||[...u.searchParams.keys()].some(k=>!keys.includes(k)))throw Error('Only Airbnb and Booking.com calendar export URLs are supported.');
 const secret=u.searchParams.get(airbnb?'s':'key');
 if(!secret||!/^[a-zA-Z0-9_-]{8,256}$/.test(secret)||u.searchParams.getAll(airbnb?'s':'key').length!==1)throw Error('A valid calendar export key is required.');
 if(u.searchParams.has('locale')&&!/^[a-zA-Z_-]{2,12}$/.test(u.searchParams.get('locale')!))throw Error('Invalid calendar locale.');
 return u;
}
export function isPublicIPv4(address:string):boolean {
 const parts=address.split('.');if(parts.length!==4||parts.some(s=>!/^\d{1,3}$/.test(s)||Number(s)>255))return false;
 const [a,b,c]=parts.map(Number);
 return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||b===0||b===88&&c===99))||(a===198&&(b===18||b===19||b===51&&c===100))||(a===203&&b===0&&c===113));
}
