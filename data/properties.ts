import type {
  AmenityKey,
  ExperienceTag,
  Property,
  PropertyCategory,
  PropertyStatus,
} from './types';

// Verified HTTP-200 Unsplash architectural/hospitality photo pools + local generated images
const PHOTO_POOLS: Record<PropertyCategory, string[]> = {
  chalet: [
    '/images/stays/chalet.jpg',
    'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
    '/images/stays/cabin.jpg',
  ],
  villa: [
    '/images/stays/hero-villa.jpg',
    'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
  ],
  apartment: [
    '/images/stays/apartment.jpg',
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80',
  ],
  guesthouse: [
    '/images/stays/riad.jpg',
    'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1505691938895-1758d7feb511?auto=format&fit=crop&w=1200&q=80',
  ],
  boutique_hotel: [
    'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
  ],
  cabin: [
    '/images/stays/cabin.jpg',
    'https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1510798831971-661eb04b3739?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1542718610-a1d656d1884c?auto=format&fit=crop&w=1200&q=80',
    '/images/stays/chalet.jpg',
  ],
  beachfront: [
    '/images/stays/beachfront.jpg',
    'https://images.unsplash.com/photo-1499793983690-e29da59ef1c2?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=80',
  ],
  unique_stay: [
    'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=80',
    '/images/stays/riad.jpg',
    'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
    '/images/stays/chalet.jpg',
    'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=1200&q=80',
  ],
};

const CITY_META: Record<string, { region: string; country: string; timezone: string; lat: number; lng: number }> = {
  'Ain Draham': { region: 'Jendouba', country: 'Tunisia', timezone: 'Africa/Tunis', lat: 36.7785, lng: 8.6869 },
  Tabarka: { region: 'Jendouba', country: 'Tunisia', timezone: 'Africa/Tunis', lat: 36.9544, lng: 8.758 },
  Bali: { region: 'Ubud & Canggu', country: 'Indonesia', timezone: 'Asia/Makassar', lat: -8.5069, lng: 115.2625 },
  Marrakech: { region: 'Marrakech-Safi', country: 'Morocco', timezone: 'Africa/Casablanca', lat: 31.6295, lng: -7.9811 },
  Santorini: { region: 'Cyclades', country: 'Greece', timezone: 'Europe/Athens', lat: 36.4618, lng: 25.3753 },
  Lisbon: { region: 'Lisboa', country: 'Portugal', timezone: 'Europe/Lisbon', lat: 38.7223, lng: -9.1393 },
  Istanbul: { region: 'Bosphorus', country: 'Turkey', timezone: 'Europe/Istanbul', lat: 41.0082, lng: 28.9784 },
  Cappadocia: { region: 'Nevşehir', country: 'Turkey', timezone: 'Europe/Istanbul', lat: 38.6431, lng: 34.8289 },
  'Swiss Alps': { region: 'Valais', country: 'Switzerland', timezone: 'Europe/Zurich', lat: 46.0961, lng: 7.2286 },
  Dubai: { region: 'Jumeirah', country: 'United Arab Emirates', timezone: 'Asia/Dubai', lat: 25.2048, lng: 55.2708 },
  Phuket: { region: 'Andaman Coast', country: 'Thailand', timezone: 'Asia/Bangkok', lat: 7.8804, lng: 98.3923 },
  'Amalfi Coast': { region: 'Campania', country: 'Italy', timezone: 'Europe/Rome', lat: 40.634, lng: 14.6027 },
  Tulum: { region: 'Quintana Roo', country: 'Mexico', timezone: 'America/Cancun', lat: 20.2114, lng: -87.4654 },
  Kyoto: { region: 'Kansai', country: 'Japan', timezone: 'Asia/Tokyo', lat: 35.0116, lng: 135.7681 },
  Provence: { region: 'Luberon', country: 'France', timezone: 'Europe/Paris', lat: 43.8367, lng: 5.1931 },
  'Scottish Highlands': { region: 'Glencoe', country: 'United Kingdom', timezone: 'Europe/London', lat: 56.6826, lng: -5.1023 },
};

