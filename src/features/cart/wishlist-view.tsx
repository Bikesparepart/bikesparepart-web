'use client';

import { Heart } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { PartCard } from '@/components/catalog/part-card';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Button, buttonClass } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/feedback';
import { useVehicle } from '@/hooks/use-vehicle';
import { plural } from '@/lib/format';
import { useStore } from '@/lib/persistent-store';
import { wishlistStore } from '@/lib/stores';

/** Saved parts, kept on this device. Prices shown are from when the part was saved. */
export function WishlistView() {
  const parts = useStore(wishlistStore);
  const { filter } = useVehicle();
  return (
    <PageContainer>
      <PageTitle
        title="Wishlist"
        description={parts.length ? `${plural(parts.length, 'saved part')} · open a part for its current price and stock` : undefined}
        actions={
          parts.length ? (
            <Button variant="outline" size="sm" onClick={() => wishlistStore.reset()}>
              Clear wishlist
            </Button>
          ) : null
        }
      />
      {parts.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          message="Click the heart on any part to save it here for later."
          action={
            <Link href="/categories" className={buttonClass()}>
              Browse categories
            </Link>
          }
        />
      ) : (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {parts.map((part) => (
            <li key={part.id}>
              <PartCard part={part} vehicle={filter} className="h-full" />
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
