import { DELIVERY_SPEEDS, formatCurrency } from '@/lib/format';
import type { PriceQuote } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Server-quoted totals. Never computed in the browser. */
export function PriceSummary({ quote }: { quote: PriceQuote }) {
  const remainingForFree = quote.freeShippingThreshold - (quote.subtotal - quote.discount);
  return (
    <dl className="grid gap-2 text-sm">
      <Row label="Subtotal" value={formatCurrency(quote.subtotal)} />
      {quote.discount > 0 ? <Row label={`Discount${quote.promoCode ? ` (${quote.promoCode})` : ''}`} value={`− ${formatCurrency(quote.discount)}`} tone="success" /> : null}
      <Row
        label={`${DELIVERY_SPEEDS[quote.deliverySpeed].label} shipping`}
        value={quote.shipping === 0 ? 'FREE' : formatCurrency(quote.shipping)}
        tone={quote.shipping === 0 ? 'success' : undefined}
      />
      <div className="my-1 h-px bg-border" />
      <div className="flex items-baseline justify-between">
        <dt className="font-display text-lg font-extrabold">Total</dt>
        <dd className="font-display text-xl font-extrabold">{formatCurrency(quote.total)}</dd>
      </div>
      {remainingForFree > 0 && quote.shipping > 0 && quote.deliverySpeed === 'STANDARD' ? (
        <p className="rounded-lg bg-brand-tint px-3 py-2 text-xs font-semibold text-brand-text">Add {formatCurrency(remainingForFree)} more for free standard shipping.</p>
      ) : null}
    </dl>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'success' }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-foreground-muted">{label}</dt>
      <dd className={cn('font-semibold', tone === 'success' && 'text-success')}>{value}</dd>
    </div>
  );
}
