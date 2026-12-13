import type { Metadata, Viewport } from 'next';
import { PwaRegistration } from '@/components/PwaRegistration';
import { configuredSiteOrigin } from '@/lib/site-origin';
import { Cormorant_Garamond, Manrope } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/i18n/context';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { MobileBottomNav } from '@/components/MobileBottomNav';
import { ToastRegion } from '@/components/ToastRegion';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const manrope = Manrope({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-manrope',
  display: 'swap',
});

export const viewport: Viewport = { themeColor: '#172B4D' };

export const metadata: Metadata = {
  metadataBase: configuredSiteOrigin(),
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'WonderHost', statusBarStyle: 'default' },
  icons: { apple: '/pwa/icon-192.png' },
  title: {
    default: 'WonderHost — Wonderful stays. Everywhere.',
    template: '%s | WonderHost',
  },
  description:
    'Discover remarkable homes, cliffside villas, mountain chalets, and peaceful retreats around the world.',
  robots: {
    index: false,
    follow: false,
  },
  openGraph: {
    title: 'WonderHost — Wonderful stays. Everywhere.',
    description:
      'Discover remarkable homes and unforgettable escapes around the world.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'WonderHost — Wonderful stays. Everywhere.',
    description:
      'Discover remarkable homes and unforgettable escapes around the world.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${cormorant.variable} ${manrope.variable}`}>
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