const HANDWRITTEN_DESCRIPTIONS: Record<string, string> = {
  'prop-1':
    'Set high among cork-oak and Atlas cedar ridges above Ain Draham, Cedar Peak Chalet pairs hand-dressed mountain stone with soaring timber ceilings and wide triple-glazed views over the Kroumirie valley. Mornings begin on the sheltered terrace with mountain mist lifting off the pines, followed by fireside evenings inside the hearth room. (Sample property listing.)',
  'prop-2':
    'Designed around a pitched Nordic-inspired timber frame, Oak Ridge A-Frame sits in a quiet clearing ten minutes from Ain Draham village. Floor-to-ceiling windows flood the loft bedroom and oak dining table with soft forest light while dedicated fiber internet supports seamless remote work. (Fictional demo property.)',
  'prop-3':
    'Kroumirie Stone Lodge restores a classic mountain residence with thick thermal stone walls, wool Berber carpets, a wood-burning stove, and an outdoor dining pergola shaded by walnut trees. Ideal for extended family gatherings or brisk autumn hiking retreats. (Fictional demo property.)',
  'prop-4':
    'Perched above Tabarka’s coral coves, Coral Bay Cliff Apartment opens onto a generous sea-facing balcony where fishing boats drift past the Genoese fort at dusk. Inside, crisp white plaster meets warm terracotta tiles and a quiet workspace corner. (Fictional demo property.)',
  'prop-5':
    'Tucked into a terraced rice-field valley outside Ubud, Bamboo Canopy Villa surrounds a private saltwater lap pool with open-air teak living pavilions and carved limestone bathing courts. Every timber beam was joined locally without interrupting the surrounding jungle canopy. (Fictional demo property.)',
  'prop-6':
    'Behind a quiet cedar door in the northern Medina, Dar Zellige Courtyard opens into an orange-blossom patio anchored by a heated turquoise plunge pool. Hand-troweled tadelakt walls keep suites naturally cool through midday before rooftop dining under Marrakech stars. (Fictional demo property.)',
  'prop-7':
    'Carved directly into the volcanic cliffside of Oia, Caldera Limestone Villa frames uninterrupted Aegean horizons from a heated infinity terrace. Sun-bleached arches, linen daybeds, and hushed stone bedrooms create an unhurried sanctuary high above the sea. (Fictional demo property.)',
  'prop-8':
    'Occupying the top floor of a Pombaline townhouse in Príncipe Real, Botanical Loft overlooks Lisbon’s terracotta rooftops and century-old cedar canopies. High shutters, herringbone oak floors, and an ergonomic desk make it effortless for long creative stays. (Fictional demo property.)',
  'prop-9':
    'Teak Horizon Pavilion sits steps from white Andaman sand on Phuket’s quiet northwestern headland. Pocket sliding doors erase the boundary between the linen salon and palm-lined beach terrace, complete with shaded yoga deck and chef kitchen. (Fictional demo property.)',
  'prop-10':
    'In the car-free upper hamlet above Verbier, Larch Timber Chalet blends aged alpine larch with crisp Swiss minimalism. After mountain trails or winter ski runs, unwind in the cedar sauna or read beside the panoramic valley hearth. (Fictional demo property.)',
  'prop-11':
    'Hewn into honey-colored volcanic tuff in Uchisar, Pigeon Valley Cave Suite reveals soaring vaulted rock chambers softened by Anatolian kilims and custom brass lanterns. Sunrise views from the stone parapet sweep over drifting hot-air balloons. (Fictional demo property.)',
  'prop-12':
    'Hidden among terraced lemon groves between Ravello and Amalfi, Villa Limonaia captures sweeping Gulf of Salerno light across stone loggias and an infinity plunge terrace. Hand-painted Vietri ceramics anchor a generous Mediterranean kitchen. (Fictional demo property.)',
  'prop-13':
    'Just beyond Tulum’s coastal mangroves, Cenote Limestone Residence balances raw Mayan chukum plaster with warm tzalam woodwork and a private rooftop plunge pool shaded by palms. Designed for barefoot indoor-outdoor rhythms. (Fictional demo property.)',
  'prop-14':
    'Set in a quiet timber machiya lane in eastern Kyoto, Higashiyama Cedar House preserves tatami tea rooms, shoji garden screens, and a deep hinoki cypress soaking tub overlooking a private moss courtyard. (Fictional demo property.)',
  'prop-15':
    'Surrounded by lavender rows and dry-stone olive terraces in the Luberon, Bastide des Oliviers offers shaded linen pergolas, a heated stone pool, and an airy country kitchen built for long Provençal lunches. (Fictional demo property.)',
  'prop-16':
    'Beside a misty loch inlet in Glencoe, Lochside Stone Cabin pairs thick granite masonry and a cast-iron wood stove with deep wool armchairs facing sweeping Highland ridges. (Fictional demo property.)',
};

