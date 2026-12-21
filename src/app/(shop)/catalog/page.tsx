import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PartCardSkeleton } from '@/components/catalog/part-card';
import { PageContainer } from '@/components/shell/page-container';
import { CatalogView } from '@/features/catalog/catalog-view';

export const metadata: Metadata = { title: 'Parts catalogue' };

function CatalogFallback() {
  return (
    <PageContainer>
      <div className="shimmer h-9 w-64 rounded-lg" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <PartCardSkeleton key={i} />
        ))}
      </div>
    </PageContainer>
  );
}

export default function CatalogPage() {
  // The catalogue reads its filters from the URL, so it renders in the browser.
  return (
    <Suspense fallback={<CatalogFallback />}>
      <CatalogView />
    </Suspense>
  );
}
