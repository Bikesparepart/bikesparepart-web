'use client';

import { LockKey, ShoppingBag, Trash, WarningCircle } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { QuantityStepper } from '@/components/catalog/commerce';
import { PartThumbnail } from '@/components/catalog/part-thumbnail';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { buttonClass } from '@/components/ui/button';
import { Card, EmptyState, ErrorState, Notice, Pill, Skeleton } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { CouponField } from '@/features/cart/coupon-field';
import { PriceSummary } from '@/features/cart/price-summary';
import { useCart, useCartActions, useCartQuote } from '@/hooks/use-cart';
import { errorMessage } from '@/lib/api';
import { MAX_LINE_QUANTITY } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import type { CartItem } from '@/lib/types';
import { cn } from '@/lib/utils';

export function CartView() {
  const { cart, isEmpty, allAvailable, isPending, isError, error, refetch } = useCart();
  const quote = useCartQuote(cart);
  const actions = useCartActions();
  const count = cart.itemCount;

  if (isPending) {
    return (
      <PageContainer>
        <Skeleton className="mb-6 h-9 w-48" />
        <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="grid gap-3">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
          <Skeleton className="h-72" />
        </div>
      </PageContainer>
    );
  }
  if (isError) return <PageContainer><ErrorState message={errorMessage(error)} onRetry={() => void refetch()} /></PageContainer>;
  if (isEmpty) {
    return (
      <PageContainer>
        <EmptyState
          icon={ShoppingBag}
          title="Your cart is empty"
          message="Find parts for your bike and add them here."
          action={
            <Link href="/categories" className={buttonClass()}>
              Browse categories
            </Link>
          }
        />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="pb-40 sm:pb-8">
      <PageTitle title={count > 0 ? `My cart (${count})` : 'My cart'} />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
        <div className="grid gap-3">
          {actions.busy ? <div className="h-0.5 animate-pulse rounded bg-brand" aria-hidden /> : null}
          {cart.items.map((item) => (
            <CartLine key={item.id} item={item} busy={actions.busy} onQuantity={(q) => actions.update.mutate({ itemId: item.id, quantity: q })} onRemove={() => actions.remove.mutate(item.id)} />
          ))}
          {!allAvailable ? (
            <Notice tone="danger" icon={WarningCircle}>
              Some items exceed available stock. Adjust them to continue.
            </Notice>
          ) : null}
        </div>

        <div className="grid gap-4 lg:sticky lg:top-20">
          <Card>
            <CouponField
              promoCode={quote.prefs.promoCode}
              description={quote.data?.quote.promoDescription ?? null}
              deliverySpeed={quote.prefs.deliverySpeed}
              droppedMessage={quote.data?.droppedPromo ? `${quote.data.droppedPromo.code} was removed: ${quote.data.droppedPromo.message}` : null}
            />
          </Card>
          <Card>
            <h2 className="mb-3 font-display text-lg font-extrabold">Order summary</h2>
            {quote.data ? (
              <PriceSummary quote={quote.data.quote} />
            ) : quote.isError ? (
              <p className="text-sm text-danger">{errorMessage(quote.error)}</p>
            ) : (
              <div className="grid gap-2">
                <Skeleton className="h-4" />
                <Skeleton className="h-4" />
                <Skeleton className="h-6" />
              </div>
            )}
            <Link
              href="/checkout"
              aria-disabled={!allAvailable || !quote.data}
              className={buttonClass('primary', 'lg', 'mt-5 hidden w-full sm:flex')}
            >
              <AppIcon icon={LockKey} className="size-5" /> Checkout
            </Link>
          </Card>
          <p className="flex items-center justify-center gap-1.5 text-xs text-foreground-muted">
            <AppIcon icon={LockKey} className="size-4" /> Prices are confirmed by the server at checkout
          </p>
        </div>
      </div>

      {/* Checkout bar on phones */}
      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-border bg-elevated p-3 shadow-raised sm:hidden">
        <div>
          <p className="text-xs text-foreground-muted">Total</p>
          <p className="font-display text-lg font-extrabold">{quote.data ? formatCurrency(quote.data.quote.total) : '—'}</p>
        </div>
        <Link href="/checkout" aria-disabled={!allAvailable || !quote.data} className={buttonClass('primary', 'md', 'flex-1')}>
          <AppIcon icon={LockKey} className="size-5" /> Checkout
        </Link>
      </div>
    </PageContainer>
  );
}

function CartLine({ item, busy, onQuantity, onRemove }: { item: CartItem; busy: boolean; onQuantity: (quantity: number) => void; onRemove: () => void }) {
  const part = item.part;
  const max = part.stock > 0 ? Math.min(part.stock, MAX_LINE_QUANTITY) : item.quantity;
  return (
    <article className={cn('flex gap-3 rounded-2xl border bg-surface p-3 shadow-card sm:gap-4 sm:p-4', item.available ? 'border-border' : 'border-danger/40')}>
      <Link href={`/parts/${part.id}`} className="w-20 shrink-0 sm:w-24">
        <PartThumbnail part={part} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="part-number text-brand-text">{part.partNumber}</p>
            <Link href={`/parts/${part.id}`} className="line-clamp-2 text-sm font-bold hover:underline">
              {part.name}
            </Link>
            <p className="mt-0.5 text-xs text-foreground-muted">{formatCurrency(item.unitPrice)} each</p>
          </div>
          <button type="button" onClick={onRemove} disabled={busy} className="grid size-9 place-items-center rounded-lg text-foreground-muted hover:bg-danger-tint hover:text-danger disabled:opacity-40" aria-label={`Remove ${part.name}`}>
            <AppIcon icon={Trash} className="size-5" />
          </button>
        </div>
        {!item.available ? (
          <Pill tone="danger" icon={WarningCircle} className="mt-2 normal-case">
            {part.stock <= 0 ? 'Out of stock: remove to continue' : `Only ${part.stock} available: reduce quantity`}
          </Pill>
        ) : null}
        <div className="mt-2 flex items-center justify-between gap-2">
          <QuantityStepper quantity={item.quantity} max={max} disabled={busy} onChange={onQuantity} label={`Quantity of ${part.name}`} />
          <p className="font-display text-base font-extrabold">{formatCurrency(item.lineTotal)}</p>
        </div>
      </div>
    </article>
  );
}
