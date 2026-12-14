'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {ArrowUpRight,ArrowRight,Compass,Home,Waves,Mountain,MapPin,CalendarDays,Wallet,MessageCircle} from 'lucide-react';
import {useApp} from '@/i18n/context';
import {PropertyCard} from './PropertyCard';
import {SearchBar} from './SearchBar';
import {StayImage} from './StayImage';
import {TUNISIA_DESTINATIONS} from '@/config/tunisia-market';
import {TUNISIA_EDITORIAL} from '@/config/tunisia-editorial';
import {PROPERTY_CATEGORIES,EXPERIENCE_TAGS} from '@/config/platform';
import type {Property} from '@/data/types';

const COPY={
 en:{kicker:'Made for Tunisia',headline:'A little closer to home.',sub:'Discover the Tunisia you love, from the coast to the mountains. Find a place for your next escape or return home.',explore:'Find your next stay',guide:'A country worth exploring',guideSub:'Pick a place, then make it yours.',moods:'What kind of getaway?',moodSub:'Start with the feeling, not a filter form.',coast:'Salt & sunshine',nature:'Into the green',family:'Together again',city:'City hideaways',stays:'Places to call your own',recent:'Pick up where you left off',trust:'Travel on your terms.',request:'Request before you commit',requestSub:'Hosts review your booking request. No online payment is collected during the pilot.',price:'Prices in Tunisian dinars',priceSub:'See native prices and estimated stay totals before requesting.',talk:'Talk to your host',talkSub:'Ask questions about the place, availability and house rules.',host:'Open your door to Tunisia.',hostSub:'Share your accommodation and manage your calendar, pricing and requests from one workspace.',editorial:'Destination photography, not rental inventory.',all:'Browse all stays'},
 fr:{kicker:'Pensé pour la Tunisie',headline:'Un peu plus près de chez soi.',sub:'Redécouvrez la Tunisie que vous aimez, du littoral aux montagnes. Trouvez votre prochaine escapade ou votre retour au pays.',explore:'Trouver un séjour',guide:'Un pays à redécouvrir',guideSub:'Choisissez votre destination, à votre rythme.',moods:'Votre envie du moment ?',moodSub:'Commencez par une envie, pas par un formulaire.',coast:'Soleil et mer',nature:'Au vert',family:'Tous ensemble',city:'Escapades urbaines',stays:'Des lieux où se sentir chez soi',recent:'Reprendre votre exploration',trust:'Voyagez à votre rythme.',request:'Demandez avant de réserver',requestSub:'Les hôtes examinent votre demande. Aucun paiement en ligne pendant le pilote.',price:'Prix en dinars tunisiens',priceSub:'Consultez les prix et les totaux estimés avant votre demande.',talk:'Échangez avec votre hôte',talkSub:'Posez vos questions sur le lieu, les disponibilités et les règles.',host:'Ouvrez votre porte à la Tunisie.',hostSub:'Proposez votre hébergement et gérez calendrier, tarifs et demandes dans un seul espace.',editorial:'Photos des destinations, non des logements à louer.',all:'Voir les logements'},
 ar:{kicker:'صُمم لتونس',headline:'أقرب إلى الدار.',sub:'اكتشف تونس التي تحبها، من الساحل إلى الجبال. اختر مكاناً لعطلتك القادمة أو لعودتك إلى الوطن.',explore:'ابحث عن إقامتك',guide:'بلاد تستحق الاكتشاف',guideSub:'اختر وجهتك واستمتع بها على طريقتك.',moods:'كيف تحب أن تقضي عطلتك؟',moodSub:'ابدأ بما تحب، لا بنموذج بحث طويل.',coast:'بحر وشمس',nature:'وسط الطبيعة',family:'لمة العائلة',city:'إقامة في المدينة',stays:'أماكن تشعرك بأنك في بيتك',recent:'أكمل استكشافك',trust:'سافر على طريقتك.',request:'اطلب قبل التأكيد',requestSub:'يراجع المضيف طلب الحجز. لا يتم تحصيل أي دفع إلكتروني خلال المرحلة التجريبية.',price:'الأسعار بالدينار التونسي',priceSub:'اطلع على الأسعار والمجموع التقديري قبل إرسال الطلب.',talk:'تواصل مع مضيفك',talkSub:'اسأل عن المكان والتوفر وقواعد الإقامة.',host:'افتح أبوابك لتونس.',hostSub:'اعرض مكان إقامتك وأدر التقويم والأسعار والطلبات من مساحة واحدة.',editorial:'صور للوجهات وليست لعقارات معروضة للإيجار.',all:'تصفح الإقامات'}
} as const;

