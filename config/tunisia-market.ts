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
