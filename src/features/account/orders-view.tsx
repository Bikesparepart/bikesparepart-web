'use client';

import { CaretRight, Receipt } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Button, buttonClass } from '@/components/ui/button';
import { EmptyState, ErrorState, Skeleton } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { OrderStatusPill, PaymentStatusPill } from '@/features/account/order-status';
import { useOrders } from '@/hooks/use-orders';
import { errorMessage } from '@/lib/api';
import { formatCurrency, formatDateTime, PAYMENT_METHODS, plural } from '@/lib/format';

export function OrdersView() {
  const orders = useOrders();
  const items = orders.data?.pages.flatMap((page) => page.data) ?? [];

  return (
    <PageContainer className="max-w-4xl">
      <PageTitle title="My orders" description="Track your orders from placed to delivered." />
      {orders.isPending ? (
        <div className="grid gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : orders.isError ? (
        <ErrorState message={errorMessage(orders.error)} onRetry={() => void orders.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title="No orders yet"
          message="Orders you place will appear here."
          action={
            <Link href="/" className={buttonClass()}>
              Start shopping
            </Link>
          }
        />
      ) : (
        <>
          <ul className="grid gap-3">
            {items.map((order) => (
              <li key={order.id}>
                <Link href={`/orders/${order.id}`} className="flex items-center gap-4 rounded-2xl border border-border bg-surface p-4 shadow-card transition hover:border-brand/60">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-display text-lg font-extrabold">{order.orderCode}</p>
                      <p className="font-display text-lg font-extrabold">{formatCurrency(order.total)}</p>
                    </div>
                    <p className="text-sm text-foreground-muted">
                      {formatDateTime(order.createdAt)} · {plural(order.itemCount, 'item')} · {PAYMENT_METHODS[order.paymentMethod]}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <OrderStatusPill status={order.status} />
                      <PaymentStatusPill status={order.paymentStatus} />
                    </div>
                  </div>
                  <AppIcon icon={CaretRight} weight="bold" className="size-5 text-foreground-muted" />
                </Link>
              </li>
            ))}
          </ul>
          {orders.hasNextPage ? (
            <div className="mt-6 flex justify-center">
              <Button variant="outline" loading={orders.isFetchingNextPage} onClick={() => void orders.fetchNextPage()}>
                Load more orders
              </Button>
            </div>
          ) : null}
        </>
      )}
    </PageContainer>
  );
}
