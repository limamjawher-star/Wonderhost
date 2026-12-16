import type { Locale } from '@/data/types';

export interface Dictionary {
  // Brand & Common
  brandTagline: string;
  demoBannerFooter: string;
  demoListingBadge: string;
  selectBadge: string;
  localProfileLabel: string;
  loading: string;
  save: string;
  cancel: string;
  close: string;
  clearAll: string;
  apply: string;
  edit: string;
  delete: string;
  back: string;
  next: string;
  submit: string;
  copyLink: string;
  linkCopied: string;
  // Navigation & Notifications
  navExplore: string;
  navSelect: string;
  navFavorites: string;
  navTrips: string;
  navAccount: string;
  navHostCta: string;
  navHostDashboard: string;
  navAdmin: string;
  navSignIn: string;
  navSignOut: string;
  navNotifications: string;
  notificationsEmpty: string;
  markAllRead: string;
  unreadCountLabel: string;
  // Search Bar
  searchDestinationLabel: string;
  searchDestinationPlaceholder: string;
  searchAnywhere: string;
  searchCheckIn: string;
  searchCheckOut: string;
  searchAddDates: string;
  searchGuests: string;
  searchAddGuests: string;
  searchButton: string;
  searchCompactDates: string;
  searchCompactGuests: string;
  guestSingular: string;
  guestPlural: string;
  adultsLabel: string;
  adultsSub: string;
  childrenLabel: string;
  childrenSub: string;
  infantsLabel: string;
  infantsSub: string;
  // Categories
  cat_all: string;
  cat_villa: string;
  cat_apartment: string;
  cat_chalet: string;
  cat_guesthouse: string;
  cat_boutique_hotel: string;
  cat_cabin: string;
  cat_beachfront: string;
  cat_unique_stay: string;
  // Experiences
  exp_romantic: string;
  exp_family: string;
  exp_digital_detox: string;
  exp_remote_work: string;
  exp_nature: string;
  exp_luxury: string;
  exp_beach: string;
  exp_mountain: string;
  exp_pet_friendly: string;
  exp_last_minute: string;
  // Amenities
  am_wifi: string;
  am_pool: string;
  am_ac: string;
  am_free_parking: string;
  am_kitchen: string;
  am_pet_friendly: string;
  am_workspace: string;
  am_beachfront: string;
  am_fireplace: string;
  am_washer: string;
  am_ev_charger: string;
  am_step_free: string;
  // Homepage
  heroHeadline: string;
  heroSubtitle: string;
  destinationExplore: string;
  localBetaTitle: string;
  localBetaBody: string;
  catalogUnavailable:string;
  moreDestinations:string;
  fewerDestinations:string;
  previousMonth: string;
  nextMonth: string;
  invalidListingPhoto: string;
  photoCredits:string;
  stayTotalEstimate:string;
  stayTotalUnavailable:string;
  connectedPilotFooter:string;
  familyTrip: string;
  summerTrip: string;
  returnHomeTrip: string;
  indicativeFx: string;
  bookingBetaNotice: string;
  heroCta: string;
  sectionCategoriesTitle: string;
  sectionExperiencesTitle: string;
  sectionRecentlyViewedTitle: string;
  sectionExceptionalTitle: string;
  sectionExceptionalSub: string;
  sectionDestinationsTitle: string;
  sectionWeekendTitle: string;
  sectionRomanticTitle: string;
  sectionNatureTitle: string;
  sectionBeachfrontTitle: string;
  sectionRemoteWorkTitle: string;
  sectionLastMinuteTitle: string;
  sectionViewAll: string;
  becomeHostEyebrow: string;
  becomeHostTitle: string;
  becomeHostBody: string;
  becomeHostCta: string;
  // Search Results
  resultsEyebrow: string;
  resultsHeadingIn: string;
  resultsHeadingWorldwide: string;
  resultsSubtitle: string;
  resultsAvailableCount: string;
  resultsShownOfTotal: string;
  saveThisSearch: string;
  searchSaved: string;
  filtersButton: string;
  sortByLabel: string;
  sortRecommended: string;
  sortPriceAsc: string;
  sortPriceDesc: string;
  sortRatingDesc: string;
  sortNewest: string;
  mapButton: string;
  hideMapButton: string;
  loadMore: string;
  emptyResultsTitle: string;
  emptyResultsBody: string;
  clearFilters: string;
  // Filters Modal
  filtersTitle: string;
  priceRangeLabel: string;
  minPriceLabel: string;
  maxPriceLabel: string;
  propertyTypeLabel: string;
  bedroomsLabel: string;
  bathroomsLabel: string;
  guestsCapacityLabel: string;
  anyOption: string;
  amenitiesLabel: string;
  instantBookLabel: string;
  instantBookDesc: string;
  accessibilityLabel: string;
  accessibilityDesc: string;
  showResultsCount: string;
  // Property Card
  bedroomSingular: string;
  bedroomPlural: string;
  upToGuests: string;
  fromPrice: string;
  perNight: string;
  newListing: string;
  offerOff: string;
  // Property Detail
  shareButton: string;
  saveButton: string;
  savedButton: string;
  showAllPhotos: string;
  hostedBy: string;
  guestsMeta: string;
  bedroomsMeta: string;
  bedsMeta: string;
  bathsMeta: string;
  highlightsTitle: string;
  aboutStayTitle: string;
  amenitiesTitle: string;
  workspaceSectionTitle: string;
  availabilityTitle: string;
  availabilityLegendAvailable: string;
  availabilityLegendUnavailable: string;
  availabilityLegendSelected: string;
  houseRulesTitle: string;
  cancellationTitle: string;
  reviewsTitle: string;
  reportReview: string;
  reportSubmitted: string;
  writeReview: string;
  reviewSubmitted: string;
  yourReviewComment: string;
  yourRating: string;
  yourCityCountry: string;
  submitReviewBtn: string;
  alreadyReviewed: string;
  locationTitle: string;
  similarStaysTitle: string;
  // Booking Widget
  bookingCardSubtitle: string;
  nightsBreakdown: string;
  offerDiscountLine: string;
  cleaningFeeLine: string;
  taxesLine: string;
  serviceFeeLine: string;
  totalLine: string;
  requestToBook: string;
  demoRequestTag: string;
  connectedBookingTitle: string;
  connectedBookingBody: string;
  connectedFavoritesSubtitle: string;
  locationPending: string;
  bookingConfirmedTitle: string;
  bookingConfirmedBody: string;
  viewMyTrips: string;
  errSelectDates: string;
  errPastDate: string;
  errCheckOutBeforeIn: string;
  errMinStay: string;
  errMaxStay: string;
  errMaxGuests: string;
  errDatesUnavailable: string;
  minStayNote: string;
  // Auth & Account
  demoAuthBanner: string;
  signInTitle: string;
  createAccountTitle: string;
  forgotPasswordTitle: string;
  emailLabel: string;
  passwordLabel: string;
  fullNameLabel: string;
  signInBtn: string;
  createAccountBtn: string;
  resetPasswordBtn: string;
  quickDemoAccounts: string;
  accountTitle: string;
  tabOverview: string;
  tabUpcomingTrips: string;
  tabPastTrips: string;
  tabSavedSearches: string;
  tabMessages: string;
  tabNotifications: string;
  tabProfile: string;
  favoritesTitle: string;
  favoritesSubtitle: string;
  favoritesEmpty: string;
  rerunSearch: string;
  noTripsTitle: string;
  noTripsBody: string;
  cancelReservation: string;
  becomeHostNow: string;
  activateHostProfile: string;
  hostProfileCreated: string;
  // Host
  hostLandingHeadline: string;
  hostLandingSub: string;
  hostStartOnboarding: string;
  hostGoDashboard: string;
  pricingProvisionalNote: string;
  perMonth: string;
  perYear: string;
  onboardingTitle: string;
  stepOf: string;
  saveDraft: string;
  submitForReview: string;
  pendingReviewNotice: string;
  hostDashTitle: string;
  collectedRevenueLabel: string;
  collectedRevenueZeroNote: string;
  reservationValueLabel: string;
  seasonalRatesLabel: string;
  addSeasonalRate: string;
  editPropertyLabel: string;
  setAsCoverPhoto: string;
  coverPhotoBadge: string;
  moveEarlier: string;
  moveLater: string;
  confirmBookingAction: string;
  markCompletedAction: string;
  // Admin
  adminDemoBanner: string;
  adminTitle: string;
  approveAction: string;
  requestChangesAction: string;
  rejectAction: string;
  suspendAction: string;
  // Footer
  footerCompany: string;
  footerSupport: string;
  footerHosting: string;
  footerLegal: string;
  footerAbout: string;
  footerContact: string;
  footerJournal: string;
  footerHelp: string;
  footerCancellation: string;
  footerSafety: string;
  footerBecomeHost: string;
  footerHostResources: string;
  footerHostDashboard: string;
  footerPrivacy: string;
  footerTerms: string;
  footerCookies: string;
  footerStatus: string;
  draftTemplateNote: string;
  demoRatesNote: string;
  contactSuccessNotice: string;
  // Mobile nav
  mobileExplore: string;
  mobileFavorites: string;
  mobileTrips: string;
  mobileProfile: string;
}

