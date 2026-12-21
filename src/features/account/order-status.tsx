import { Check, XCircle } from '@phosphor-icons/react/ssr';
import { Pill } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { ORDER_STATUS_LABELS, ORDER_TIMELINE, PAYMENT_STATUS_LABELS } from '@/lib/format';
import type { OrderStatus, PaymentStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const tone = status === 'DELIVERED' ? 'success' : status === 'CANCELLED' ? 'danger' : 'brand';
  return <Pill tone={tone}>{ORDER_STATUS_LABELS[status]}</Pill>;
}

export function PaymentStatusPill({ status }: { status: PaymentStatus }) {
  const tone = status === 'PAID' ? 'success' : status === 'FAILED' ? 'danger' : status === 'REFUNDED' ? 'neutral' : 'warning';
  return <Pill tone={tone}>{PAYMENT_STATUS_LABELS[status]}</Pill>;
}

/** Four-stage fulfilment timeline: Placed → Confirmed → Shipped → Delivered. */
export function OrderTimeline({ status }: { status: OrderStatus }) {
  if (status === 'CANCELLED') {
    return (
      <Pill tone="danger" icon={XCircle}>
        Order cancelled
      </Pill>
    );
  }
  const current = ORDER_TIMELINE.indexOf(status);
  return (
    <ol className="grid grid-cols-4" aria-label="Order progress">
      {ORDER_TIMELINE.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="relative flex flex-col items-center text-center" aria-current={i === current ? 'step' : undefined}>
            {i > 0 ? <span className={cn('absolute top-3 right-1/2 h-0.5 w-full', i <= current ? 'bg-brand' : 'bg-border')} aria-hidden /> : null}
            <span className={cn('relative grid size-6 place-items-center rounded-full border-2', done ? 'border-brand bg-brand text-on-brand' : 'border-disabled bg-surface')}>
              {done ? <AppIcon icon={Check} weight="bold" className="size-3.5" /> : null}
            </span>
            <span className={cn('mt-2 text-xs font-bold', done ? 'text-foreground' : 'text-foreground-muted')}>{ORDER_STATUS_LABELS[step]}</span>
            <span className="sr-only">{done ? 'done' : 'pending'}</span>
          </li>
        );
      })}
    </ol>
  );
}
