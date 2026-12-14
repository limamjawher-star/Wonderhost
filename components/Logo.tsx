import React from 'react';
/** Original vector mark: an open arch, Mediterranean horizon and terracotta sun. */
export function WonderHostMark({className='w-7 h-7'}:{className?:string}){
 return <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true"><rect width="40" height="40" rx="12" fill="#123E3A"/><path d="M10 28V19a10 10 0 0 1 20 0v9" stroke="#F5F1E7" strokeWidth="2" strokeLinecap="round"/><circle cx="20" cy="17" r="3.2" fill="#E4A47B"/><path d="M10 27c4-3 7 2 10 0s6-3 10 0" stroke="#F5F1E7" strokeWidth="1.8" strokeLinecap="round"/></svg>;
}
export function WonderHostLogo({compact=false}:{compact?:boolean}){
 return <span className="inline-flex items-center gap-2 whitespace-nowrap shrink-0"><WonderHostMark className="w-9 h-9 shrink-0"/>{!compact&&<span className="text-[19px] sm:text-[21px] font-extrabold tracking-[-.06em] text-wh-navy leading-none">wonder<span className="text-wh-coral">host</span><span className="text-wh-coral">.</span></span>}</span>;
}
