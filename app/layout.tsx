import type { Metadata, Viewport } from 'next';
import { PwaRegistration } from '@/components/PwaRegistration';
import { configuredSiteOrigin } from '@/lib/site-origin';
import './fonts/cormorant-garamond.css';
import './fonts/manrope.css';
import './globals.css';
import { AppProvider } from '@/i18n/context';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { ToastRegion } from '@/components/ToastRegion';

export const viewport: Viewport = { themeColor: '#172B4D' };

export const metadata: Metadata = {
  metadataBase: configuredSiteOrigin(),
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'WonderHost', statusBarStyle: 'default' },
  icons: { apple: '/pwa/icon-192.png' },
  title: {
    default: 'WonderHost — Wonderful stays across Tunisia.',
    template: '%s | WonderHost',
  },
  description:
    'Discover remarkable homes, cliffside villas, mountain chalets, and peaceful retreats across Tunisia.',
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: 'WonderHost — Wonderful stays across Tunisia.',
    description:
      'Discover remarkable homes and unforgettable escapes across Tunisia.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WonderHost — Wonderful stays across Tunisia.',
    description:
      'Discover remarkable homes and unforgettable escapes across Tunisia.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning className="min-h-screen flex flex-col bg-wh-white text-wh-navy antialiased">
        <AppProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
          <ToastRegion />
          <PwaRegistration />
        </AppProvider>
      </body>
    </html>
  );
}
