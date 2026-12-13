import type { Metadata } from 'next';
import { AccountClient } from '@/components/AccountClient';

export const metadata: Metadata = {
  title: 'Trips',
  robots: { index: false, follow: false },
};

export default function TripsPage() {
  return <AccountClient initialTab="upcoming" />;
}
