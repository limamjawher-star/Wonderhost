// Only accommodation locations are restricted; people may reside abroad.
export const MARKET_COUNTRY = 'Tunisia';
export const MARKET_TIMEZONE = 'Africa/Tunis';
export const TUNISIA_DESTINATIONS = [
  {city:'Tunis',region:'Tunis'}, {city:'La Marsa',region:'Tunis'}, {city:'Sidi Bou Said',region:'Tunis'},
  {city:'Hammamet',region:'Nabeul'}, {city:'Nabeul',region:'Nabeul'}, {city:'Kelibia',region:'Nabeul'},
  {city:'Sousse',region:'Sousse'}, {city:'Monastir',region:'Monastir'}, {city:'Mahdia',region:'Mahdia'},
  {city:'Djerba',region:'Medenine'}, {city:'Zarzis',region:'Medenine'}, {city:'Tabarka',region:'Jendouba'},
  {city:'Ain Draham',region:'Jendouba'}, {city:'Bizerte',region:'Bizerte'}, {city:'Tozeur',region:'Tozeur'},
] as const;
export function isTunisiaStay(p:{country:string;timezone:string}):boolean {
  return p.country==='Tunisia' && p.timezone===MARKET_TIMEZONE;
}
export function marketProperties<T extends {country:string;timezone:string}>(items:readonly T[]):T[]{
  return items.filter(isTunisiaStay);
}

export const TUNISIA_GOVERNORATES=['Tunis','Ariana','Ben Arous','Manouba','Nabeul','Zaghouan','Bizerte','Beja','Jendouba','Le Kef','Siliana','Sousse','Monastir','Mahdia','Kairouan','Kasserine','Sidi Bouzid','Sfax','Gabes','Medenine','Tataouine','Gafsa','Tozeur','Kebili'] as const;
const aliases: Record<string,string> = {
 'تونس':'tunis','tunisie':'tunisia','تونس العاصمة':'tunis','sidi bou said':'sidi bou said','سيدي بوسعيد':'sidi bou said','سيدي بو سعيد':'sidi bou said',
 'la marsa':'la marsa','المرسى':'la marsa','hammamet':'hammamet','الحمامات':'hammamet','nabeul':'nabeul','نابل':'nabeul',
 'kelibia':'kelibia','قليبية':'kelibia','sousse':'sousse','سوسة':'sousse','monastir':'monastir','المنستير':'monastir','mahdia':'mahdia','المهدية':'mahdia',
 'djerba':'djerba','jerba':'djerba','جربة':'djerba','zarzis':'zarzis','جرجيس':'zarzis','tabarka':'tabarka','طبرقة':'tabarka',
 'ain draham':'ain draham','عين دراهم':'ain draham','bizerte':'bizerte','بنزرت':'bizerte','tozeur':'tozeur','توزر':'tozeur',
 'jendouba':'jendouba','جندوبة':'jendouba','medenine':'medenine','مدنين':'medenine','sfax':'sfax','صفاقس':'sfax',
 'kairouan':'kairouan','القيروان':'kairouan','gabes':'gabes','قابس':'gabes',
};
export function normalizeMarketText(value:string):string {
 return value.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[-’']/g,' ').replace(/\s+/g,' ').trim();
}
export function normalizeMarketTerm(value:string):string {
 const key=normalizeMarketText(value);
 return aliases[key]??key;
}
