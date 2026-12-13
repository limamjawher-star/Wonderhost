import type { BlockedDate, Reservation } from '@/data/types';

export function getTodayIsoInTimezone(timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date());
    const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const month = parts.find((p) => p.type === 'month')?.value ?? '01';
    const day = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${year}-${month}-${day}`;
  } catch {
    return new Date().toISOString().slice(0, 10);
  }
}

export function parseIsoDateUtc(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function diffNights(checkIn: string, checkOut: string): number {
  const start = parseIsoDateUtc(checkIn);
  const end = parseIsoDateUtc(checkOut);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function isPastDate(dateIso: string, todayIso: string): boolean {
  return dateIso < todayIso;
}

export const MAX_STAY_NIGHTS = 365;

export function eachNight(checkIn: string, checkOut: string): string[] {
  const nights = diffNights(checkIn, checkOut);
  if (nights <= 0 || nights > MAX_STAY_NIGHTS) return [];
  const start = parseIsoDateUtc(checkIn);
  if (!start) return [];
  const list: string[] = [];
  for (let i = 0; i < nights; i++) {
    const cur = new Date(start.getTime() + i * 86400000);
    list.push(cur.toISOString().slice(0, 10));
  }
  return list;
}

export function getUnavailableNightsSet(
  propertyId: string,
  blockedDates: BlockedDate[],
  reservations: Reservation[],
  excludeReservationId?: string
): Set<string> {
  const set = new Set<string>();
  for (const b of blockedDates) {
    if (b.propertyId === propertyId) {
      set.add(b.date);
    }
  }
  for (const r of reservations) {
    if (excludeReservationId && r.id === excludeReservationId) continue;
    if (
      r.propertyId === propertyId &&
      (r.status === 'accepted' || r.status === 'confirmed')
    ) {
      for (const n of eachNight(r.checkIn, r.checkOut)) {
        set.add(n);
      }
    }
  }
  return set;
}

export function hasBlockedOverlap(
  propertyId: string,
  checkIn: string,
  checkOut: string,
  blockedDates: BlockedDate[],
  reservations: Reservation[],
  excludeReservationId?: string
): boolean {
  const nights = diffNights(checkIn, checkOut);
  if (nights <= 0 || nights > MAX_STAY_NIGHTS) return false;
  // Compare half-open date intervals directly: no per-night arrays on search.
  if (blockedDates.some(b => b.propertyId === propertyId && b.date >= checkIn && b.date < checkOut)) return true;
  return reservations.some(r => r.propertyId === propertyId && r.id !== excludeReservationId &&
    (r.status === 'accepted' || r.status === 'confirmed') &&
    r.checkIn < checkOut && checkIn < r.checkOut && diffNights(r.checkIn, r.checkOut) > 0);
}
