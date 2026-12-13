import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  AmenityKey,
  CurrencyCode,
  ExperienceTag,
  Locale,
  Property,
  PropertyCategory,
  Reservation,
} from '@/data/types';
import type { Database } from '@/types/database';
import type {
  CreateReservationInput,
  MarketplaceRepository,
  ModerateListingInput,
  RepositoryResult,
  TransitionReservationInput,
} from './types';

function mapDbCategory(slug: string): PropertyCategory {
  const valid: PropertyCategory[] = [
    'villa',
    'apartment',
    'chalet',
    'guesthouse',
    'boutique_hotel',
    'cabin',
    'beachfront',
    'unique_stay',
  ];
  return valid.includes(slug as PropertyCategory) ? (slug as PropertyCategory) : 'villa';
}

/**
 * Connected-mode repository backed strictly by Supabase PostgreSQL + RLS + RPCs.
 * Never silently falls back to demonstration data on database or authorization errors.
 */
export class SupabaseMarketplaceRepository implements MarketplaceRepository {
  readonly mode = 'connected' as const;

  constructor(private readonly client: SupabaseClient<Database>) {}

  async listPublishedProperties(): Promise<RepositoryResult<Property[]>> {
    const { data, error } = await this.client
      .from('properties')
      .select(
        `
        id, host_id, slug, title, category_slug, city_name, region_name, country_name,
        timezone, lat, lng, bedrooms, beds, bathrooms, max_guests, min_stay_nights,
        cancellation_policy, instant_book, wifi_mbps, workspace_details, description,
        highlights, accessibility_features, selected, status, rejection_reason,
        rating_avg, review_count, is_demo, created_at
      `
      )
      .eq('status', 'published')
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, code: error.code ?? 'DB_QUERY_FAILED', error: error.message };
    }

    const propIds = (data ?? []).map((p) => p.id);
    if (propIds.length === 0) {
      return { ok: true, data: [] };
    }

    const [pricingRes, imagesRes] = await Promise.all([
      this.client.from('property_pricing').select('*').in('property_id', propIds),
      this.client
        .from('property_images')
        .select('property_id, public_url, storage_path, sort_order')
        .in('property_id', propIds)
        .order('sort_order', { ascending: true }),
    ]);

    if (pricingRes.error) {
      return { ok: false, code: pricingRes.error.code ?? 'PRICING_QUERY_FAILED', error: pricingRes.error.message };
    }

    if (imagesRes.error) {
      return { ok: false, code: imagesRes.error.code ?? 'IMAGES_QUERY_FAILED', error: imagesRes.error.message };
    }

    const pricingMap = new Map((pricingRes.data ?? []).map((pr) => [pr.property_id, pr]));
    const imageMap = new Map<string, string[]>();
    for (const img of imagesRes.data ?? []) {
      const list = imageMap.get(img.property_id) ?? [];
      if (img.public_url) list.push(img.public_url);
      imageMap.set(img.property_id, list);
    }

    if ((data ?? []).some(row => !pricingMap.has(row.id) || !Number.isSafeInteger(pricingMap.get(row.id)?.base_nightly_minor) || (pricingMap.get(row.id)?.base_nightly_minor ?? 0) <= 0)) {
      return { ok: false, code: 'LISTING_PRICING_INCOMPLETE', error: 'Published listing pricing is incomplete.' };
    }

    const mapped: Property[] = (data ?? []).map((row) => {
      const pricing = pricingMap.get(row.id);
      return {
        id: row.id,
        slug: row.slug,
        title: row.title,
        category: mapDbCategory(row.category_slug),
        city: row.city_name,
        region: row.region_name,
        country: row.country_name,
        timezone: row.timezone,
        lat: Number(row.lat),
        lng: Number(row.lng),
        baseNightlyMinor: pricing?.base_nightly_minor ?? 0,
        cleaningFeeMinor: pricing?.cleaning_fee_minor ?? 0,
        currencyCode: (pricing?.currency_code ?? 'USD') as CurrencyCode,
        bedrooms: row.bedrooms,
        beds: row.beds,
        bathrooms: row.bathrooms,
        maxGuests: row.max_guests,
        minStayNights: row.min_stay_nights,
        rating: Number(row.rating_avg ?? 0),
        reviewCount: row.review_count ?? 0,
        images: imageMap.get(row.id) ?? [],
        description: row.description,
        highlights: row.highlights ?? [],
        amenities: [] as AmenityKey[],
        experienceTags: [] as ExperienceTag[],
        instantBook: row.instant_book,
        accessibilityFeatures: row.accessibility_features ?? [],
        houseRules: [],
        cancellationPolicy: row.cancellation_policy,
        wifiMbps: row.wifi_mbps ?? undefined,
        workspaceDetails: row.workspace_details ?? undefined,
        hostId: row.host_id,
        selected: row.selected,
        status: row.status === 'published' ? 'published' : 'pending_review',
        rejectionReason: row.rejection_reason ?? undefined,
        createdAt: row.created_at,
        isDemo: row.is_demo,
      };
    });

    return { ok: true, data: mapped };
  }

  async listUserReservations(userId: string): Promise<RepositoryResult<Reservation[]>> {
    const { data, error } = await this.client
      .from('reservations')
      .select(
        'id, property_id, guest_user_id, host_id, check_in, check_out, adults, children, infants, currency_code, total_minor, status, message_to_host, created_at'
      )
      .eq('guest_user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      return { ok: false, code: error.code ?? 'RESERVATION_QUERY_FAILED', error: error.message };
    }

    const resIds = (data ?? []).map((r) => r.id);
    const propIds = Array.from(new Set((data ?? []).map((r) => r.property_id)));

    const [breakdownsRes, propsRes] = await Promise.all([
      resIds.length > 0
        ? this.client.from('reservation_price_breakdowns').select('*').in('reservation_id', resIds)
        : Promise.resolve({ data: [], error: null }),
      propIds.length > 0
        ? this.client.from('properties').select('id, slug, title').in('id', propIds)
        : Promise.resolve({ data: [], error: null }),
    ]);

    if (breakdownsRes.error || propsRes.error) {
      const failure = breakdownsRes.error ?? propsRes.error;
      return { ok: false, code: failure?.code ?? 'RESERVATION_DETAILS_FAILED', error: failure?.message ?? 'Unable to load reservation details.' };
    }
    const bdMap = new Map((breakdownsRes.data ?? []).map((b) => [b.reservation_id, b]));
    const propMap = new Map((propsRes.data ?? []).map((p) => [p.id, p]));

    if ((data ?? []).some(row => !bdMap.has(row.id))) {
      return { ok: false, code: 'RESERVATION_PRICE_INCOMPLETE', error: 'Reservation price details are incomplete.' };
    }
    const mapped: Reservation[] = (data ?? []).map((row) => {
      const bd = bdMap.get(row.id);
      const prop = propMap.get(row.property_id);
      return {
        id: row.id,
        propertyId: row.property_id,
        propertySlug: prop?.slug ?? row.property_id,
        propertyTitle: prop?.title ?? 'Property',
        guestId: row.guest_user_id,
        guestName: '',
        guestEmail: '',
        hostId: row.host_id,
        checkIn: row.check_in,
        checkOut: row.check_out,
        adults: row.adults,
        children: row.children,
        infants: row.infants,
        nightlyRateMinor: bd?.nightly_rate_minor ?? 0,
        nights: bd?.nights ?? 1,
        discountMinor: bd?.discount_minor ?? 0,
        cleaningFeeMinor: bd?.cleaning_fee_minor ?? 0,
        taxesMinor: bd?.taxes_minor ?? 0,
        serviceFeeMinor: bd?.service_fee_minor ?? 0,
        totalMinor: row.total_minor,
        currencyCode: row.currency_code as CurrencyCode,
        status: row.status,
        messageToHost: row.message_to_host ?? undefined,
        createdAt: row.created_at,
        isDemoRequest: false,
      };
    });

    return { ok: true, data: mapped };
  }

  async createReservationRequest(
    input: CreateReservationInput
  ): Promise<RepositoryResult<Reservation>> {
    const { data, error } = await this.client.rpc('create_reservation_request', {
      p_property_id: input.propertyId,
      p_check_in: input.checkIn,
      p_check_out: input.checkOut,
      p_adults: input.adults,
      p_children: input.children,
      p_infants: input.infants,
      p_guest_name: input.guestName,
      p_guest_email: input.guestEmail,
      p_message: input.messageToHost ?? null,
      p_idempotency_key: input.idempotencyKey ?? null,
    });

    if (error || !data) {
      return {
        ok: false,
        code: error?.code ?? 'RESERVATION_RPC_FAILED',
        error: error?.message ?? 'Reservation request failed.',
      };
    }

    const { data: bd, error: breakdownError } = await this.client
      .from('reservation_price_breakdowns')
      .select('*')
      .eq('reservation_id', data.id)
      .maybeSingle();

    if (breakdownError || !bd) return {ok:false,code:breakdownError?.code ?? 'RESERVATION_PRICE_INCOMPLETE',error:breakdownError?.message ?? 'Reservation price details are unavailable; refresh your trips before retrying.'};
    return {
      ok: true,
      data: {
        id: data.id,
        propertyId: data.property_id,
        propertySlug: data.property_id,
        propertyTitle: 'Property',
        guestId: data.guest_user_id,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        hostId: data.host_id,
        checkIn: data.check_in,
        checkOut: data.check_out,
        adults: data.adults,
        children: data.children,
        infants: data.infants,
        nightlyRateMinor: bd?.nightly_rate_minor ?? 0,
        nights: bd?.nights ?? 1,
        discountMinor: bd?.discount_minor ?? 0,
        cleaningFeeMinor: bd?.cleaning_fee_minor ?? 0,
        taxesMinor: bd?.taxes_minor ?? 0,
        serviceFeeMinor: bd?.service_fee_minor ?? 0,
        totalMinor: data.total_minor,
        currencyCode: data.currency_code as CurrencyCode,
        status: data.status,
        messageToHost: data.message_to_host ?? undefined,
        createdAt: data.created_at,
        isDemoRequest: false,
      },
    };
  }

  async transitionReservationStatus(
    input: TransitionReservationInput
  ): Promise<RepositoryResult<{ id: string; status: Reservation['status'] }>> {
    const { data, error } = await this.client.rpc('transition_reservation_status', {
      p_reservation_id: input.reservationId,
      p_next_status: input.nextStatus,
      p_note: input.note ?? null,
    });

    if (error || !data) {
      return {
        ok: false,
        code: error?.code ?? 'TRANSITION_FAILED',
        error: error?.message ?? 'Unable to transition reservation status.',
      };
    }

    return { ok: true, data: { id: data.id, status: data.status } };
  }

  async toggleFavorite(
    userId: string,
    propertyId: string
  ): Promise<RepositoryResult<{ saved: boolean }>> {
    const { data: existing, error: lookupError } = await this.client
      .from('favorites')
      .select('property_id')
      .eq('user_id', userId)
      .eq('property_id', propertyId)
      .maybeSingle();

    if (lookupError) {
      return { ok: false, code: lookupError.code ?? 'FAVORITE_LOOKUP_FAILED', error: lookupError.message };
    }

    if (existing) {
      const { error } = await this.client
        .from('favorites')
        .delete()
        .eq('user_id', userId)
        .eq('property_id', propertyId);
      if (error) return { ok: false, code: error.code ?? 'FAVORITE_DELETE_FAILED', error: error.message };
      return { ok: true, data: { saved: false } };
    }

    const { error } = await this.client
      .from('favorites')
      .insert({ user_id: userId, property_id: propertyId });
    if (error) return { ok: false, code: error.code ?? 'FAVORITE_INSERT_FAILED', error: error.message };
    return { ok: true, data: { saved: true } };
  }

  async saveUserPreferences(
    userId: string,
    prefs: { locale: Locale; currency: CurrencyCode }
  ): Promise<RepositoryResult<{ locale: Locale; currency: CurrencyCode }>> {
    const { error } = await this.client.from('user_preferences').upsert({
      user_id: userId,
      preferred_locale: prefs.locale,
      preferred_currency: prefs.currency,
    });
    if (error) {
      return { ok: false, code: error.code ?? 'PREFS_SAVE_FAILED', error: error.message };
    }
    return { ok: true, data: prefs };
  }

  async moderateListing(
    input: ModerateListingInput
  ): Promise<RepositoryResult<{ id: string; status: ModerateListingInput['nextStatus'] }>> {
    const { data, error } = await this.client.rpc('admin_moderate_listing', {
      p_property_id: input.propertyId,
      p_next_status: input.nextStatus,
      p_reason: input.reason ?? null,
      p_selected: input.selected ?? null,
    });

    if (error || !data) {
      return {
        ok: false,
        code: error?.code ?? 'ADMIN_MODERATE_FAILED',
        error: error?.message ?? 'Moderation update failed.',
      };
    }

    return { ok: true, data: { id: data.id, status: data.status } };
  }
}
