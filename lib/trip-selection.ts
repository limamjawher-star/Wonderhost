import {diffNights,MAX_STAY_NIGHTS,parseIsoDateUtc} from './dates';

export type TripSelection={checkIn:string;checkOut:string;adults:number;children:number;infants:number};
type QueryValue=string|string[]|undefined;
const first=(value:QueryValue)=>typeof value==='string'?value:'';
export function parseTripSelection(query:Record<string,QueryValue>):TripSelection{
 const count=(key:string,min:number,max:number,fallback:number)=>{
   const raw=first(query[key]);const n=Number(raw);
   return /^\d{1,3}$/.test(raw) && Number.isSafeInteger(n) && n>=min && n<=max?n:fallback;
 };
 const checkIn=first(query.checkIn);const checkOut=first(query.checkOut);
 const nights=diffNights(checkIn,checkOut);
 const valid=!!parseIsoDateUtc(checkIn)&&!!parseIsoDateUtc(checkOut)&&nights>0&&nights<=MAX_STAY_NIGHTS;
 return {checkIn:valid?checkIn:'',checkOut:valid?checkOut:'',adults:count('adults',1,100,2),children:count('children',0,100,0),infants:count('infants',0,4,0)};
}
export function stayHref(slug:string,selection?:TripSelection){
 const path='/stays/'+encodeURIComponent(slug);
 if(!selection)return path;
 const clean=parseTripSelection({checkIn:selection.checkIn,checkOut:selection.checkOut,adults:String(selection.adults),children:String(selection.children),infants:String(selection.infants)});
 const params=new URLSearchParams();
 if(clean.checkIn&&clean.checkOut){params.set('checkIn',clean.checkIn);params.set('checkOut',clean.checkOut);}
 params.set('adults',String(clean.adults));params.set('children',String(clean.children));params.set('infants',String(clean.infants));
 return path+'?'+params.toString();
}
