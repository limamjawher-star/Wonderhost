import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'WonderHost Select',
  description: 'Explore the WonderHost curated accommodation collection.',
  robots: { index: false, follow: false },
};

export default function SelectLayout({ children }: { children: React.ReactNode }) {
  return children;
}
