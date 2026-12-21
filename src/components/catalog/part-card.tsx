'use client';

import { CheckCircle, Lightning, ShoppingCart } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { forwardRef } from 'react';
import { PriceTag, QualityPill, SamplePill, StockDot } from '@/components/catalog/commerce';
import { PartThumbnail } from '@/components/catalog/part-thumbnail';
import { WishlistButton } from '@/components/catalog/wishlist-button';
import { Button } from '@/components/ui/button';
import { AppIcon } from '@/components/ui/icon';
import { useCartActions } from '@/hooks/use-cart';
import { partHref, type VehicleFilter } from '@/lib/catalog';
import type { PartSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Product card: studio image, badges, brand · assembly overline, name, part
 * number and figure, price, stock, wishlist, Add (and optionally Buy now).
 */
export const PartCard = forwardRef<
  HTMLElement,
  { part: PartSummary; vehicle?: VehicleFilter; fitsLabel?: string | null; highlighted?: boolean; showBuyNow?: boolean; className?: string }
>(function PartCard({ part, vehicle, fitsLabel, highlighted = false, showBuyNow = false, className }, ref) {
  const { add, addingPartId } = useCartActions();
  const href = partHref(part.id, vehicle);
  const busy = addingPartId === part.id;

  const addButton = (
    <Button
      variant={showBuyNow ? 'outline' : 'primary'}
      size="sm"
      className={cn('relative z-10 shrink-0 rounded-full', showBuyNow ? 'px-3' : 'px-3.5')}
      disabled={!part.inStock}
      loading={busy}
      onClick={() => add(part.id, { name: part.name })}
      aria-label={part.inStock ? `Add ${part.name} to cart` : `${part.name} is out of stock`}
      title={part.inStock ? 'Add to cart' : 'Out of stock'}
    >
      {busy ? null : <AppIcon icon={ShoppingCart} weight="bold" className="size-4" />}
      {showBuyNow ? null : 'Add'}
    </Button>
  );

  return (
    <article
      ref={ref}
      className={cn(
        'group relative flex flex-col rounded-2xl border border-border/70 bg-surface p-2 shadow-card transition duration-300 ease-out hover:-translate-y-1 hover:border-border hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        highlighted && 'highlight-pulse border-brand ring-2 ring-brand',
        className,
      )}
    >
      <Link href={href} className="block" tabIndex={-1} aria-hidden>
        <PartThumbnail part={part} />
      </Link>
      <div className="absolute top-4 right-14 left-4 flex flex-wrap gap-1">
        {part.qualityGrade === 'OEM' ? <QualityPill grade="OEM" /> : null}
        {part.isSample ? <SamplePill /> : null}
      </div>
      <WishlistButton part={part} className="absolute top-4 right-4 z-10" />

      <div className="flex min-h-0 flex-1 flex-col px-1.5 pt-3 pb-1">
        <p className="truncate text-[0.6875rem] font-semibold tracking-wide text-foreground-muted uppercase">
          {part.brand.name} · {part.category.name}
        </p>
        <h3 className="mt-1 line-clamp-2 text-[0.9375rem] leading-snug font-bold text-foreground">
          <Link href={href} className="after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none">
            {part.name}
          </Link>
        </h3>
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-[0.6875rem] text-foreground-muted">
          <span className="part-number truncate text-[0.6875rem] text-brand-text">{part.partNumber}</span>
          <span aria-hidden>·</span>
          <span className="shrink-0">
            {part.plateNo} · Fig. {part.figNo}
          </span>
        </p>
        {fitsLabel ? (
          <p className="mt-1.5 inline-flex items-center gap-1 text-xs font-bold text-success">
            <AppIcon icon={CheckCircle} weight="fill" className="size-4" /> {fitsLabel}
          </p>
        ) : null}

        <div className="mt-auto pt-3">
          <div className="flex items-end justify-between gap-2">
            <PriceTag price={part.price} mrp={part.mrp} stacked />
            {showBuyNow ? null : addButton}
          </div>
          <StockDot stock={part.stock} className="mt-2" />
        </div>

        {showBuyNow ? (
          <div className="mt-3 flex gap-2">
            {addButton}
            <Button size="sm" className="relative z-10 flex-1 rounded-full" disabled={!part.inStock || busy} onClick={() => add(part.id, { buyNow: true })}>
              <AppIcon icon={Lightning} weight="bold" className="size-4" />
              {part.inStock ? 'Buy now' : 'Out of stock'}
            </Button>
          </div>
        ) : null}
      </div>
    </article>
  );
});

export function PartCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/70 bg-surface p-2">
      <div className="shimmer aspect-square rounded-xl" />
      <div className="px-1.5 pt-3 pb-1">
        <div className="shimmer h-3 w-1/2 rounded" />
        <div className="shimmer mt-2 h-4 w-5/6 rounded" />
        <div className="shimmer mt-2 h-3 w-2/3 rounded" />
        <div className="mt-4 flex items-end justify-between">
          <div className="shimmer h-6 w-1/3 rounded" />
          <div className="shimmer h-9 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}