export function HomeClient(){
 const {t,locale,publishedProperties,recentlyViewed,hydrated,appMode,connectedError}=useApp();
 const copy=COPY[locale];
 const [showAll,setShowAll]=useState(false);
 const editorialCities=['Djerba','Tunis','Monastir','Sidi Bou Said'];
 const otherDestinations=TUNISIA_DESTINATIONS.filter(d=>!editorialCities.includes(d.city));
 const featured=useMemo(()=>[...publishedProperties].sort((a,b)=>Number(b.selected)-Number(a.selected)).slice(0,6),[publishedProperties]);
 const recent=useMemo(()=>recentlyViewed.map(id=>publishedProperties.find(p=>p.id===id)).filter((p):p is Property=>Boolean(p)).slice(0,3),[recentlyViewed,publishedProperties]);
 const moods=[{label:copy.coast,href:'/search?category=beachfront',icon:Waves},{label:copy.nature,href:'/search?experience=nature',icon:Mountain},{label:copy.family,href:'/search?adults=2&children=2',icon:Home},{label:copy.city,href:'/search?category=apartment',icon:MapPin}];
 return <div className="bg-wh-white">
  <section className="bg-wh-cream">
   <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-8 lg:pt-12 pb-8 lg:pb-12">
    <div className="grid lg:grid-cols-[1fr_1.12fr] gap-6 lg:gap-12 items-center">
     <div className="py-6 lg:py-12 min-w-0">
      <span className="wh-kicker text-wh-coral flex items-center gap-2"><span className="w-6 h-px bg-wh-coral"/> {copy.kicker}</span>
      <h1 className="wh-editorial-heading text-[clamp(3.25rem,7.2vw,7rem)] mt-5 max-w-[10ch] text-wh-navy">{copy.headline}</h1>
      <p className="mt-5 max-w-md text-base lg:text-lg text-wh-muted leading-relaxed">{copy.sub}</p>
      <Link href="#discover" className="mt-7 inline-flex items-center gap-3 text-sm font-bold text-wh-navy underline underline-offset-8 decoration-wh-coral">{copy.guide}<ArrowRight className="w-4 h-4 rtl:rotate-180"/></Link>
     </div>
     <div className="relative rounded-[1.75rem] overflow-hidden border border-wh-border bg-wh-navy">
      <StayImage src={TUNISIA_EDITORIAL.Djerba.src} alt={TUNISIA_EDITORIAL.Djerba.alt} category="beachfront" priority aspectClass="aspect-[16/10] lg:aspect-[5/4]" sizes="(max-width:1023px) 100vw, 55vw"/>
      <div className="absolute bottom-3 start-3 end-3 flex items-center justify-between gap-2 rounded-xl bg-wh-white/95 p-3 sm:p-4 text-wh-navy">
       <div><p className="wh-kicker text-wh-coral">Tunisia / 01</p><p className="font-semibold text-lg">Djerba</p></div>
       <Link href="/search?destination=Djerba" aria-label={t('destinationExplore')+' Djerba'} className="rounded-full bg-wh-navy text-wh-white w-11 h-11 flex items-center justify-center"><ArrowUpRight className="w-5 h-5 rtl:-scale-x-100"/></Link>
      </div>
     </div>
    </div>
    <div className="mt-7 lg:mt-9 relative z-10 rounded-2xl border border-wh-border bg-wh-white p-3 sm:p-5">
     <p className="wh-kicker text-wh-muted mb-3 px-2">{copy.explore}</p>
     <SearchBar variant="hero"/>
    </div>
   </div>
  </section>
  <section id="discover" className="scroll-mt-28 max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 lg:py-20">
   <div className="flex flex-wrap items-end justify-between gap-4 mb-7"><div><span className="wh-kicker text-wh-coral">01 / {t('sectionDestinationsTitle')}</span><h2 className="wh-editorial-heading text-4xl lg:text-6xl mt-3">{copy.guide}</h2><p className="mt-2 text-sm text-wh-muted">{copy.guideSub}</p></div><Link href="/search" className="text-sm font-semibold flex items-center gap-2 underline underline-offset-4">{copy.all}<ArrowUpRight className="w-4 h-4"/></Link></div>
   <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
    {editorialCities.map((city,index)=>{const photo=TUNISIA_EDITORIAL[city];return <Link key={city} href={'/search?destination='+encodeURIComponent(city)} className="group min-w-0 block border border-wh-border rounded-2xl p-2 hover:border-wh-navy transition-colors"><div className="rounded-xl overflow-hidden"><StayImage src={photo.src} alt={photo.alt} category="unique_stay" aspectClass="aspect-[3/4]" sizes="(max-width:1023px) 50vw, 25vw"/></div><div className="flex items-center justify-between gap-1 p-2 pt-3"><div className="min-w-0"><span className="text-[10px] text-wh-muted tabular-nums">0{index+1} / TN</span><h3 className="font-semibold text-sm sm:text-lg truncate">{city}</h3></div><ArrowUpRight className="w-4 h-4 shrink-0 text-wh-coral"/></div></Link>;})}
   </div>
   <button type="button" aria-expanded={showAll} onClick={()=>setShowAll(v=>!v)} className="mt-6 rounded-xl border border-wh-border px-5 py-3 font-bold text-sm hover:bg-wh-cream">{t(showAll?'fewerDestinations':'moreDestinations')}</button>
   {showAll&&<div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">{otherDestinations.map(d=><Link key={d.city} href={'/search?destination='+encodeURIComponent(d.city)} className="flex justify-between items-center gap-2 p-3 rounded-xl bg-wh-cream text-sm font-semibold"><span>{d.city}</span><ArrowUpRight className="w-4 h-4 shrink-0"/></Link>)}</div>}
   <details className="mt-4 text-xs text-wh-muted"><summary className="cursor-pointer">{t('photoCredits')}</summary><p className="mt-2">{copy.editorial} {Object.entries(TUNISIA_EDITORIAL).map(([city,p])=><span key={city} className="me-2"><a href={p.source} target="_blank" rel="noreferrer" className="underline">{city} · {p.credit}</a> (<a href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline">{p.license}</a>)</span>)}</p></details>
  </section>
  <section className="bg-wh-navy text-wh-white"><div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 lg:py-16"><p className="wh-kicker text-[#E4A47B]">02 / {t('sectionExperiencesTitle')}</p><h2 className="wh-editorial-heading text-4xl lg:text-6xl mt-3">{copy.moods}</h2><p className="mt-2 text-white/80 text-sm">{copy.moodSub}</p><div className="mt-7 grid grid-cols-2 lg:grid-cols-4 gap-3">{moods.map(m=><Link href={m.href} key={m.href} className="min-w-0 border border-white/25 rounded-2xl p-4 sm:p-6 hover:bg-white/10 flex flex-col gap-7"><m.icon className="w-7 h-7 text-[#E4A47B]" strokeWidth={1.5}/><div className="flex justify-between gap-2 items-end"><span className="font-semibold text-base sm:text-xl">{m.label}</span><ArrowUpRight className="w-4 h-4 shrink-0"/></div></Link>)}</div></div></section>
  <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 lg:py-16">
   <div className="flex flex-wrap items-end justify-between gap-3 mb-7"><div><span className="wh-kicker text-wh-coral">03 / {t('navExplore')}</span><h2 className="wh-editorial-heading text-4xl lg:text-6xl mt-3">{copy.stays}</h2></div><Link href="/search" className="text-sm font-semibold underline underline-offset-4">{copy.all}</Link></div>
   {!hydrated?<p role="status" className="text-sm text-wh-muted py-8">{t('navExplore')}…</p>:connectedError&&appMode==='connected'?<div role="alert" className="border border-wh-border rounded-2xl p-5"><p>{t('catalogUnavailable')}</p><Link href="/search" className="underline text-sm">{t('searchButton')}</Link></div>:featured.length>0?<div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{featured.map(p=><PropertyCard key={p.id} property={p}/>)}</div>:<div className="rounded-2xl bg-wh-cream p-7 sm:p-10 flex flex-wrap items-center justify-between gap-5"><div className="max-w-xl"><Compass className="w-8 h-8 text-wh-coral mb-3"/><h3 className="text-2xl font-semibold">{t('localBetaTitle')}</h3><p className="mt-2 text-sm text-wh-muted">{t('localBetaBody')}</p></div><Link href="/host" className="rounded-xl bg-wh-navy text-white px-5 py-3 font-semibold text-sm">{t('becomeHostCta')}</Link></div>}
   <div className="mt-7 flex gap-2 flex-wrap">{PROPERTY_CATEGORIES.map(c=><Link key={c.id} href={'/search?category='+c.id} className="border border-wh-border px-3 py-2 rounded-lg text-xs font-semibold hover:bg-wh-cream">{t(c.labelKey as never)}</Link>)}</div>
   <div className="mt-3 flex flex-wrap gap-2">{EXPERIENCE_TAGS.map(tag=><Link key={tag.id} href={'/search?experience='+tag.id} className="text-xs text-wh-muted px-3 py-2 hover:underline">{t(tag.labelKey as never)}</Link>)}</div>
  </section>
  {recent.length>0&&<section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pb-12"><h2 className="text-2xl font-semibold mb-5">{copy.recent}</h2><div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{recent.map(p=><PropertyCard key={p.id} property={p}/>)}</div></section>}
  <section className="bg-wh-cream"><div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-12 lg:py-16"><h2 className="wh-editorial-heading text-4xl lg:text-6xl">{copy.trust}</h2><div className="grid md:grid-cols-3 gap-4 mt-8">{[{icon:CalendarDays,title:copy.request,body:copy.requestSub},{icon:Wallet,title:copy.price,body:copy.priceSub},{icon:MessageCircle,title:copy.talk,body:copy.talkSub}].map(v=><div key={v.title} className="border-t border-wh-border pt-5"><v.icon className="w-6 h-6 text-wh-coral mb-3"/><h3 className="font-semibold text-lg">{v.title}</h3><p className="text-sm text-wh-muted mt-2 max-w-sm">{v.body}</p></div>)}</div></div></section>
  <section className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-12 lg:pt-16"><div className="rounded-[1.75rem] border border-wh-border p-7 sm:p-12 grid md:grid-cols-2 gap-7 items-center"><div><span className="wh-kicker text-wh-coral">{t('becomeHostEyebrow')}</span><h2 className="wh-editorial-heading text-4xl lg:text-6xl mt-3">{copy.host}</h2></div><div><p className="text-wh-muted leading-relaxed">{copy.hostSub}</p><Link href="/host" className="mt-5 inline-flex gap-3 items-center rounded-xl bg-wh-navy text-white px-5 py-3 font-semibold text-sm">{t('becomeHostCta')}<ArrowUpRight className="w-4 h-4"/></Link></div></div></section>
 </div>;
}
