import type { Review } from './types';

const REVIEW_AUTHORS = [
  ['Claire Moreau', 'Lyon, France'],
  ['Daniel Becker', 'Zurich, Switzerland'],
  ['Yasmine Mansouri', 'Tunis, Tunisia'],
  ['Oliver Grant', 'London, United Kingdom'],
  ['Sofia Lindqvist', 'Stockholm, Sweden'],
  ['Tariq Al-Mansoor', 'Dubai, UAE'],
  ['Hannah Sato', 'Tokyo, Japan'],
  ['Lucas Ferreira', 'Porto, Portugal'],
  ['Amira Haddad', 'Paris, France'],
  ['Noah Jenkins', 'Melbourne, Australia'],
];

const REVIEW_COMMENTS = [
  'Thoughtfully designed space with morning light pouring into the living area. Spotless and quiet.',
  'Everything matched the photos accurately. Checking in was effortless and the surrounding neighborhood felt serene.',
  'Fast Wi-Fi held up through a full week of video calls, and the terrace made evenings unforgettable.',
  'Warm hospitality from our host with local bakery and trail recommendations ready on arrival.',
  'Immaculate linens, well-stocked kitchen, and generous proportions for our whole family.',
  'A rare balance of architectural calm and practical comfort. Would gladly return next season.',
  'Loved waking up to the view every morning. Peaceful, well heated, and thoughtfully appointed.',
  'Quiet retreat away from crowded tourist strips while still an easy drive to local markets.',
];

export const SEED_REVIEWS: Review[] = Array.from({ length: 42 }, (_, idx) => {
  const propIndex = (idx % 34) + 1;
  const author = REVIEW_AUTHORS[idx % REVIEW_AUTHORS.length];
  const month = String(((idx * 2) % 11) + 1).padStart(2, '0');
  const day = String(((idx * 5) % 27) + 1).padStart(2, '0');
  const ratings = [5, 5, 5, 4.9, 4.8, 4.7, 5, 4.6];
  return {
    id: `rev-${idx + 1}`,
    propertyId: `prop-${propIndex}`,
    authorName: author[0],
    authorLocation: author[1],
    rating: ratings[idx % ratings.length],
    date: `2026-${month}-${day}`,
    comment: REVIEW_COMMENTS[idx % REVIEW_COMMENTS.length],
    reported: idx === 11,
    reportReason: idx === 11 ? 'Flagged for quality moderation check' : undefined,
  };
});
