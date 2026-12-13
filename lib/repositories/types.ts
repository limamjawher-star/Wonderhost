import type {
  CurrencyCode,
  Locale,
  Property,
  Reservation,
  ReservationStatus,
} from '@/data/types';
import type { DbPropertyStatus } from '@/types/database';

export type RepositoryResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; error: string };

export interface CreateReservationInput {
  propertyId: string;
  checkIn: string;
  checkOut: string;
  adults: number;
  children: number;
  infants: number;
  guestName: string;
  guestEmail: string;
  messageToHost?: string;
  idempotencyKey?: string;
}

export interface TransitionReservationInput {
  reservationId: string;
  nextStatus: ReservationStatus;
  note?: string;
}

export interface ModerateListingInput {
  propertyId: string;
  nextStatus: DbPropertyStatus;
  reason?: string;
  selected?: boolean;
}

export interface MarketplaceRepository {
  readonly mode: 'demo' | 'connected';
  listPublishedProperties(): Promise<RepositoryResult<Property[]>>;
  listUserReservations(userId: string): Promise<RepositoryResult<Reservation[]>>;
  createReservationRequest(input: CreateReservationInput): Promise<RepositoryResult<Reservation>>;
  transitionReservationStatus(
    input: TransitionReservationInput
  ): Promise<RepositoryResult<{ id: string; status: ReservationStatus }>>;
  toggleFavorite(userId: string, propertyId: string): Promise<RepositoryResult<{ saved: boolean }>>;
  saveUserPreferences(
    userId: string,
    prefs: { locale: Locale; currency: CurrencyCode }
  ): Promise<RepositoryResult<{ locale: Locale; currency: CurrencyCode }>>;
  moderateListing(input: ModerateListingInput): Promise<RepositoryResult<{ id: string; status: DbPropertyStatus }>>;
}
