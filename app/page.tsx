import type { Metadata } from 'next';
import { HomeClient } from '@/components/HomeClient';

export const metadata: Metadata = {
  title: 'WonderHost — Wonderful stays. Everywhere.',
  description:
    'Discover remarkable homes, villas, chalets, and coastal retreats around the world.',
};

export default function HomePage() {
  return <HomeClient />;
}