const en: Dictionary = {
  brandTagline: 'Wonderful stays across Tunisia.',
  demoBannerFooter: 'Sample listings for preview. No real reservations or payments are processed.',
  demoListingBadge: 'Sample listing',
  selectBadge: 'WonderHost Select',
  localProfileLabel: 'Local profile',
  loading: 'Loading...',
  save: 'Save',
  cancel: 'Cancel',
  close: 'Close',
  clearAll: 'Clear all',
  apply: 'Apply',
  edit: 'Edit',
  delete: 'Delete',
  back: 'Back',
  next: 'Next',
  submit: 'Submit',
  copyLink: 'Copy link',
  linkCopied: 'Link copied to clipboard',
  navExplore: 'Explore stays',
  navSelect: 'Select',
  navFavorites: 'Favorites',
  navTrips: 'Trips',
  navAccount: 'Account',
  navHostCta: 'Become a host',
  navHostDashboard: 'Host dashboard',
  navAdmin: 'Admin',
  navSignIn: 'Sign in',
  navSignOut: 'Sign out',
  navNotifications: 'Notifications',
  notificationsEmpty: 'You have no notifications yet.',
  markAllRead: 'Mark all read',
  unreadCountLabel: '{count} unread',
  searchDestinationLabel: 'Destination',
  searchDestinationPlaceholder: 'City or governorate in Tunisia',
  searchAnywhere: 'Anywhere in Tunisia',
  searchCheckIn: 'Check-in',
  searchCheckOut: 'Check-out',
  searchAddDates: 'Add dates',
  searchGuests: 'Guests',
  searchAddGuests: 'Add guests',
  searchButton: 'Search',
  searchCompactDates: 'Add dates',
  searchCompactGuests: 'Guests',
  guestSingular: 'guest',
  guestPlural: 'guests',
  adultsLabel: 'Adults',
  adultsSub: 'Ages 13 or above',
  childrenLabel: 'Children',
  childrenSub: 'Ages 2–12',
  infantsLabel: 'Infants',
  infantsSub: 'Under 2',
  cat_all: 'All',
  cat_villa: 'Villas',
  cat_apartment: 'Apartments',
  cat_chalet: 'Chalets',
  cat_guesthouse: 'Guesthouses',
  cat_boutique_hotel: 'Boutique hotels',
  cat_cabin: 'Cabins',
  cat_beachfront: 'Beachfront',
  cat_unique_stay: 'Unique stays',
  exp_romantic: 'Romantic getaway',
  exp_family: 'Family vacation',
  exp_digital_detox: 'Digital detox',
  exp_remote_work: 'Remote working',
  exp_nature: 'Nature escape',
  exp_luxury: 'Luxury retreat',
  exp_beach: 'Beach vacation',
  exp_mountain: 'Mountain escape',
  exp_pet_friendly: 'Pet-friendly',
  exp_last_minute: 'Last-minute',
  am_wifi: 'High-speed Wi-Fi',
  am_pool: 'Swimming pool',
  am_ac: 'Air conditioning',
  am_free_parking: 'Free parking',
  am_kitchen: 'Full kitchen',
  am_pet_friendly: 'Pet friendly',
  am_workspace: 'Dedicated workspace',
  am_beachfront: 'Beachfront access',
  am_fireplace: 'Fireplace',
  am_washer: 'Washer',
  am_ev_charger: 'EV charger',
  am_step_free: 'Step-free access',
  heroHeadline: 'Discover Tunisia, one stay at a time.',
  heroSubtitle: 'Find villas, apartments and guesthouses across Tunisia, whether you live here or are coming home.',
  destinationExplore: "Find stays",
  localBetaTitle: "WonderHost is welcoming local hosts",
  catalogUnavailable: "The catalog is temporarily unavailable.",
  moreDestinations: "Explore all destinations",
  fewerDestinations: "Show fewer destinations",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  invalidListingPhoto: "Enter a valid photo URL.",
  photoCredits: "Destination photography credits",
  stayTotalEstimate: "Estimated total · {count} nights, including fees and estimated taxes",
  stayTotalUnavailable: "Select available dates on the stay page for a total.",
  connectedPilotFooter: "Controlled pilot. Booking requests are not payments; online payments and payouts are disabled.",
  localBetaBody: "No published stays are available yet in this test. Explore destinations or help build the Tunisian catalog.",
  familyTrip: "Family holidays",
  summerTrip: "Coastal stays",
  returnHomeTrip: "Longer stays and remote work",
  indicativeFx: "Indicative conversion",
  bookingBetaNotice: "Internal beta: no payment is collected and a test request does not authorize a real stay. If arriving from abroad, share your expected arrival time with the host.",
  heroCta: 'Explore all stays',
  sectionCategoriesTitle: 'Browse by stay type',
  sectionExperiencesTitle: 'Curated by experience',
  sectionRecentlyViewedTitle: 'Recently viewed',
  sectionExceptionalTitle: 'Exceptional stays',
  sectionExceptionalSub: 'Architectural homes, tranquil riads, and coastal villas reviewed for quality.',
  sectionDestinationsTitle: 'Explore Tunisia',
  sectionWeekendTitle: 'Weekend escapes',
  sectionRomanticTitle: 'Romantic retreats',
  sectionNatureTitle: 'Nature escapes',
  sectionBeachfrontTitle: 'Beachfront living',
  sectionRemoteWorkTitle: 'Remote working stays',
  sectionLastMinuteTitle: 'Last-minute escapes',
  sectionViewAll: 'Explore more',
  becomeHostEyebrow: 'HOST ON WONDERHOST',
  becomeHostTitle: 'Turn your property into a destination.',
  becomeHostBody: 'Present your home with editorial photography, transparent pricing, and a dedicated booking storefront.',
  becomeHostCta: 'Become a WonderHost',
  resultsEyebrow: 'STAYS',
  resultsHeadingIn: 'Exceptional stays in {destination}',
  resultsHeadingWorldwide: 'Exceptional stays in Tunisia',
  resultsSubtitle: 'Discover handpicked villas, peaceful retreats and remarkable homes.',
  resultsAvailableCount: '{count} stays available',
  resultsShownOfTotal: '{shown} stays shown of {total}',
  saveThisSearch: 'Save this search',
  searchSaved: 'Search saved',
  filtersButton: 'Filters',
  sortByLabel: 'Sort by',
  sortRecommended: 'Recommended',
  sortPriceAsc: 'Price: low to high',
  sortPriceDesc: 'Price: high to low',
  sortRatingDesc: 'Highest rated',
  sortNewest: 'Newest',
  mapButton: 'Map',
  hideMapButton: 'Grid',
  loadMore: 'Show 12 more stays',
  emptyResultsTitle: 'No matching stays found',
  emptyResultsBody: 'Try adjusting your destination, dates, or clearing active filters to see all available stays.',
  clearFilters: 'Clear filters',
  filtersTitle: 'Filters',
  priceRangeLabel: 'Nightly price range',
  minPriceLabel: 'Minimum',
  maxPriceLabel: 'Maximum',
  propertyTypeLabel: 'Property type',
  bedroomsLabel: 'Minimum bedrooms',
  bathroomsLabel: 'Minimum bathrooms',
  guestsCapacityLabel: 'Minimum guests',
  anyOption: 'Any',
  amenitiesLabel: 'Amenities',
  instantBookLabel: 'Instant booking',
  instantBookDesc: 'Stays configured for immediate confirmation on open dates.',
  accessibilityLabel: 'Accessibility features',
  accessibilityDesc: 'Step-free entrance and accessible pathways.',
  showResultsCount: 'Show {count} results',
  bedroomSingular: 'bedroom',
  bedroomPlural: 'bedrooms',
  upToGuests: 'up to {count} guests',
  fromPrice: 'From',
  perNight: '/ night',
  newListing: 'New',
  offerOff: '{percent}% off',
  shareButton: 'Share',
  saveButton: 'Save',
  savedButton: 'Saved',
  showAllPhotos: 'View all photos',
  hostedBy: 'Hosted by {name}',
  guestsMeta: '{count} guests',
  bedroomsMeta: '{count} bedrooms',
  bedsMeta: '{count} beds',
  bathsMeta: '{count} baths',
  highlightsTitle: 'Stay highlights',
  aboutStayTitle: 'About this stay',
  amenitiesTitle: 'What this place offers',
  workspaceSectionTitle: 'Remote work readiness',
  availabilityTitle: 'Availability',
  availabilityLegendAvailable: 'Available',
  availabilityLegendUnavailable: 'Booked or blocked',
  availabilityLegendSelected: 'Selected',
  houseRulesTitle: 'House rules',
  cancellationTitle: 'Cancellation policy',
  reviewsTitle: 'Guest reviews',
  reportReview: 'Report',
  reportSubmitted: 'Reported to moderation queue',
  writeReview: 'Write a review',
  reviewSubmitted: 'Review published to this stay.',
  yourReviewComment: 'Share how your stay went',
  yourRating: 'Your rating',
  yourCityCountry: 'Your city & country',
  submitReviewBtn: 'Publish review',
  alreadyReviewed: 'Review submitted',
  locationTitle: 'Location',
  similarStaysTitle: 'Similar stays nearby',
  bookingCardSubtitle: 'Transparent total price before you request',
  nightsBreakdown: '{price} × {nights} nights',
  offerDiscountLine: 'Special offer discount',
  cleaningFeeLine: 'Cleaning fee',
  taxesLine: 'Estimated taxes',
  serviceFeeLine: 'WonderHost service fee',
  totalLine: 'Total',
  requestToBook: 'Request to book',
  demoRequestTag: 'Reservation request',
  connectedBookingTitle: "Reservation received. No payment taken.",
  connectedBookingBody: "Your reservation is recorded in your account and available to the host. Check Trips for its current status.",
  connectedFavoritesSubtitle: "Your saved stays are linked to your account.",
  locationPending: "Map location has not been verified.",
  bookingConfirmedTitle: 'Reservation request saved locally. No payment taken.',
  bookingConfirmedBody: 'Your reservation request is saved in this browser under Trips and sent to the host workspace.',
  viewMyTrips: 'View my trips',
  errSelectDates: 'Please select both check-in and check-out dates.',
  errPastDate: 'Check-in cannot be in the past.',
  errCheckOutBeforeIn: 'Check-out must be at least 1 night after check-in.',
  errMinStay: 'This property requires a minimum stay of {nights} nights.',
  errMaxStay: 'A stay cannot exceed {nights} nights.',
  errMaxGuests: 'This stay accommodates up to {max} guests (excluding infants).',
  errDatesUnavailable: 'Selected dates include unavailable or blocked nights.',
  minStayNote: 'Minimum stay: {nights} nights',
  demoAuthBanner: 'Local browser session. Account data is saved on this device only.',
  signInTitle: 'Sign in to WonderHost',
  createAccountTitle: 'Create your account',
  forgotPasswordTitle: 'Reset password',
  emailLabel: 'Email address',
  passwordLabel: 'Password',
  fullNameLabel: 'Full name',
  signInBtn: 'Sign in',
  createAccountBtn: 'Create account',
  resetPasswordBtn: 'Send reset notice',
  quickDemoAccounts: 'Sample traveler & host profiles',
  accountTitle: 'Traveler account',
  tabOverview: 'Overview',
  tabUpcomingTrips: 'Upcoming trips',
  tabPastTrips: 'Past trips',
  tabSavedSearches: 'Saved searches',
  tabMessages: 'Messages',
  tabNotifications: 'Notifications',
  tabProfile: 'Profile & preferences',
  favoritesTitle: 'Saved stays',
  favoritesSubtitle: 'Saved stays are stored locally in this browser for your trip planning.',
  favoritesEmpty: 'No saved stays yet. Tap the heart on any property to keep it here.',
  rerunSearch: 'Run search',
  noTripsTitle: 'No trips recorded yet',
  noTripsBody: 'Explore stays and submit a reservation request to manage your itinerary here.',
  cancelReservation: 'Cancel request',
  becomeHostNow: 'Start hosting on WonderHost',
  activateHostProfile: 'Activate host profile',
  hostProfileCreated: 'Host profile created. You can now publish listings.',
  hostLandingHeadline: 'Turn your property into a destination.',
  hostLandingSub: 'Manage your Tunisian accommodation and welcome travelers from home and abroad.',
  hostStartOnboarding: 'List your property',
  hostGoDashboard: 'Open host dashboard',
  pricingProvisionalNote: 'Provisional pricing. Billing is inactive.',
  perMonth: '/ month',
  perYear: '/ year',
  onboardingTitle: 'List your property',
  stepOf: 'Step {step} of {total}',
  saveDraft: 'Save draft',
  submitForReview: 'Submit for review',
  pendingReviewNotice: 'Submitted listings enter review and must be approved in Admin before appearing publicly.',
  hostDashTitle: 'Host management workspace',
  collectedRevenueLabel: 'Collected revenue',
  collectedRevenueZeroNote: 'Online payments and payouts are inactive ($0 collected).',
  reservationValueLabel: 'Reservation quote value',
  seasonalRatesLabel: 'Seasonal nightly rates',
  addSeasonalRate: 'Add seasonal rate',
  editPropertyLabel: 'Edit listing',
  setAsCoverPhoto: 'Set as cover',
  coverPhotoBadge: 'Cover photo',
  moveEarlier: 'Move earlier',
  moveLater: 'Move later',
  confirmBookingAction: 'Confirm',
  markCompletedAction: 'Mark completed',
  adminDemoBanner: 'Local moderation workspace. Changes update browser storage only.',
  adminTitle: 'Platform administration',
  approveAction: 'Approve',
  requestChangesAction: 'Request changes',
  rejectAction: 'Reject',
  suspendAction: 'Suspend',
  footerCompany: 'Company',
  footerSupport: 'Support',
  footerHosting: 'Hosting',
  footerLegal: 'Legal',
  footerAbout: 'About WonderHost',
  footerContact: 'Contact',
  footerJournal: 'Travel journal',
  footerHelp: 'Help center',
  footerCancellation: 'Cancellation information',
  footerSafety: 'Safety and trust',
  footerBecomeHost: 'Become a host',
  footerHostResources: 'Host resources',
  footerHostDashboard: 'Host dashboard',
  footerPrivacy: 'Privacy policy',
  footerTerms: 'Terms of service',
  footerCookies: 'Cookie policy',
  footerStatus: 'Feature status',
  draftTemplateNote: 'Draft template',
  demoRatesNote: 'Estimated exchange rates for display only (not live FX).',
  contactSuccessNotice: 'Your inquiry has been saved locally.',
  mobileExplore: 'Explore',
  mobileFavorites: 'Favorites',
  mobileTrips: 'Trips',
  mobileProfile: 'Profile',
};

