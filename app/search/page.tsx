import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { SearchResultsClient } from '@/components/SearchResultsClient';

export const metadata: Metadata = {
  title: 'Explore stays',
  description: 'Search and filter vacation rentals around the world on WonderHost.',
};

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-16 text-sm text-wh-muted">
          Loading stays...
        </div>
      }
    >
      <SearchResultsClient />
    </Suspense>
  );
}
