'use client';

import { Heart } from '@phosphor-icons/react/ssr';
import { toast } from 'sonner';
import { AppIcon } from '@/components/ui/icon';
import { useStore } from '@/lib/persistent-store';
import { toggleWishlist, wishlistStore } from '@/lib/stores';
import type { PartSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

export function useIsWishlisted(partId: string): boolean {
  return useStore(wishlistStore).some((p) => p.id === partId);
}

export function WishlistButton({ part, className }: { part: PartSummary; className?: string }) {
  const saved = useIsWishlisted(part.id);
  return (
    <button
      type="button"
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        const added = toggleWishlist(part);
        toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
      }}
      aria-pressed={saved}
      aria-label={saved ? `Remove ${part.name} from wishlist` : `Save ${part.name} to wishlist`}
      className={cn('grid size-9 place-items-center rounded-full bg-surface/95 shadow-card ring-1 ring-border transition hover:scale-105', saved ? 'text-danger' : 'text-foreground-muted', className)}
    >
      <AppIcon icon={Heart} weight={saved ? 'fill' : 'duotone'} className="size-5" />
    </button>
  );
}