interface CompactSeedRow {
  id: string;
  title: string;
  city: string;
  category: PropertyCategory;
  priceUsd: number;
  bedrooms: number;
  guests: number;
  rating: number;
  reviewCount: number;
  tags: ExperienceTag[];
  hostId: string;
  selected?: boolean;
  offerPct?: number;
  wifiMbps?: number;
  instantBook?: boolean;
  status?: PropertyStatus;
}

const COMPACT_SEEDS: CompactSeedRow[] = [
  { id: 'prop-1', title: 'Cedar Peak Chalet', city: 'Ain Draham', category: 'chalet', priceUsd: 165, bedrooms: 3, guests: 6, rating: 4.94, reviewCount: 28, tags: ['mountain', 'nature', 'family', 'romantic'], hostId: 'host-1', selected: true, wifiMbps: 85, instantBook: true },
  { id: 'prop-2', title: 'Oak Ridge A-Frame', city: 'Ain Draham', category: 'chalet', priceUsd: 142, bedrooms: 2, guests: 4, rating: 4.89, reviewCount: 19, tags: ['romantic', 'nature', 'remote_work', 'mountain'], hostId: 'host-1', wifiMbps: 120, instantBook: true },
  { id: 'prop-3', title: 'Kroumirie Stone Lodge', city: 'Ain Draham', category: 'cabin', priceUsd: 185, bedrooms: 4, guests: 8, rating: 4.91, reviewCount: 24, tags: ['family', 'nature', 'mountain', 'pet_friendly'], hostId: 'host-1', offerPct: 15 },
  { id: 'prop-4', title: 'Coral Bay Cliff Apartment', city: 'Tabarka', category: 'apartment', priceUsd: 78, bedrooms: 1, guests: 2, rating: 4.82, reviewCount: 15, tags: ['beach', 'romantic', 'remote_work'], hostId: 'host-1', wifiMbps: 100, instantBook: true },
  { id: 'prop-5', title: 'Bamboo Canopy Villa', city: 'Bali', category: 'villa', priceUsd: 240, bedrooms: 3, guests: 6, rating: 4.96, reviewCount: 41, tags: ['luxury', 'nature', 'romantic', 'digital_detox'], hostId: 'host-2', selected: true, wifiMbps: 95, instantBook: true },
  { id: 'prop-6', title: 'Dar Zellige Courtyard', city: 'Marrakech', category: 'guesthouse', priceUsd: 195, bedrooms: 3, guests: 6, rating: 4.93, reviewCount: 33, tags: ['romantic', 'luxury', 'family'], hostId: 'host-3', selected: true, wifiMbps: 75 },
  { id: 'prop-7', title: 'Caldera Limestone Villa', city: 'Santorini', category: 'villa', priceUsd: 420, bedrooms: 2, guests: 4, rating: 4.98, reviewCount: 52, tags: ['luxury', 'romantic', 'beach'], hostId: 'host-4', selected: true, wifiMbps: 110, instantBook: true },
  { id: 'prop-8', title: 'Príncipe Real Botanical Loft', city: 'Lisbon', category: 'apartment', priceUsd: 155, bedrooms: 2, guests: 4, rating: 4.88, reviewCount: 29, tags: ['remote_work', 'romantic', 'family'], hostId: 'host-5', wifiMbps: 350, instantBook: true },
  { id: 'prop-9', title: 'Teak Horizon Pavilion', city: 'Phuket', category: 'beachfront', priceUsd: 310, bedrooms: 3, guests: 6, rating: 4.95, reviewCount: 22, tags: ['beach', 'luxury', 'family'], hostId: 'host-2', selected: true, offerPct: 18 },
  { id: 'prop-10', title: 'Larch Timber Chalet', city: 'Swiss Alps', category: 'chalet', priceUsd: 380, bedrooms: 4, guests: 8, rating: 4.97, reviewCount: 37, tags: ['mountain', 'luxury', 'family', 'remote_work'], hostId: 'host-7', selected: true, wifiMbps: 280 },
  { id: 'prop-11', title: 'Pigeon Valley Cave Suite', city: 'Cappadocia', category: 'unique_stay', priceUsd: 215, bedrooms: 2, guests: 4, rating: 4.92, reviewCount: 31, tags: ['romantic', 'unique_stay' as never, 'digital_detox'].filter((t): t is ExperienceTag => t !== ('unique_stay' as never)), hostId: 'host-6', selected: true },
  { id: 'prop-12', title: 'Villa Limonaia', city: 'Amalfi Coast', category: 'villa', priceUsd: 460, bedrooms: 4, guests: 8, rating: 4.95, reviewCount: 19, tags: ['luxury', 'beach', 'family'], hostId: 'host-8', selected: true, offerPct: 12 },
  { id: 'prop-13', title: 'Cenote Limestone Residence', city: 'Tulum', category: 'villa', priceUsd: 265, bedrooms: 3, guests: 6, rating: 4.86, reviewCount: 25, tags: ['beach', 'nature', 'remote_work'], hostId: 'host-2', wifiMbps: 150, instantBook: true },
  { id: 'prop-14', title: 'Higashiyama Cedar House', city: 'Kyoto', category: 'guesthouse', priceUsd: 230, bedrooms: 2, guests: 4, rating: 4.94, reviewCount: 27, tags: ['digital_detox', 'romantic', 'nature'], hostId: 'host-6', selected: true },
  { id: 'prop-15', title: 'Bastide des Oliviers', city: 'Provence', category: 'villa', priceUsd: 340, bedrooms: 4, guests: 8, rating: 4.9, reviewCount: 21, tags: ['family', 'nature', 'pet_friendly', 'luxury'], hostId: 'host-5' },
  { id: 'prop-16', title: 'Lochside Stone Cabin', city: 'Scottish Highlands', category: 'cabin', priceUsd: 160, bedrooms: 2, guests: 4, rating: 4.91, reviewCount: 34, tags: ['nature', 'digital_detox', 'pet_friendly', 'mountain'], hostId: 'host-7', instantBook: true },
  { id: 'prop-17', title: 'Fern Valley Cabin', city: 'Ain Draham', category: 'cabin', priceUsd: 118, bedrooms: 2, guests: 4, rating: 4.81, reviewCount: 14, tags: ['nature', 'mountain', 'pet_friendly'], hostId: 'host-1', offerPct: 20 },
  { id: 'prop-18', title: 'Sidi El Bader Pine House', city: 'Ain Draham', category: 'guesthouse', priceUsd: 132, bedrooms: 3, guests: 6, rating: 4.85, reviewCount: 18, tags: ['family', 'nature', 'mountain'], hostId: 'host-1' },
  { id: 'prop-19', title: 'Cork Forest Atelier', city: 'Ain Draham', category: 'unique_stay', priceUsd: 125, bedrooms: 1, guests: 2, rating: 4.88, reviewCount: 11, tags: ['romantic', 'digital_detox', 'remote_work'], hostId: 'host-1', wifiMbps: 90 },
  { id: 'prop-20', title: 'Boughaz Terrace Villa', city: 'Tabarka', category: 'beachfront', priceUsd: 210, bedrooms: 3, guests: 6, rating: 4.87, reviewCount: 16, tags: ['beach', 'family', 'nature'], hostId: 'host-1' },
  { id: 'prop-21', title: 'Uluwatu Cliffside Pavilion', city: 'Bali', category: 'beachfront', priceUsd: 350, bedrooms: 3, guests: 6, rating: 4.93, reviewCount: 29, tags: ['beach', 'luxury', 'romantic'], hostId: 'host-2', offerPct: 15 },
  { id: 'prop-22', title: 'Canggu Studio Loft', city: 'Bali', category: 'apartment', priceUsd: 92, bedrooms: 1, guests: 2, rating: 4.78, reviewCount: 23, tags: ['remote_work', 'beach'], hostId: 'host-2', wifiMbps: 240, instantBook: true },
  { id: 'prop-23', title: 'Sidemen Valley Bamboo Dome', city: 'Bali', category: 'unique_stay', priceUsd: 145, bedrooms: 1, guests: 2, rating: 4.91, reviewCount: 38, tags: ['nature', 'digital_detox', 'romantic'], hostId: 'host-2' },
  { id: 'prop-24', title: 'Seminyak Courtyard Hotel', city: 'Bali', category: 'boutique_hotel', priceUsd: 175, bedrooms: 1, guests: 2, rating: 4.84, reviewCount: 19, tags: ['beach', 'romantic', 'remote_work'], hostId: 'host-2', wifiMbps: 180 },
  { id: 'prop-25', title: 'Riad Jasmine & Citrus', city: 'Marrakech', category: 'guesthouse', priceUsd: 168, bedrooms: 2, guests: 4, rating: 4.89, reviewCount: 26, tags: ['romantic', 'digital_detox'], hostId: 'host-3', instantBook: true },
  { id: 'prop-26', title: 'Palmeraie Olive Pavilion', city: 'Marrakech', category: 'villa', priceUsd: 295, bedrooms: 4, guests: 8, rating: 4.92, reviewCount: 17, tags: ['family', 'luxury', 'pet_friendly'], hostId: 'host-3' },
  { id: 'prop-27', title: 'Medina Terrace Suite', city: 'Marrakech', category: 'boutique_hotel', priceUsd: 138, bedrooms: 1, guests: 2, rating: 4.83, reviewCount: 22, tags: ['romantic', 'last_minute'], hostId: 'host-3', offerPct: 20 },
  { id: 'prop-28', title: 'Gueliz Design Apartment', city: 'Marrakech', category: 'apartment', priceUsd: 95, bedrooms: 2, guests: 4, rating: 4.76, reviewCount: 13, tags: ['remote_work', 'family'], hostId: 'host-3', wifiMbps: 160 },
  { id: 'prop-29', title: 'Imerovigli Horizon House', city: 'Santorini', category: 'boutique_hotel', priceUsd: 290, bedrooms: 1, guests: 2, rating: 4.91, reviewCount: 24, tags: ['romantic', 'luxury', 'beach'], hostId: 'host-4' },
  { id: 'prop-30', title: 'Megalochori Windmill Stay', city: 'Santorini', category: 'unique_stay', priceUsd: 245, bedrooms: 2, guests: 4, rating: 4.87, reviewCount: 18, tags: ['romantic', 'nature'], hostId: 'host-4' },
  { id: 'prop-31', title: 'Kamari Shore Residence', city: 'Santorini', category: 'beachfront', priceUsd: 225, bedrooms: 2, guests: 4, rating: 4.82, reviewCount: 15, tags: ['beach', 'family'], hostId: 'host-4', offerPct: 10 },
  { id: 'prop-32', title: 'Alfama Terracotta Terrace', city: 'Lisbon', category: 'apartment', priceUsd: 128, bedrooms: 1, guests: 2, rating: 4.86, reviewCount: 31, tags: ['romantic', 'remote_work'], hostId: 'host-5', wifiMbps: 300, instantBook: true },
  { id: 'prop-33', title: 'Estrela Garden Townhouse', city: 'Lisbon', category: 'guesthouse', priceUsd: 190, bedrooms: 3, guests: 6, rating: 4.9, reviewCount: 16, tags: ['family', 'pet_friendly'], hostId: 'host-5' },
  { id: 'prop-34', title: 'Chiado Heritage Suites', city: 'Lisbon', category: 'boutique_hotel', priceUsd: 165, bedrooms: 1, guests: 2, rating: 4.84, reviewCount: 20, tags: ['romantic', 'remote_work'], hostId: 'host-5', wifiMbps: 250 },
  { id: 'prop-35', title: 'Bebek Bosphorus Flat', city: 'Istanbul', category: 'apartment', priceUsd: 148, bedrooms: 2, guests: 4, rating: 4.85, reviewCount: 22, tags: ['remote_work', 'family'], hostId: 'host-6', wifiMbps: 220, instantBook: true },
  { id: 'prop-36', title: 'Galata Limestone Boutique', city: 'Istanbul', category: 'boutique_hotel', priceUsd: 180, bedrooms: 1, guests: 2, rating: 4.88, reviewCount: 27, tags: ['romantic', 'luxury'], hostId: 'host-6' },
  { id: 'prop-37', title: 'Göreme Stone Arch Residence', city: 'Cappadocia', category: 'guesthouse', priceUsd: 172, bedrooms: 2, guests: 4, rating: 4.9, reviewCount: 19, tags: ['romantic', 'family'], hostId: 'host-6' },
  { id: 'prop-38', title: 'Zermatt Pine Loft', city: 'Swiss Alps', category: 'apartment', priceUsd: 260, bedrooms: 2, guests: 4, rating: 4.92, reviewCount: 24, tags: ['mountain', 'remote_work', 'family'], hostId: 'host-7', wifiMbps: 320 },
  { id: 'prop-39', title: 'Val d’Anniviers Sanctuary', city: 'Swiss Alps', category: 'cabin', priceUsd: 215, bedrooms: 2, guests: 4, rating: 4.89, reviewCount: 17, tags: ['mountain', 'digital_detox', 'nature'], hostId: 'host-7' },
  { id: 'prop-40', title: 'Jumeirah Palm Crescent Villa', city: 'Dubai', category: 'villa', priceUsd: 520, bedrooms: 5, guests: 10, rating: 4.94, reviewCount: 28, tags: ['luxury', 'beach', 'family'], hostId: 'host-4', selected: true },
  { id: 'prop-41', title: 'DIFC Sky Residence', city: 'Dubai', category: 'apartment', priceUsd: 210, bedrooms: 2, guests: 4, rating: 4.83, reviewCount: 18, tags: ['remote_work', 'luxury'], hostId: 'host-6', wifiMbps: 500, instantBook: true },
  { id: 'prop-42', title: 'Surin Cove Beach House', city: 'Phuket', category: 'beachfront', priceUsd: 275, bedrooms: 3, guests: 6, rating: 4.88, reviewCount: 21, tags: ['beach', 'family', 'nature'], hostId: 'host-2' },
  { id: 'prop-43', title: 'Positano Cliffside Suite', city: 'Amalfi Coast', category: 'boutique_hotel', priceUsd: 330, bedrooms: 1, guests: 2, rating: 4.91, reviewCount: 14, tags: ['romantic', 'beach', 'luxury'], hostId: 'host-8' },
  { id: 'prop-44', title: 'Sian Ka’an Eco Casita', city: 'Tulum', category: 'beachfront', priceUsd: 198, bedrooms: 2, guests: 4, rating: 4.84, reviewCount: 16, tags: ['beach', 'digital_detox', 'nature', 'pet_friendly'], hostId: 'host-2', offerPct: 15 },
  // 4 moderation demo states so Admin Approvals & Moderation work immediately
  { id: 'prop-45', title: 'Arashiyama Bamboo Pavilions', city: 'Kyoto', category: 'cabin', priceUsd: 188, bedrooms: 2, guests: 4, rating: 0, reviewCount: 0, tags: ['nature', 'digital_detox'], hostId: 'host-6', status: 'pending_review' },
  { id: 'prop-46', title: 'Gordes Dry-Stone Cottage', city: 'Provence', category: 'guesthouse', priceUsd: 175, bedrooms: 2, guests: 4, rating: 0, reviewCount: 0, tags: ['romantic', 'nature'], hostId: 'host-5', status: 'pending_review' },
  { id: 'prop-47', title: 'Unverified Waterfront Studio', city: 'Dubai', category: 'apartment', priceUsd: 120, bedrooms: 1, guests: 2, rating: 0, reviewCount: 0, tags: ['beach'], hostId: 'host-8', status: 'rejected' },
  { id: 'prop-48', title: 'Highland Glen Retreat', city: 'Scottish Highlands', category: 'chalet', priceUsd: 205, bedrooms: 3, guests: 6, rating: 4.65, reviewCount: 6, tags: ['mountain', 'nature'], hostId: 'host-7', status: 'suspended' },
];

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function buildAmenities(row: CompactSeedRow): AmenityKey[] {
  const base: AmenityKey[] = ['wifi', 'kitchen', 'washer'];
  if (row.category === 'villa' || row.category === 'boutique_hotel') base.push('pool', 'ac');
  if (row.category === 'beachfront') base.push('beachfront', 'ac');
  if (row.category === 'chalet' || row.category === 'cabin') base.push('fireplace', 'free_parking');
  if (row.category === 'apartment') base.push('ac', 'step_free');
  if (row.category === 'guesthouse') base.push('free_parking', 'ac');
  if (row.wifiMbps && row.wifiMbps >= 90) base.push('workspace');
  if (row.tags.includes('pet_friendly')) base.push('pet_friendly');
  if (row.tags.includes('family')) base.push('free_parking');
  return Array.from(new Set(base));
}