const fr: Dictionary = {
  ...en,
  brandTagline: 'Des séjours d’exception en Tunisie.',
  demoBannerFooter: 'Annonces d’exemple à titre d’aperçu. Aucune réservation ni transaction financière réelle.',
  demoListingBadge: 'Annonce exemple',
  selectBadge: 'WonderHost Select',
  localProfileLabel: 'Profil local',
  loading: 'Chargement...',
  save: 'Enregistrer',
  cancel: 'Annuler',
  close: 'Fermer',
  clearAll: 'Tout effacer',
  apply: 'Appliquer',
  edit: 'Modifier',
  delete: 'Supprimer',
  back: 'Retour',
  next: 'Suivant',
  submit: 'Envoyer',
  copyLink: 'Copier le lien',
  linkCopied: 'Lien copié dans le presse-papiers',
  navExplore: 'Explorer',
  navSelect: 'Select',
  navFavorites: 'Favoris',
  navTrips: 'Voyages',
  navAccount: 'Compte',
  navHostCta: 'Devenir hôte',
  navHostDashboard: 'Espace hôte',
  navAdmin: 'Administration',
  navSignIn: 'Connexion',
  navSignOut: 'Déconnexion',
  navNotifications: 'Notifications',
  notificationsEmpty: 'Aucune notification pour le moment.',
  markAllRead: 'Tout marquer lu',
  unreadCountLabel: '{count} non lues',
  searchDestinationLabel: 'Destination',
  searchDestinationPlaceholder: 'Ville ou gouvernorat en Tunisie',
  searchAnywhere: 'Toute la Tunisie',
  searchCheckIn: 'Arrivée',
  searchCheckOut: 'Départ',
  searchAddDates: 'Ajouter des dates',
  searchGuests: 'Voyageurs',
  searchAddGuests: 'Ajouter des voyageurs',
  searchButton: 'Rechercher',
  searchCompactDates: 'Ajouter des dates',
  searchCompactGuests: 'Voyageurs',
  guestSingular: 'voyageur',
  guestPlural: 'voyageurs',
  adultsLabel: 'Adultes',
  adultsSub: '13 ans et plus',
  childrenLabel: 'Enfants',
  childrenSub: '2 à 12 ans',
  infantsLabel: 'Bébés',
  infantsSub: 'Moins de 2 ans',
  cat_all: 'Tous',
  cat_villa: 'Villas',
  cat_apartment: 'Appartements',
  cat_chalet: 'Chalets',
  cat_guesthouse: 'Maisons d’hôtes',
  cat_boutique_hotel: 'Hôtels boutique',
  cat_cabin: 'Cabanes',
  cat_beachfront: 'Bord de mer',
  cat_unique_stay: 'Séjours uniques',
  exp_romantic: 'Escapade romantique',
  exp_family: 'Vacances en famille',
  exp_digital_detox: 'Déconnexion',
  exp_remote_work: 'Télétravail',
  exp_nature: 'Pleine nature',
  exp_luxury: 'Retraite luxe',
  exp_beach: 'Plage & soleil',
  exp_mountain: 'Montagne',
  exp_pet_friendly: 'Animaux acceptés',
  exp_last_minute: 'Dernière minute',
  am_wifi: 'Wi-Fi haut débit',
  am_pool: 'Piscine',
  am_ac: 'Climatisation',
  am_free_parking: 'Parking gratuit',
  am_kitchen: 'Cuisine équipée',
  am_pet_friendly: 'Animaux acceptés',
  am_workspace: 'Espace de travail',
  am_beachfront: 'Accès plage',
  am_fireplace: 'Cheminée',
  am_washer: 'Lave-linge',
  am_ev_charger: 'Borne VE',
  am_step_free: 'Accès de plain-pied',
  heroHeadline: 'Redécouvrez la Tunisie, un séjour à la fois.',
  heroSubtitle: 'Trouvez des villas, appartements et maisons d’hôtes en Tunisie, que vous y viviez ou que vous rentriez au pays.',
  destinationExplore: "Explorer",
  localBetaTitle: "WonderHost accueille les hôtes tunisiens",
  catalogUnavailable: "Le catalogue est temporairement indisponible.",
  moreDestinations: "Explorer toutes les destinations",
  fewerDestinations: "Afficher moins de destinations",
  previousMonth: "Mois précédent",
  nextMonth: "Mois suivant",
  invalidListingPhoto: "Saisissez une adresse de photo valide.",
  photoCredits: "Crédits des photographies",
  stayTotalEstimate: "Total estimé · {count} nuits, frais et taxes estimées inclus",
  stayTotalUnavailable: "Sélectionnez des dates disponibles pour obtenir le total.",
  connectedPilotFooter: "Phase pilote contrôlée. Les demandes de réservation ne sont pas des paiements. Paiements en ligne désactivés.",
  localBetaBody: "Aucun logement publié pour le moment dans ce test. Explorez les destinations ou proposez votre hébergement.",
  familyTrip: "Vacances en famille",
  summerTrip: "Séjours en bord de mer",
  returnHomeTrip: "Longs séjours et télétravail",
  indicativeFx: "Conversion indicative",
  bookingBetaNotice: "Bêta interne : aucun paiement et aucun séjour réel ne sont autorisés par une demande de test. Si vous arrivez de l’étranger, indiquez votre heure d’arrivée à l’hôte.",
  heroCta: 'Explorer les logements',
  sectionCategoriesTitle: 'Explorer par type de séjour',
  sectionExperiencesTitle: 'Selon vos envies',
  sectionRecentlyViewedTitle: 'Vus récemment',
  sectionExceptionalTitle: 'Séjours d’exception',
  sectionExceptionalSub: 'Maisons d’architecte, riads paisibles et villas côtières sélectionnés pour leur caractère.',
  sectionDestinationsTitle: 'Explorez la Tunisie',
  sectionWeekendTitle: 'Escapades le temps d’un week-end',
  sectionRomanticTitle: 'Retraites romantiques',
  sectionNatureTitle: 'Évasions nature',
  sectionBeachfrontTitle: 'Les pieds dans l’eau',
  sectionRemoteWorkTitle: 'Idéal pour télétravailler',
  sectionLastMinuteTitle: 'Offres de dernière minute',
  sectionViewAll: 'Voir plus',
  becomeHostEyebrow: 'HÉBERGER SUR WONDERHOST',
  becomeHostTitle: 'Transformez votre propriété en destination.',
  becomeHostBody: 'Valorisez votre lieu avec une présentation éditoriale, des tarifs transparents et une vitrine dédiée.',
  becomeHostCta: 'Devenir hôte',
  resultsEyebrow: 'LOGEMENTS',
  resultsHeadingIn: 'Nos logements à {destination}',
  resultsHeadingWorldwide: 'Nos logements d’exception en Tunisie',
  resultsSubtitle: 'Maisons de charme, villas les pieds dans l’eau et retraites de caractère.',
  resultsAvailableCount: '{count} logements disponibles',
  resultsShownOfTotal: '{shown} logements affichés sur {total}',
  saveThisSearch: 'Enregistrer cette recherche',
  searchSaved: 'Recherche enregistrée',
  filtersButton: 'Filtres',
  sortByLabel: 'Trier par',
  sortRecommended: 'Recommandés',
  sortPriceAsc: 'Prix croissant',
  sortPriceDesc: 'Prix décroissant',
  sortRatingDesc: 'Mieux notés',
  sortNewest: 'Nouveautés',
  mapButton: 'Carte',
  hideMapButton: 'Grille',
  loadMore: 'Afficher 12 logements de plus',
  emptyResultsTitle: 'Aucun logement correspondant',
  emptyResultsBody: 'Modifiez votre destination, vos dates ou réinitialisez les filtres actifs.',
  clearFilters: 'Réinitialiser les filtres',
  filtersTitle: 'Filtres',
  priceRangeLabel: 'Tarif par nuit',
  minPriceLabel: 'Minimum',
  maxPriceLabel: 'Maximum',
  propertyTypeLabel: 'Type de logement',
  bedroomsLabel: 'Chambres minimum',
  bathroomsLabel: 'Salles de bain minimum',
  guestsCapacityLabel: 'Voyageurs minimum',
  anyOption: 'Indifférent',
  amenitiesLabel: 'Équipements',
  instantBookLabel: 'Réservation directe',
  instantBookDesc: 'Logements configurés pour une confirmation immédiate aux dates libres.',
  accessibilityLabel: 'Accessibilité',
  accessibilityDesc: 'Entrée de plain-pied et accès facilité.',
  showResultsCount: 'Afficher {count} résultats',
  bedroomSingular: 'chambre',
  bedroomPlural: 'chambres',
  upToGuests: 'jusqu’à {count} voyageurs',
  fromPrice: 'À partir de',
  perNight: '/ nuit',
  newListing: 'Nouveau',
  offerOff: '-{percent}%',
  shareButton: 'Partager',
  saveButton: 'Enregistrer',
  savedButton: 'Enregistré',
  showAllPhotos: 'Voir toutes les photos',
  hostedBy: 'Proposé par {name}',
  guestsMeta: '{count} voyageurs',
  bedroomsMeta: '{count} chambres',
  bedsMeta: '{count} lits',
  bathsMeta: '{count} sdb',
  highlightsTitle: 'Points forts du séjour',
  aboutStayTitle: 'À propos de ce logement',
  amenitiesTitle: 'Équipements proposés',
  workspaceSectionTitle: 'Adapté au télétravail',
  availabilityTitle: 'Disponibilités',
  availabilityLegendAvailable: 'Disponible',
  availabilityLegendUnavailable: 'Réservé ou bloqué',
  availabilityLegendSelected: 'Sélectionné',
  houseRulesTitle: 'Règlement intérieur',
  cancellationTitle: 'Conditions d’annulation',
  reviewsTitle: 'Avis des voyageurs',
  reportReview: 'Signaler',
  reportSubmitted: 'Signalé à l’équipe de modération',
  writeReview: 'Laisser un avis',
  reviewSubmitted: 'Votre avis a été publié.',
  yourReviewComment: 'Partagez votre expérience',
  yourRating: 'Votre note',
  yourCityCountry: 'Votre ville et pays',
  submitReviewBtn: 'Publier l’avis',
  alreadyReviewed: 'Avis publié',
  locationTitle: 'Localisation',
  similarStaysTitle: 'Logements similaires à proximité',
  bookingCardSubtitle: 'Détail transparent avant votre demande',
  nightsBreakdown: '{price} × {nights} nuits',
  offerDiscountLine: 'Remise offre spéciale',
  cleaningFeeLine: 'Frais de ménage',
  taxesLine: 'Taxes estimées',
  serviceFeeLine: 'Frais de service WonderHost',
  totalLine: 'Total',
  requestToBook: 'Demander à réserver',
  demoRequestTag: 'Demande de réservation',
  connectedBookingTitle: "Réservation enregistrée. Aucun paiement effectué.",
  connectedBookingBody: "Votre réservation est enregistrée dans votre compte et accessible à l’hôte. Consultez Voyages pour suivre son statut.",
  connectedFavoritesSubtitle: "Vos hébergements favoris sont liés à votre compte.",
  locationPending: "La localisation sur la carte n’a pas été vérifiée.",
  bookingConfirmedTitle: 'Demande enregistrée localement. Aucun paiement effectué.',
  bookingConfirmedBody: 'Votre demande est sauvegardée localement dans Voyages et transmise à l’espace hôte.',
  viewMyTrips: 'Voir mes voyages',
  errSelectDates: 'Veuillez sélectionner une date d’arrivée et de départ.',
  errPastDate: 'La date d’arrivée ne peut pas être passée.',
  errCheckOutBeforeIn: 'Le départ doit être au moins 1 nuit après l’arrivée.',
  errMinStay: 'Ce logement exige un séjour minimum de {nights} nuits.',
  errMaxStay: 'Un séjour ne peut pas dépasser {nights} nuits.',
  errMaxGuests: 'Ce logement accueille au maximum {max} voyageurs (hors bébés).',
  errDatesUnavailable: 'Les dates choisies incluent des nuits indisponibles.',
  minStayNote: 'Séjour minimum : {nights} nuits',
  demoAuthBanner: 'Session locale dans votre navigateur. Les données sont enregistrées sur cet appareil.',
  signInTitle: 'Connexion à WonderHost',
  createAccountTitle: 'Créer votre compte',
  forgotPasswordTitle: 'Réinitialiser le mot de passe',
  emailLabel: 'Adresse e-mail',
  passwordLabel: 'Mot de passe',
  fullNameLabel: 'Nom complet',
  signInBtn: 'Se connecter',
  createAccountBtn: 'Créer le compte',
  resetPasswordBtn: 'Envoyer un avis de réinitialisation',
  quickDemoAccounts: 'Profils voyageur et hôte d’exemple',
  accountTitle: 'Compte voyageur',
  tabOverview: 'Aperçu',
  tabUpcomingTrips: 'Voyages à venir',
  tabPastTrips: 'Voyages passés',
  tabSavedSearches: 'Recherches enregistrées',
  tabMessages: 'Messages',
  tabNotifications: 'Notifications',
  tabProfile: 'Profil & préférences',
  favoritesTitle: 'Séjours favoris',
  favoritesSubtitle: 'Vos séjours favoris sont enregistrés localement dans ce navigateur.',
  favoritesEmpty: 'Aucun favori enregistré. Cliquez sur le cœur d’un logement pour l’ajouter ici.',
  rerunSearch: 'Relancer',
  noTripsTitle: 'Aucun voyage enregistré',
  noTripsBody: 'Explorez les logements et envoyez une demande de réservation pour la retrouver ici.',
  cancelReservation: 'Annuler la demande',
  becomeHostNow: 'Devenir hôte sur WonderHost',
  activateHostProfile: 'Activer mon profil hôte',
  hostProfileCreated: 'Profil hôte activé. Vous pouvez maintenant publier des annonces.',
  hostLandingHeadline: 'Transformez votre propriété en destination.',
  hostLandingSub: 'Tous les outils pour présenter des demeures de caractère, gérer vos disponibilités et accueillir des voyageurs.',
  hostStartOnboarding: 'Publier un logement',
  hostGoDashboard: 'Ouvrir l’espace hôte',
  pricingProvisionalNote: 'Tarifs provisoires. Facturation inactive.',
  perMonth: '/ mois',
  perYear: '/ an',
  onboardingTitle: 'Ajouter un logement',
  stepOf: 'Étape {step} sur {total}',
  saveDraft: 'Enregistrer le brouillon',
  submitForReview: 'Soumettre pour validation',
  pendingReviewNotice: 'Les annonces soumises passent en révision avant publication par l’administration.',
  hostDashTitle: 'Espace de gestion hôte',
  collectedRevenueLabel: 'Revenus encaissés',
  collectedRevenueZeroNote: 'Paiements et versements en ligne inactifs (0 $ encaissé).',
  reservationValueLabel: 'Valeur des réservations',
  seasonalRatesLabel: 'Tarifs saisonniers par nuit',
  addSeasonalRate: 'Ajouter un tarif saisonnier',
  editPropertyLabel: 'Modifier l’annonce',
  setAsCoverPhoto: 'Définir en couverture',
  coverPhotoBadge: 'Photo principale',
  moveEarlier: 'Monter',
  moveLater: 'Descendre',
  confirmBookingAction: 'Confirmer',
  markCompletedAction: 'Marquer terminé',
  adminDemoBanner: 'Espace de modération local. Les actions mettent à jour le stockage du navigateur uniquement.',
  adminTitle: 'Administration de la plateforme',
  approveAction: 'Approuver',
  requestChangesAction: 'Demander des modifications',
  rejectAction: 'Refuser',
  suspendAction: 'Suspendre',
  footerCompany: 'À propos',
  footerSupport: 'Support',
  footerHosting: 'Hôtes',
  footerLegal: 'Mentions légales',
  footerAbout: 'À propos de WonderHost',
  footerContact: 'Contact',
  footerJournal: 'Journal de voyage',
  footerHelp: 'Centre d’aide',
  footerCancellation: 'Informations d’annulation',
  footerSafety: 'Sécurité et confiance',
  footerBecomeHost: 'Devenir hôte',
  footerHostResources: 'Ressources hôtes',
  footerHostDashboard: 'Tableau de bord hôte',
  footerPrivacy: 'Confidentialité',
  footerTerms: 'Conditions d’utilisation',
  footerCookies: 'Politique de cookies',
  footerStatus: 'État des fonctionnalités',
  draftTemplateNote: 'Modèle provisoire',
  demoRatesNote: 'Taux de change estimatifs à titre indicatif uniquement.',
  contactSuccessNotice: 'Votre message a été enregistré localement.',
  mobileExplore: 'Explorer',
  mobileFavorites: 'Favoris',
  mobileTrips: 'Voyages',
  mobileProfile: 'Profil',
};

