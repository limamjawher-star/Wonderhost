import type { MessageThread, NotificationItem, Reservation, UserAccount, SavedSearch } from '@/data/types';

export type LocalCollections = Record<string, { favorites: string[]; savedSearches: SavedSearch[]; recentlyViewed: string[] }>;
export const EMPTY_COLLECTION = { favorites: [] as string[], savedSearches: [] as SavedSearch[], recentlyViewed: [] as string[] };
export function localScope(user: Pick<UserAccount, 'id'> | null | undefined) {
  return user ? 'account:' + user.id : 'anonymous';
}
export function getLocalCollection(collections: LocalCollections, user: Pick<UserAccount, 'id'> | null | undefined) {
  return collections[localScope(user)] ?? EMPTY_COLLECTION;
}
export function isActiveAdmin(user: UserAccount | null | undefined): boolean {
  return Boolean(user && user.status !== 'suspended' && (user.role === 'admin' || user.roles?.includes('admin')));
}
export function ownsHost(user: UserAccount | null | undefined, hostId: string): boolean {
  return Boolean(user && user.status !== 'suspended' && user.hostId && user.hostId === hostId);
}
export function matchesGuest(record: { guestId?: string; guestEmail?: string }, user: UserAccount | null | undefined): boolean {
  if (!user || user.status === 'suspended') return false;
  return record.guestId ? record.guestId === user.id : Boolean(record.guestEmail && record.guestEmail.toLowerCase() === user.email.toLowerCase());
}
export function canSeeNotification(n: NotificationItem, user: UserAccount | null | undefined): boolean {
  if (!user || user.status === 'suspended') return false;
  if (n.userId && n.userId !== user.id) return false;
  if (n.hostId && !ownsHost(user, n.hostId)) return false;
  if (n.roleTarget === 'admin') return isActiveAdmin(user);
  if (n.roleTarget === 'host') return Boolean(user.hostId);
  if (n.roleTarget === 'traveler') return Boolean(n.userId);
  return n.roleTarget === 'all';
}
export function sameGuest(a: Pick<MessageThread, 'guestId' | 'guestEmail'>, b: Pick<MessageThread, 'guestId' | 'guestEmail'>): boolean {
  if (a.guestId && b.guestId) return a.guestId === b.guestId;
  return Boolean(a.guestEmail && b.guestEmail && a.guestEmail.toLowerCase() === b.guestEmail.toLowerCase());
}
export function mayTransitionLocalReservation(reservation: Reservation, next: Reservation['status'], user: UserAccount | null, today: string): boolean {
  if (next === 'completed' && reservation.checkOut > today) return false;
  if ((next === 'accepted' || next === 'confirmed') && reservation.checkOut <= today) return false;
  if (isActiveAdmin(user)) return next === 'cancelled';
  if (ownsHost(user, reservation.hostId)) return true;
  return next === 'cancelled' && matchesGuest(reservation, user) && reservation.checkIn > today;
}
