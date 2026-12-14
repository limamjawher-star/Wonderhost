import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';

export const metadata: Metadata = {
  title: 'WonderHost — Wonderful stays across Tunisia.',
  description:
    'Discover remarkable homes, villas, chalets, and coastal retreats across Tunisia.',
};

export default function HomePage() {
  return <HomeClient />;
}