const ar: Dictionary = {
  ...en,
  brandTagline: 'إقامات استثنائية في تونس.',
  demoBannerFooter: 'إعلانات نموذجية للمعاينة. لا تتم معالجة أي حجوزات أو مدفوعات حقيقية.',
  demoListingBadge: 'إعلان نموذجي',
  selectBadge: 'اختيارات WonderHost',
  localProfileLabel: 'ملف محلي',
  loading: 'جارٍ التحميل...',
  save: 'حفظ',
  cancel: 'إلغاء',
  close: 'إغلاق',
  clearAll: 'مسح الكل',
  apply: 'تطبيق',
  edit: 'تعديل',
  delete: 'حذف',
  back: 'السابق',
  next: 'التالي',
  submit: 'إرسال',
  copyLink: 'نسخ الرابط',
  linkCopied: 'تم نسخ الرابط',
  navExplore: 'استكشاف الإقامات',
  navSelect: 'المختارة',
  navFavorites: 'المفضلة',
  navTrips: 'رحلاتي',
  navAccount: 'الحساب',
  navHostCta: 'كن مضيفاً',
  navHostDashboard: 'لوحة المضيف',
  navAdmin: 'الإدارة',
  navSignIn: 'تسجيل الدخول',
  navSignOut: 'تسجيل الخروج',
  navNotifications: 'الإشعارات',
  notificationsEmpty: 'لا توجد إشعارات بعد.',
  markAllRead: 'تحديد الكل كمقروء',
  unreadCountLabel: '{count} غير مقروءة',
  searchDestinationLabel: 'الوجهة',
  searchDestinationPlaceholder: 'مدينة أو ولاية في تونس',
  searchAnywhere: 'في كل أنحاء تونس',
  searchCheckIn: 'الوصول',
  searchCheckOut: 'المغادرة',
  searchAddDates: 'أضف تواريخ',
  searchGuests: 'الضيوف',
  searchAddGuests: 'أضف ضيوفاً',
  searchButton: 'بحث',
  searchCompactDates: 'أضف تواريخ',
  searchCompactGuests: 'الضيوف',
  guestSingular: 'ضيف',
  guestPlural: 'ضيوف',
  adultsLabel: 'البالغون',
  adultsSub: '13 عاماً فأكثر',
  childrenLabel: 'الأطفال',
  childrenSub: '2 إلى 12 عاماً',
  infantsLabel: 'الرضع',
  infantsSub: 'أقل من عامين',
  cat_all: 'الكل',
  cat_villa: 'فيلات',
  cat_apartment: 'شقق',
  cat_chalet: 'شاليهات',
  cat_guesthouse: 'بيوت ضيافة',
  cat_boutique_hotel: 'فنادق بوتيك',
  cat_cabin: 'أكواخ',
  cat_beachfront: 'على الشاطئ',
  cat_unique_stay: 'إقامات فريدة',
  exp_romantic: 'عطلة رومانسية',
  exp_family: 'إجازة عائلية',
  exp_digital_detox: 'ابتعاد رقمي',
  exp_remote_work: 'عمل عن بُعد',
  exp_nature: 'في أحضان الطبيعة',
  exp_luxury: 'ملاذ فاخر',
  exp_beach: 'عطلة شاطئية',
  exp_mountain: 'إقامة جبلية',
  exp_pet_friendly: 'صديق للحيوانات',
  exp_last_minute: 'اللحظة الأخيرة',
  am_wifi: 'واي فاي سريع',
  am_pool: 'مسبح',
  am_ac: 'تكييف هواء',
  am_free_parking: 'موقف مجاني',
  am_kitchen: 'مطبخ متكامل',
  am_pet_friendly: 'يسمح بالحيوانات',
  am_workspace: 'مكتب عمل',
  am_beachfront: 'وصول مباشر للشاطئ',
  am_fireplace: 'مدفأة',
  am_washer: 'غسالة',
  am_ev_charger: 'شاحن سيارات كهربائية',
  am_step_free: 'دخول بدون عتبات',
  heroHeadline: 'اكتشف تونس من جديد، إقامة بعد إقامة.',
  heroSubtitle: 'اكتشف الفيلات والشقق ودور الضيافة في تونس، سواء كنت تعيش فيها أو تعود إليها من الخارج.',
  destinationExplore: "استكشف",
  localBetaTitle: "ووندرهوست يرحب بالمضيفين في تونس",
  catalogUnavailable: "الكتالوج غير متاح مؤقتاً.",
  moreDestinations: "استكشف جميع الوجهات",
  fewerDestinations: "عرض وجهات أقل",
  previousMonth: "الشهر السابق",
  nextMonth: "الشهر التالي",
  invalidListingPhoto: "أدخل رابط صورة صالحًا.",
  photoCredits: "حقوق صور الوجهات",
  stayTotalEstimate: "المجموع التقديري · {count} ليلة، شامل الرسوم والضرائب التقديرية",
  stayTotalUnavailable: "اختر تواريخ متاحة في صفحة الإقامة لمعرفة المجموع.",
  connectedPilotFooter: "مرحلة تجريبية محدودة. طلبات الحجز ليست مدفوعات. الدفع الإلكتروني وتحويل الأموال غير مفعّلين.",
  localBetaBody: "لا توجد إقامات منشورة في هذا الاختبار حالياً. استكشف الوجهات أو أضف مكان إقامتك.",
  familyTrip: "عطلات عائلية",
  summerTrip: "إقامات ساحلية",
  returnHomeTrip: "إقامات طويلة والعمل عن بُعد",
  indicativeFx: "تحويل تقريبي",
  bookingBetaNotice: "اختبار داخلي: لا يتم تحصيل أي مبلغ ولا يسمح طلب الاختبار بإقامة فعلية. إذا كنت قادماً من الخارج، أخبر المضيف بوقت وصولك المتوقع.",
  heroCta: 'استكشف جميع الإقامات',
  sectionCategoriesTitle: 'تصفح حسب نوع الإقامة',
  sectionExperiencesTitle: 'حسب التجربة',
  sectionRecentlyViewedTitle: 'تمت مشاهدتها مؤخراً',
  sectionExceptionalTitle: 'إقامات استثنائية',
  sectionExceptionalSub: 'فيلات معمارية وبيوت ضيافة هادئة ومنازل ساحلية مختارة بعناية.',
  sectionDestinationsTitle: 'اكتشف تونس',
  sectionWeekendTitle: 'عطلات نهاية الأسبوع',
  sectionRomanticTitle: 'ملاذات رومانسية',
  sectionNatureTitle: 'إقامات في الطبيعة',
  sectionBeachfrontTitle: 'إطلالة بحرية مباشرة',
  sectionRemoteWorkTitle: 'مناسبة للعمل عن بُعد',
  sectionLastMinuteTitle: 'عروض اللحظة الأخيرة',
  sectionViewAll: 'عرض المزيد',
  becomeHostEyebrow: 'الاستضافة على WONDERHOST',
  becomeHostTitle: 'حوّل عقارك إلى وجهة مقصودة.',
  becomeHostBody: 'اعرض منزلك بصور احترافية، تسعير شفاف، وصفحة حجز خاصة بك.',
  becomeHostCta: 'كن مضيفاً',
  resultsEyebrow: 'الإقامات',
  resultsHeadingIn: 'إقامات مميزة في {destination}',
  resultsHeadingWorldwide: 'إقامات مميزة في تونس',
  resultsSubtitle: 'اكتشف فيلات مختارة وملاذات هادئة ومنازل استثنائية.',
  resultsAvailableCount: '{count} إقامة متاحة',
  resultsShownOfTotal: 'تم عرض {shown} من أصل {total}',
  saveThisSearch: 'حفظ هذا البحث',
  searchSaved: 'تم حفظ البحث',
  filtersButton: 'تصفية',
  sortByLabel: 'ترتيب حسب',
  sortRecommended: 'الموصى بها',
  sortPriceAsc: 'السعر: من الأقل للأعلى',
  sortPriceDesc: 'السعر: من الأعلى للأقل',
  sortRatingDesc: 'الأعلى تقييماً',
  sortNewest: 'الأحدث',
  mapButton: 'الخريطة',
  hideMapButton: 'الشبكة',
  loadMore: 'عرض 12 إقامة إضافية',
  emptyResultsTitle: 'لم يتم العثور على نتائج مطابقة',
  emptyResultsBody: 'جرّب تغيير الوجهة أو التواريخ أو مسح عوامل التصفية.',
  clearFilters: 'مسح الفلاتر',
  filtersTitle: 'تصفية النتائج',
  priceRangeLabel: 'نطاق السعر لليلة',
  minPriceLabel: 'الحد الأدنى',
  maxPriceLabel: 'الحد الأقصى',
  propertyTypeLabel: 'نوع العقار',
  bedroomsLabel: 'الحد الأدنى للغرف',
  bathroomsLabel: 'الحد الأدنى للحمامات',
  guestsCapacityLabel: 'الحد الأدنى للضيوف',
  anyOption: 'الكل',
  amenitiesLabel: 'المرافق',
  instantBookLabel: 'حجز فوري',
  instantBookDesc: 'عقارات مهيأة للتأكيد الفوري في التواريخ المتاحة.',
  accessibilityLabel: 'سهولة الوصول',
  accessibilityDesc: 'مدخل خالٍ من العتبات ومسارات ميسّرة.',
  showResultsCount: 'عرض {count} نتيجة',
  bedroomSingular: 'غرفة نوم',
  bedroomPlural: 'غرف نوم',
  upToGuests: 'حتى {count} ضيوف',
  fromPrice: 'ابتداءً من',
  perNight: '/ ليلة',
  newListing: 'جديد',
  offerOff: 'خصم {percent}%',
  shareButton: 'مشاركة',
  saveButton: 'حفظ',
  savedButton: 'محفوظ',
  showAllPhotos: 'عرض جميع الصور',
  hostedBy: 'المضيف: {name}',
  guestsMeta: '{count} ضيوف',
  bedroomsMeta: '{count} غرف',
  bedsMeta: '{count} أسرّة',
  bathsMeta: '{count} حمامات',
  highlightsTitle: 'مميزات الإقامة',
  aboutStayTitle: 'عن هذا المكان',
  amenitiesTitle: 'المرافق المتوفرة',
  workspaceSectionTitle: 'جاهزية العمل عن بُعد',
  availabilityTitle: 'التوافر',
  availabilityLegendAvailable: 'متاح',
  availabilityLegendUnavailable: 'محجوز أو مغلق',
  availabilityLegendSelected: 'محدد',
  houseRulesTitle: 'قواعد المنزل',
  cancellationTitle: 'سياسة الإلغاء',
  reviewsTitle: 'تقييمات الضيوف',
  reportReview: 'إبلاغ',
  reportSubmitted: 'تم الإبلاغ لفريق المراجعة',
  writeReview: 'اكتب تقييماً',
  reviewSubmitted: 'تم نشر التقييم بنجاح.',
  yourReviewComment: 'شاركنا تفاصيل إقامتك',
  yourRating: 'تقييمك',
  yourCityCountry: 'مدينتك وبلدك',
  submitReviewBtn: 'نشر التقييم',
  alreadyReviewed: 'تم إرسال التقييم',
  locationTitle: 'الموقع',
  similarStaysTitle: 'إقامات مشابهة قريبة',
  bookingCardSubtitle: 'تفاصيل السعر بشفافية قبل الطلب',
  nightsBreakdown: '{price} × {nights} ليالٍ',
  offerDiscountLine: 'خصم العرض الخاص',
  cleaningFeeLine: 'رسوم التنظيف',
  taxesLine: 'الضرائب التقديرية',
  serviceFeeLine: 'رسوم خدمة WonderHost',
  totalLine: 'الإجمالي',
  requestToBook: 'طلب الحجز',
  demoRequestTag: 'طلب حجز',
  connectedBookingTitle: "تم تسجيل الحجز. لم يتم تحصيل أي مبلغ.",
  connectedBookingBody: "تم تسجيل الحجز في حسابك وهو متاح للمضيف. تابع حالته في رحلاتي.",
  connectedFavoritesSubtitle: "الإقامات المحفوظة مرتبطة بحسابك.",
  locationPending: "لم يتم التحقق من الموقع على الخريطة.",
  bookingConfirmedTitle: 'تم حفظ طلب الحجز محلياً. لم يتم تحصيل أي مبلغ.',
  bookingConfirmedBody: 'تم حفظ طلب الحجز محلياً في رحلاتي وإرساله إلى لوحة المضيف.',
  viewMyTrips: 'عرض رحلاتي',
  errSelectDates: 'يرجى تحديد تاريخي الوصول والمغادرة.',
  errPastDate: 'لا يمكن أن يكون تاريخ الوصول في الماضي.',
  errCheckOutBeforeIn: 'يجب أن يكون المغادرة بعد ليلة واحدة على الأقل.',
  errMinStay: 'يتطلب هذا العقار إقامة لا تقل عن {nights} ليالٍ.',
  errMaxStay: 'لا يمكن أن تتجاوز الإقامة {nights} ليلة.',
  errMaxGuests: 'يتسع هذا المكان بحد أقصى لـ {max} ضيوف.',
  errDatesUnavailable: 'التواريخ المختارة تشمل ليالي غير متاحة.',
  minStayNote: 'الحد الأدنى للإقامة: {nights} ليالٍ',
  demoAuthBanner: 'جلسة محلية في المتصفح. يتم حفظ بيانات الحساب على هذا الجهاز فقط.',
  signInTitle: 'تسجيل الدخول إلى WonderHost',
  createAccountTitle: 'إنشاء حسابك',
  forgotPasswordTitle: 'إعادة تعيين كلمة المرور',
  emailLabel: 'البريد الإلكتروني',
  passwordLabel: 'كلمة المرور',
  fullNameLabel: 'الاسم الكامل',
  signInBtn: 'دخول',
  createAccountBtn: 'إنشاء الحساب',
  resetPasswordBtn: 'إرسال إشعار محلي',
  quickDemoAccounts: 'حسابات مسافر ومضيف نموذجية',
  accountTitle: 'حساب المسافر',
  tabOverview: 'نظرة عامة',
  tabUpcomingTrips: 'الرحلات القادمة',
  tabPastTrips: 'الرحلات السابقة',
  tabSavedSearches: 'عمليات البحث المحفوظة',
  tabMessages: 'الرسائل',
  tabNotifications: 'الإشعارات',
  tabProfile: 'الملف الشخصي والتفضيلات',
  favoritesTitle: 'الإقامات المحفوظة',
  favoritesSubtitle: 'يتم حفظ الإقامات المفضلة محلياً في هذا المتصفح.',
  favoritesEmpty: 'لا توجد إقامات محفوظة بعد. اضغط على القلب لحفظ أي عقار.',
  rerunSearch: 'إعادة البحث',
  noTripsTitle: 'لا توجد رحلات مسجلة',
  noTripsBody: 'استكشف الإقامات وأرسل طلب حجز لإدارة رحلتك هنا.',
  cancelReservation: 'إلغاء الطلب',
  becomeHostNow: 'ابدأ الاستضافة على WonderHost',
  activateHostProfile: 'تفعيل ملف المضيف',
  hostProfileCreated: 'تم إنشاء ملف المضيف. يمكنك الآن نشر العقارات.',
  hostLandingHeadline: 'حوّل عقارك إلى وجهة مقصودة.',
  hostLandingSub: 'كل ما يحتاجه المضيفون المستقلون لعرض منازلهم وإدارة التوافر واستقبال الضيوف.',
  hostStartOnboarding: 'أضف عقارك',
  hostGoDashboard: 'فتح لوحة المضيف',
  pricingProvisionalNote: 'تسعير مبدئي. الفوترة غير مفعلة.',
  perMonth: '/ شهر',
  perYear: '/ سنة',
  onboardingTitle: 'إضافة عقار جديد',
  stepOf: 'الخطوة {step} من {total}',
  saveDraft: 'حفظ المسودة',
  submitForReview: 'إرسال للمراجعة',
  pendingReviewNotice: 'تنتقل العقارات المرسلة للمراجعة قبل نشرها من لوحة الإدارة.',
  hostDashTitle: 'مساحة إدارة المضيف',
  collectedRevenueLabel: 'الإيرادات المحصّلة',
  collectedRevenueZeroNote: 'المدفوعات والتحويلات غير مفعلة (0$ محصّل).',
  reservationValueLabel: 'إجمالي قيمة الطلبات',
  seasonalRatesLabel: 'أسعار موسمية لليلة',
  addSeasonalRate: 'إضافة سعر موسمي',
  editPropertyLabel: 'تعديل الإعلان',
  setAsCoverPhoto: 'تعيين كغلاف',
  coverPhotoBadge: 'صورة الغلاف',
  moveEarlier: 'تقديم',
  moveLater: 'تأخير',
  confirmBookingAction: 'تأكيد',
  markCompletedAction: 'إتمام الإقامة',
  adminDemoBanner: 'مساحة إدارة محلية. يتم حفظ التعديلات في هذا المتصفح فقط.',
  adminTitle: 'إدارة المنصة',
  approveAction: 'موافقة',
  requestChangesAction: 'طلب تعديلات',
  rejectAction: 'رفض',
  suspendAction: 'تعليق',
  footerCompany: 'الشركة',
  footerSupport: 'الدعم',
  footerHosting: 'الاستضافة',
  footerLegal: 'قانوني',
  footerAbout: 'عن WonderHost',
  footerContact: 'اتصل بنا',
  footerJournal: 'مجلة السفر',
  footerHelp: 'مركز المساعدة',
  footerCancellation: 'معلومات الإلغاء',
  footerSafety: 'الأمان والثقة',
  footerBecomeHost: 'كن مضيفاً',
  footerHostResources: 'موارد المضيفين',
  footerHostDashboard: 'لوحة المضيف',
  footerPrivacy: 'سياسة الخصوصية',
  footerTerms: 'شروط الاستخدام',
  footerCookies: 'سياسة ملفات الارتباط',
  footerStatus: 'حالة الميزات',
  draftTemplateNote: 'قالب مسودة',
  demoRatesNote: 'أسعار صرف تقديرية للعرض فقط.',
  contactSuccessNotice: 'تم حفظ رسالتك محلياً.',
  mobileExplore: 'استكشف',
  mobileFavorites: 'المفضلة',
  mobileTrips: 'الرحلات',
  mobileProfile: 'الحساب',
};

