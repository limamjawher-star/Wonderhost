import { z } from 'zod';
import type { Property } from '@/data/types';
import { parseIsoDateUtc } from './dates';
import { validateSeasonalRates } from './pricing';
import { convertMinorUnits } from './currency';

export function isValidTimezone(value: string): boolean {
  try { new Intl.DateTimeFormat('en', { timeZone: value.trim() }); return Boolean(value.trim()); } catch { return false; }
}

export function isListingPhoto(value: string): boolean {
  // Stable same-origin private media references are authorized again by Storage RLS.
  if (/^\/api\/media\/property\?path=(?:[0-9a-f-]{36}%2[fF]){2}[0-9a-f-]{36}\.(?:jpg|jpeg|png|webp)$/i.test(value)) return true;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(value)) return true;
  if (/^\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp)$/i.test(value) && !value.includes('..')) return true;
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; } catch { return false; }
}

export const signInSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(4, 'Password must be at least 4 characters.'),
});

export const signUpSchema = z.object({
  name: z.string().min(2, 'Please enter your full name.'),
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(4, 'Password must be at least 4 characters.'),
  role: z.enum(['traveler', 'host']),
});

export const connectedSignInSchema = z.object({
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const connectedSignUpSchema = z.object({
  name: z.string().min(2, 'Please enter your full name.').max(100),
  email: z.string().email('Please enter a valid email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, 'Password must be at least 8 characters.'),
    confirmPassword: z.string().min(8, 'Please confirm your password.'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const onboardingStepSchemas = [
  // Step 1: Type
  z.object({
    category: z.enum([
      'villa',
      'apartment',
      'chalet',
      'guesthouse',
      'boutique_hotel',
      'cabin',
      'beachfront',
      'unique_stay',
    ]),
  }),
  // Step 2: Location
  z.object({
    city: z.string().min(2, 'City is required.'),
    region: z.string().min(2, 'Region or state is required.'),
    country: z.string().min(2, 'Country is required.'),
    timezone: z.string().trim().refine(isValidTimezone, 'Enter a valid IANA timezone.'),
  }),
  // Step 3: Details
  z.object({
    title: z.string().min(5, 'Title should be at least 5 characters.'),
    bedrooms: z.coerce.number().int().min(1).max(20),
    beds: z.coerce.number().int().min(1).max(30),
    bathrooms: z.coerce.number().int().min(1).max(20),
  }),
  // Step 4: Capacity
  z.object({
    maxGuests: z.coerce.number().int().min(1).max(24),
    minStayNights: z.coerce.number().int().min(1).max(30),
  }),
  // Step 5: Amenities
  z.object({
    amenities: z.array(z.string()).min(1, 'Select at least one amenity.'),
    wifiMbps: z.coerce.number().int().min(0).max(2000).optional(),
  }),
  // Step 6: Photos
  z.object({
    photos: z.array(z.string().refine(isListingPhoto, 'Use a valid HTTPS image URL or upload a photo.')).min(1, 'Add at least one photo.').max(20),
  }),
  // Step 7: Description
  z.object({
    description: z.string().min(30, 'Description must be at least 30 characters.'),
    highlights: z.array(z.string().min(3)).min(1, 'Add at least one highlight.'),
  }),
  // Step 8: Pricing
  z.object({
    nightlyUsd: z.coerce.number().min(15, 'Minimum nightly rate is $15.').max(10000),
    cleaningFeeUsd: z.coerce.number().min(0).max(2000),
  }),
  // Step 9: Availability
  z.object({
    instantBook: z.boolean(),
    blockedInitialDates: z.array(z.string().refine(value => Boolean(parseIsoDateUtc(value)), 'Invalid blocked date.')),
  }),
  // Step 10: House rules
  z.object({
    cancellationPolicy: z.enum(['flexible', 'moderate', 'strict']),
    houseRules: z.array(z.string().min(3)).min(1, 'Add at least one house rule.'),
  }),
  // Step 11: Review & submit
  z.object({
    confirmDemoTruthfulness: z.literal(true, {
      message: 'Please confirm listing accuracy before submitting for review.',
    }),
  }),
];

export const bookingRequestSchema = z.object({
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a check-in date.'),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Select a check-out date.'),
  adults: z.number().int().min(1),
  children: z.number().int().min(0),
  infants: z.number().int().min(0),
  guestName: z.string().min(2, 'Please provide your name.'),
  guestEmail: z.string().email('Please provide a valid email.'),
  messageToHost: z.string().max(600).optional(),
});

export const reviewSubmissionSchema = z.object({
  rating: z.number().int().min(1).max(5),
  authorLocation: z.string().trim().min(2, 'Please enter your city or country.').max(100),
  comment: z.string().trim().min(15, 'Please write at least 15 characters about your stay.').max(1000),
});

/** Shared guard for the wizard, dashboard draft submission and moderation. */
export function listingSubmissionError(property: Property): string | null {
  const payloads = [
    {category:property.category},
    {city:property.city.trim(),region:property.region.trim(),country:property.country.trim(),timezone:property.timezone},
    {title:property.title.trim(),bedrooms:property.bedrooms,beds:property.beds,bathrooms:property.bathrooms},
    {maxGuests:property.maxGuests,minStayNights:property.minStayNights},
    {amenities:property.amenities,wifiMbps:property.wifiMbps},
    {photos:property.images},
    {description:property.description.trim(),highlights:property.highlights},
    {nightlyUsd:convertMinorUnits(property.baseNightlyMinor,property.currencyCode,'USD')/100,cleaningFeeUsd:convertMinorUnits(property.cleaningFeeMinor,property.currencyCode,'USD')/100},
    {instantBook:property.instantBook,blockedInitialDates:[]},
    {cancellationPolicy:property.cancellationPolicy,houseRules:property.houseRules},
  ];
  for (let i=0;i<payloads.length;i++) {
    const result=onboardingStepSchemas[i].safeParse(payloads[i]);
    if (!result.success) return result.error.issues[0]?.message ?? 'Complete the listing details.';
  }
  if (!validateSeasonalRates(property.seasonalRates ?? [])) return 'Seasonal rates must be valid and non-overlapping.';
  return null;
}
