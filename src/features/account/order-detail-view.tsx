'use client';

import { CheckCircle, Clock, LockKey, MapPin, Truck, Wallet } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { toast } from 'sonner';
import { PageContainer } from '@/components/shell/page-container';
import { SupportCard } from '@/components/support-card';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, ErrorState, Skeleton } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { OrderTimeline, PaymentStatusPill } from '@/features/account/order-status';
import { useOrder } from '@/hooks/use-orders';
import { useRazorpayPayment } from '@/hooks/use-razorpay';
import { errorMessage, isStatus } from '@/lib/api';
import { DELIVERY_SPEEDS, formatCurrency, formatDateTime, formatMobile, PAYMENT_METHODS, PAYMENT_STATUS_LABELS } from '@/lib/format';

/** Order confirmation (right after checkout) and tracking. */
export function OrderDetailView({ orderId }: { orderId: string }) {
  const justPlaced = useSearchParams().get('placed') === '1';
  const query = useOrder(orderId);
  const order = query.data;
  const razorpay = useRazorpayPayment();

  const payNow = async () => {
    if (!order || razorpay.paying) return;
    try {
      const outcome = await razorpay.pay(order.id);
      if (outcome.kind === 'paid') toast.success('Payment received. Thank you!');
    } catch (e) {
      toast.error(errorMessage(e) || 'Payment could not be completed. Please try again.');
      void query.refetch();
    }
  };

  if (query.isPending) {
    return (
      <PageContainer className="max-w-4xl">
        <Skeleton className="mb-4 h-40" />
        <Skeleton className="h-64" />
      </PageContainer>
    );
  }
  if (query.isError || !order) {
    return (
      <PageContainer className="max-w-4xl">
        {isStatus(query.error, 404) || isStatus(query.error, 400) ? <ErrorState message="This order was not found." /> : <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />}
      </PageContainer>
    );
  }

  const address = order.address;
  const awaitingPayment = order.canPay;
  return (
    <PageContainer className="max-w-4xl">
      {justPlaced && awaitingPayment ? (
        <div className="mb-6 flex flex-col items-center rounded-3xl bg-warning-tint px-4 py-8 text-center">
          <AppIcon icon={Clock} weight="fill" className="size-16 text-warning" />
          <h1 className="mt-3 font-display text-2xl font-extrabold">Your order is placed. Payment is pending.</h1>
          <p className="mt-1 max-w-md text-sm text-foreground-muted">Complete the payment to send it for confirmation.{order.paymentExpiresAt ? ` Unpaid orders are cancelled at ${formatDateTime(order.paymentExpiresAt)}.` : ''}</p>
          <Button size="lg" className="mt-5" onClick={() => void payNow()} loading={razorpay.paying}>
            {razorpay.paying ? null : <AppIcon icon={LockKey} className="size-5" />} Pay {formatCurrency(order.total)}
          </Button>
        </div>
      ) : justPlaced ? (
        <div className="mb-6 flex flex-col items-center rounded-3xl bg-success-tint px-4 py-8 text-center">
          <AppIcon icon={CheckCircle} weight="fill" className="size-16 text-success" />
          <h1 className="mt-3 font-display text-2xl font-extrabold">Thank you! Your order is placed.</h1>
          <p className="mt-1 text-sm text-foreground-muted">We have sent it for confirmation. You can track it here at any time.</p>
        </div>
      ) : (
        <nav className="mb-4 text-sm text-foreground-muted">
          <Link href="/orders" className="hover:text-foreground">
            ← All orders
          </Link>
        </nav>
      )}

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="eyebrow text-brand-text">Order</p>
            <h2 className="font-display text-2xl font-extrabold select-all">{order.orderCode}</h2>
            <p className="text-sm text-foreground-muted">Placed {formatDateTime(order.createdAt)}</p>
          </div>
          <PaymentStatusPill status={order.paymentStatus} />
        </div>
        <div className="mt-6">
          <OrderTimeline status={order.status} />
        </div>
        <p className="mt-5 flex items-start gap-2 text-sm text-foreground-muted">
          <AppIcon icon={Truck} className="size-5 text-brand-text" />
          <span>
            {DELIVERY_SPEEDS[order.deliverySpeed].label}. {order.deliveryEstimate.note}
          </span>
        </p>
      </Card>

      <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <Card>
          <h3 className="mb-3 font-display text-lg font-extrabold">Items</h3>
          <ul className="divide-y divide-border">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-start gap-3 py-3 first:pt-0">
                <div className="min-w-0 flex-1">
                  <p className="part-number text-brand-text">{item.part.partNumber}</p>
                  <Link href={`/parts/${item.partId}`} className="text-sm font-semibold hover:underline">
                    {item.part.name}
                  </Link>
                  <p className="text-xs text-foreground-muted">
                    {item.quantity} × {formatCurrency(item.unitPrice)}
                  </p>
                </div>
                <p className="text-sm font-bold">{formatCurrency(item.totalPrice)}</p>
              </li>
            ))}
          </ul>
          <dl className="mt-3 grid gap-1.5 border-t border-border pt-3 text-sm">
            <Line label="Subtotal" value={formatCurrency(order.subtotal)} />
            {order.discount > 0 ? <Line label={`Discount${order.promoCode ? ` (${order.promoCode})` : ''}`} value={`− ${formatCurrency(order.discount)}`} /> : null}
            <Line label="Shipping" value={order.shipping === 0 ? 'FREE' : formatCurrency(order.shipping)} />
            <div className="mt-1 flex justify-between font-display text-lg font-extrabold">
              <dt>Total</dt>
              <dd>{formatCurrency(order.total)}</dd>
            </div>
          </dl>
        </Card>
        <div className="grid content-start gap-4">
          <Card>
            <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-extrabold">
              <AppIcon icon={MapPin} className="size-5 text-brand-text" /> Delivery address
            </h3>
            <p className="text-sm font-bold">{address.fullName}</p>
            <p className="text-sm whitespace-pre-line text-foreground-muted">
              {[address.line1, address.line2, `${address.city}, ${address.state} ${address.pincode}`].filter(Boolean).join('\n')}
            </p>
            <p className="mt-1 text-sm text-foreground-muted">{formatMobile(address.mobileNumber)}</p>
          </Card>
          <Card>
            <h3 className="mb-2 flex items-center gap-2 font-display text-lg font-extrabold">
              <AppIcon icon={Wallet} className="size-5 text-brand-text" /> Payment
            </h3>
            <p className="text-sm font-semibold">
              {PAYMENT_METHODS[order.paymentMethod]} · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
            </p>
            <p className="mt-1 text-xs text-foreground-muted">{order.paymentNote}</p>
            {awaitingPayment && !justPlaced ? (
              <>
                {order.paymentExpiresAt ? <p className="mt-2 text-xs font-semibold text-warning">Pay by {formatDateTime(order.paymentExpiresAt)} or the order is cancelled.</p> : null}
                <Button className="mt-3 w-full" onClick={() => void payNow()} loading={razorpay.paying}>
                  {razorpay.paying ? null : <AppIcon icon={LockKey} className="size-4" />} Pay {formatCurrency(order.total)}
                </Button>
              </>
            ) : null}
          </Card>
          <SupportCard title="Need help with this order?" message={`Quote order ${order.orderCode} when you contact us.`} emailSubject={`Order ${order.orderCode}`} />
        </div>
      </div>

      {justPlaced ? (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/" className={buttonClass('primary', 'lg')}>
            Continue shopping
          </Link>
          <Link href="/orders" className={buttonClass('outline', 'lg')}>
            View all orders
          </Link>
        </div>
      ) : null}
    </PageContainer>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-foreground-muted">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
