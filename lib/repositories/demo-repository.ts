import { SEED_PROPERTIES } from '@/data/properties';
import { SEED_BLOCKED_DATES, SEED_RESERVATIONS } from '@/data/reservations';
import type { CurrencyCode, Locale, Property, Reservation } from '@/data/types';
import { calculateStayQuote } from '@/lib/pricing';
import { canTransitionReservationStatus } from '@/lib/reservations';
import { readStorage, STORAGE_KEYS, writeStorage } from '@/lib/storage';
import type {
  CreateReservationInput,
  MarketplaceRepository,
  ModerateListingInput,
  RepositoryResult,
  TransitionReservationInput,
} from './types';

export class DemoMarketplaceRepository implements MarketplaceRepository {
  readonly mode = 'demo' as const;

  async listPublishedProperties(): Promise<RepositoryResult<Property[]>> {
    const custom = readStorage<Property[]>(STORAGE_KEYS.customProperties, []);
    const overrides = readStorage<Record<string, Partial<Property>>>(
      STORAGE_KEYS.propertyOverrides,
      {}
    );
    const merged = [...custom, ...SEED_PROPERTIES].map((p) =>
      overrides[p.id] ? { ...p, ...overrides[p.id] } : p
    );
    return {
      ok: true,
      data: merged.filter((p) => p.status === 'published'),
    };
  }

  async listUserReservations(): Promise<RepositoryResult<Reservation[]>> {
    const list = readStorage<Reservation[]>(STORAGE_KEYS.reservations, SEED_RESERVATIONS);
    return { ok: true, data: list };
  }

  async createReservationRequest(
    input: CreateReservationInput
  ): Promise<RepositoryResult<Reservation>> {
    const custom = readStorage<Property[]>(STORAGE_KEYS.customProperties, []);
    const prop = [...custom, ...SEED_PROPERTIES].find((p) => p.id === input.propertyId);
    if (!prop) {
      return { ok: false, code: 'PROPERTY_NOT_FOUND', error: 'Property not found.' };
    }
    const existing = readStorage<Reservation[]>(STORAGE_KEYS.reservations, SEED_RESERVATIONS);
    const blocked = readStorage(STORAGE_KEYS.blockedDates, SEED_BLOCKED_DATES);

    const quote = calculateStayQuote({
      property: prop,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      adults: input.adults,
      children: input.children,
      blockedDates: blocked,
      reservations: existing,
    });
    if (!quote.ok) {
      return { ok: false, code: quote.errorCode, error: quote.errorCode };
    }

    const res: Reservation = {
      id: `res-${Date.now()}`,
      propertyId: prop.id,
      propertySlug: prop.slug,
      propertyTitle: prop.title,
      guestName: input.guestName,
      guestEmail: input.guestEmail,
      hostId: prop.hostId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      adults: input.adults,
      children: input.children,
      infants: input.infants,
      nightlyRateMinor: quote.quote.nightlyRateMinor,
      nights: quote.quote.nights,
      discountMinor: quote.quote.discountMinor,
      cleaningFeeMinor: quote.quote.cleaningFeeMinor,
      taxesMinor: quote.quote.taxesMinor,
      serviceFeeMinor: quote.quote.serviceFeeMinor,
      totalMinor: quote.quote.totalMinor,
      currencyCode: prop.currencyCode,
      status: prop.instantBook ? 'confirmed' : 'pending',
      messageToHost: input.messageToHost,
      createdAt: new Date().toISOString().slice(0, 10),
      isDemoRequest: true,
    };

    writeStorage(STORAGE_KEYS.reservations, [res, ...existing]);
    return { ok: true, data: res };
  }

  async transitionReservationStatus(
    input: TransitionReservationInput
  ): Promise<RepositoryResult<{ id: string; status: Reservation['status'] }>> {
    const existing = readStorage<Reservation[]>(STORAGE_KEYS.reservations, SEED_RESERVATIONS);
    const target = existing.find((r) => r.id === input.reservationId);
    if (!target) {
      return { ok: false, code: 'NOT_FOUND', error: 'Reservation not found.' };
    }
    if (!canTransitionReservationStatus(target.status, input.nextStatus)) {
      return {
        ok: false,
        code: 'INVALID_TRANSITION',
        error: `Cannot transition reservation from ${target.status} to ${input.nextStatus}.`,
      };
    }
    const next = existing.map((r) =>
      r.id === input.reservationId ? { ...r, status: input.nextStatus } : r
    );
    writeStorage(STORAGE_KEYS.reservations, next);
    return { ok: true, data: { id: input.reservationId, status: input.nextStatus } };
  }

  async toggleFavorite(
    _userId: string,
    propertyId: string
  ): Promise<RepositoryResult<{ saved: boolean }>> {
    const favs = readStorage<string[]>(STORAGE_KEYS.favorites, []);
    const exists = favs.includes(propertyId);
    const next = exists ? favs.filter((id) => id !== propertyId) : [...favs, propertyId];
    writeStorage(STORAGE_KEYS.favorites, next);
    return { ok: true, data: { saved: !exists } };
  }

  async saveUserPreferences(
    _userId: string,
    prefs: { locale: Locale; currency: CurrencyCode }
  ): Promise<RepositoryResult<{ locale: Locale; currency: CurrencyCode }>> {
    writeStorage(STORAGE_KEYS.locale, prefs.locale);
    writeStorage(STORAGE_KEYS.currency, prefs.currency);
    return { ok: true, data: prefs };
  }

  async moderateListing(
    input: ModerateListingInput
  ): Promise<RepositoryResult<{ id: string; status: ModerateListingInput['nextStatus'] }>> {
    const overrides = readStorage<Record<string, { status?: string; rejectionReason?: string }>>(
      STORAGE_KEYS.propertyOverrides,
      {}
    );
    overrides[input.propertyId] = {
      ...(overrides[input.propertyId] ?? {}),
      status: input.nextStatus,
      rejectionReason: input.reason,
    };
    writeStorage(STORAGE_KEYS.propertyOverrides, overrides);
    return { ok: true, data: { id: input.propertyId, status: input.nextStatus } };
  }
}