export const DICTIONARIES: Record<Locale, Dictionary> = { en, fr, ar };

export function translate(
  locale: Locale,
  key: keyof Dictionary,
  vars?: Record<string, string | number>
): string {
  const dict = DICTIONARIES[locale] ?? DICTIONARIES.en;
  let text = dict[key] ?? DICTIONARIES.en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
    }
  }
  return text;
}

// Shared, typed marketplace comparison strings.
export const COMPARISON_LABELS={
 en:{compare:'Compare stays',add:'Compare',remove:'Remove from comparison',clear:'Clear comparison',limit:'Choose up to three stays',night:'Nightly from',total:'Estimated stay total',unavailable:'Unavailable for these dates or guests',guests:'Guests',rooms:'Bedrooms',baths:'Bathrooms',rating:'Guest rating',none:'No reviews yet',min:'Minimum nights',policy:'Cancellation',amenities:'Amenities',open:'View stay',note:'Original listing currencies. Estimates include cleaning, estimated taxes and service fees. Final availability and price are verified at booking.',flexible:'Flexible',moderate:'Moderate',strict:'Strict'},
 fr:{compare:'Comparer les séjours',add:'Comparer',remove:'Retirer de la comparaison',clear:'Effacer la comparaison',limit:'Choisissez jusqu’à trois séjours',night:'Prix par nuit à partir de',total:'Total estimé du séjour',unavailable:'Indisponible pour ces dates ou voyageurs',guests:'Voyageurs',rooms:'Chambres',baths:'Salles de bain',rating:'Note des voyageurs',none:'Aucun avis',min:'Nuits minimum',policy:'Annulation',amenities:'Équipements',open:'Voir le séjour',note:'Devis dans la devise du logement, incluant ménage, taxes estimées et frais de service. Prix et disponibilité confirmés lors de la réservation.',flexible:'Flexible',moderate:'Modérée',strict:'Stricte'},
 ar:{compare:'مقارنة الإقامات',add:'مقارنة',remove:'إزالة من المقارنة',clear:'مسح المقارنة',limit:'اختر ما يصل إلى ثلاث إقامات',night:'سعر الليلة ابتداءً من',total:'إجمالي الإقامة التقديري',unavailable:'غير متاح لهذه التواريخ أو الضيوف',guests:'الضيوف',rooms:'غرف النوم',baths:'الحمامات',rating:'تقييم الضيوف',none:'لا توجد تقييمات',min:'الحد الأدنى لليالي',policy:'الإلغاء',amenities:'المرافق',open:'عرض الإقامة',note:'الأسعار بعملة العقار، وتشمل التنظيف والضرائب التقديرية ورسوم الخدمة. يتم التحقق من السعر والتوفر عند الحجز.',flexible:'مرنة',moderate:'متوسطة',strict:'صارمة'}
} as const;
