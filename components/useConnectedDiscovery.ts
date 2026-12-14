'use client';
import {useEffect,useState,useCallback,useRef} from 'react';
import type {Property} from '@/data/types';
type Page={items:Property[];total:number;nextOffset:number|null};
type State=Page&{key:string;loading:boolean;error:string|null};
const empty=(key:string):State=>({key,items:[],total:0,nextOffset:null,loading:true,error:null});
async function page(key:string,offset:number,signal:AbortSignal):Promise<Page>{
 const params=new URLSearchParams(key);params.set('offset',String(offset));
 const response=await fetch('/api/discovery/search?'+params,{signal,cache:'no-store'});
 if(!response.ok)throw Error('Search temporarily unavailable. Please retry or narrow your search.');
 return response.json();
}
export function useConnectedDiscovery(enabled:boolean,key:string){
 const [state,setState]=useState<State>(()=>empty(key));
 const [revision,setRevision]=useState(0);
 const active=useRef<AbortController|null>(null);
 useEffect(()=>{
  if(!enabled)return;
  const controller=new AbortController();active.current=controller;
  const timer=setTimeout(()=>{setState(empty(key));void page(key,0,controller.signal).then(p=>{if(!controller.signal.aborted)setState({...p,key,loading:false,error:null});}).catch(e=>{if(!controller.signal.aborted)setState({...empty(key),loading:false,error:e instanceof Error?e.message:'Search unavailable'});});},120);
  return()=>{clearTimeout(timer);controller.abort();if(active.current!==controller)active.current?.abort();};
 },[enabled,key,revision]);
 const current=state.key===key?state:empty(key);
 const more=useCallback(async()=>{
  if(!enabled||current.loading||current.nextOffset===null||current.error)return;
  const controller=new AbortController();active.current?.abort();active.current=controller;
  setState(s=>({...s,loading:true}));
  try{const p=await page(key,current.nextOffset,controller.signal);if(!controller.signal.aborted)setState(s=>s.key!==key?s:{...p,key,items:[...new Map([...s.items,...p.items].map(x=>[x.id,x])).values()],loading:false,error:null});}
  catch(e){if(!controller.signal.aborted)setState(s=>({...s,loading:false,error:e instanceof Error?e.message:'Search unavailable'}));}
 },[enabled,key,current.loading,current.nextOffset,current.error]);
 return {...current,more,retry:()=>setRevision(x=>x+1)};
}
