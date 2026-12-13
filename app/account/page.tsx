import type { Metadata } from 'next';
import { AccountClient } from '@/components/AccountClient';

export const metadata: Metadata = {
  title: 'Account',
  robots: { index: false, follow: false },
};

export default function AccountPage() {
  return <AccountClient initialTab="overview" />;
}
