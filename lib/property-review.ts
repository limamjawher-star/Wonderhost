/** Moderator attestations, not automatic identity or ownership verification. */
export const PILOT_REVIEW_CHECKS = [
 {id:'location',label:'Confirm the accommodation location is in Tunisia.'},
 {id:'authority',label:'Confirm the host has demonstrated authority to offer this accommodation.'},
 {id:'photos',label:'Review photographs for accuracy and permission to use them.'},
 {id:'details',label:'Review capacity, prices, availability and house rules.'},
 {id:'test',label:'Confirm internal test status; no real stays or payments are authorized.'},
] as const;
export type PilotReviewCheck = typeof PILOT_REVIEW_CHECKS[number]['id'];
export function pilotReviewReason(checks:readonly string[]):string|null {
 return PILOT_REVIEW_CHECKS.every(c=>checks.includes(c.id))?
  'Internal pilot review attested: location; host authority; photo accuracy and permission; capacity, pricing, availability and rules; synthetic test only. Not a verified-property certification.':null;
}
