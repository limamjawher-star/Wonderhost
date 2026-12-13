import { z } from 'zod';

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
    timezone: z.string().min(3, 'Timezone is required.'),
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
    photos: z.array(z.string().min(1)).min(1, 'Add at least one photo URL or sample.'),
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
    blockedInitialDates: z.array(z.string()),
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
  rating: z.number().min(1).max(5),
  authorLocation: z.string().min(2, 'Please enter your city or country.'),
  comment: z.string().min(15, 'Please write at least 15 characters about your stay.').max(1000),
});