function rotateImages(pool: string[], index: number): string[] {
  const result: string[] = [];
  for (let i = 0; i < 5; i++) {
    result.push(pool[(index + i) % pool.length]);
  }
  return result;
}

function expandSeedProperty(row: CompactSeedRow, index: number): Property {
  const cityMeta = CITY_META[row.city] ?? CITY_META['Lisbon'];
  const slug = `${slugify(row.title)}-${slugify(row.city)}`;
  const pool = PHOTO_POOLS[row.category];
  const offsetLat = ((index % 5) - 2) * 0.008;
  const offsetLng = (((index + 2) % 5) - 2) * 0.009;
  const amenities = buildAmenities(row);
  const tags: ExperienceTag[] = row.offerPct
    ? Array.from(new Set([...row.tags, 'last_minute']))
    : row.tags;

  const description =
    HANDWRITTEN_DESCRIPTIONS[row.id] ??
    `${row.title} is an architectural ${row.category.replace('_', ' ')} located in ${row.city}, ${cityMeta.country}. Thoughtfully composed with natural materials, calm indoor-outdoor flow, and space for up to ${row.guests} guests across ${row.bedrooms} quiet bedrooms. (Sample property listing.)`;

  const highlights = [
    row.selected ? 'Curated in WonderHost Select for architectural character' : `Quiet setting in ${row.city}, ${cityMeta.region}`,
    row.wifiMbps ? `Tested ${row.wifiMbps} Mbps Wi-Fi with dedicated desk` : 'Private outdoor terrace or garden courtyard',
    row.instantBook ? 'Instant confirmation available for open dates' : 'Hosted directly by local steward',
  ];

  const policies: Array<'flexible' | 'moderate' | 'strict'> = ['flexible', 'moderate', 'strict'];

  return {
    id: row.id,
    slug,
    title: row.title,
    category: row.category,
    city: row.city,
    region: cityMeta.region,
    country: cityMeta.country,
    timezone: cityMeta.timezone,
    lat: Number((cityMeta.lat + offsetLat).toFixed(4)),
    lng: Number((cityMeta.lng + offsetLng).toFixed(4)),
    baseNightlyMinor: row.priceUsd * 100,
    cleaningFeeMinor: Math.round(row.priceUsd * 0.32) * 100,
    currencyCode: 'USD',
    bedrooms: row.bedrooms,
    beds: Math.max(row.bedrooms, Math.ceil(row.guests / 2)),
    bathrooms: Math.max(1, Math.ceil(row.bedrooms * 0.85)),
    maxGuests: row.guests,
    minStayNights: row.priceUsd > 300 ? 3 : 2,
    rating: row.rating,
    reviewCount: row.reviewCount,
    images: rotateImages(pool, index),
    description,
    highlights,
    amenities,
    experienceTags: tags,
    instantBook: Boolean(row.instantBook),
    accessibilityFeatures: amenities.includes('step_free')
      ? ['Step-free entrance', 'Wide interior doorways']
      : [],
    houseRules: [
      'Check-in after 15:00 · Check-out by 11:00',
      'Quiet hours between 22:00 and 08:00',
      row.tags.includes('pet_friendly') ? 'Well-behaved pets welcome on request' : 'No pets allowed',
      'No parties or commercial events without host approval',
    ],
    cancellationPolicy: policies[index % policies.length],
    wifiMbps: row.wifiMbps,
    workspaceDetails: row.wifiMbps
      ? `Ergonomic chair, solid wood desk, natural daylight, and ${row.wifiMbps} Mbps fiber connection.`
      : undefined,
    hostId: row.hostId,
    selected: Boolean(row.selected),
    specialOffer: row.offerPct
      ? {
          discountPercent: row.offerPct,
          label: `Last-minute stay offer: ${row.offerPct}% off`,
          validUntil: '2027-03-31',
        }
      : undefined,
    status: row.status ?? 'published',
    rejectionReason:
      row.status === 'rejected'
        ? 'Exterior photos did not match declared category.'
        : undefined,
    createdAt: `2026-${String(((index % 11) + 1)).padStart(2, '0')}-01T10:00:00Z`,
    isDemo: true,
  };
}

export const SEED_PROPERTIES: Property[] = COMPACT_SEEDS.map((row, idx) =>
  expandSeedProperty(row, idx)
);
