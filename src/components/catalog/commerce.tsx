import { Minus, Plus, SealCheck, Wrench } from '@phosphor-icons/react/ssr';
import { Pill } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { discountPercent, formatCurrency } from '@/lib/format';
import { cn } from '@/lib/utils';

export function PriceTag({ price, mrp, large = false, stacked = false, className }: { price: number; mrp: number; large?: boolean; stacked?: boolean; className?: string }) {
  const saving = discountPercent(price, mrp);
  if (stacked) {
    return (
      <div className={cn('min-w-0', className)}>
        <p className="font-display text-xl leading-none font-extrabold tracking-tight text-foreground tabular-nums">{formatCurrency(price)}</p>
        {saving > 0 ? (
          <p className="mt-1.5 flex items-baseline gap-1.5 text-xs whitespace-nowrap">
            <span className="text-foreground-muted line-through">{formatCurrency(mrp)}</span>
            <span className="font-bold text-success">{saving}% off</span>
          </p>
        ) : null}
      </div>
    );
  }
  return (
    <div className={cn('flex flex-wrap items-baseline gap-x-2 gap-y-0.5', className)}>
      <span className={cn('font-display font-extrabold text-foreground', large ? 'text-3xl' : 'text-lg')}>{formatCurrency(price)}</span>
      {saving > 0 ? (
        <>
          <span className={cn('text-foreground-muted line-through', large ? 'text-base' : 'text-xs')}>MRP {formatCurrency(mrp)}</span>
          <span className={cn('font-extrabold text-success', large ? 'text-sm' : 'text-xs')}>{saving}% off</span>
        </>
      ) : null}
    </div>
  );
}

export function QualityPill({ grade }: { grade: 'OEM' | 'AFTERMARKET' }) {
  return grade === 'OEM' ? (
    <Pill tone="solid" icon={SealCheck}>
      Genuine OEM
    </Pill>
  ) : (
    <Pill tone="neutral" icon={Wrench}>
      Aftermarket
    </Pill>
  );
}

export function SamplePill() {
  return (
    <Pill tone="warning" className="tracking-widest">
      Sample
    </Pill>
  );
}

export function StockPill({ stock }: { stock: number }) {
  if (stock <= 0) return <Pill tone="danger">Out of stock</Pill>;
  if (stock <= 5) return <Pill tone="warning">Only {stock} left</Pill>;
  return <Pill tone="success">In stock</Pill>;
}

/** Quiet stock line for cards: a status dot and a short label. */
export function StockDot({ stock, className }: { stock: number; className?: string }) {
  const status =
    stock <= 0
      ? { text: 'text-danger', dot: 'bg-danger', label: 'Out of stock' }
      : stock <= 5
        ? { text: 'text-warning', dot: 'bg-warning', label: `Only ${stock} left` }
        : { text: 'text-success', dot: 'bg-success', label: 'In stock' };
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-semibold', status.text, className)}>
      <span className={cn('size-1.5 rounded-full', status.dot)} aria-hidden />
      {status.label}
    </span>
  );
}

/** − qty + with bounds; announces the value to screen readers. */
export function QuantityStepper({
  quantity,
  max,
  onChange,
  disabled = false,
  label = 'Quantity',
}: {
  quantity: number;
  max: number;
  onChange: (quantity: number) => void;
  disabled?: boolean;
  label?: string;
}) {
  const button = 'grid size-9 place-items-center rounded-lg text-foreground transition hover:bg-surface disabled:opacity-40';
  return (
    <div className="inline-flex items-center gap-1 rounded-xl bg-muted p-1" role="group" aria-label={label}>
      <button type="button" className={button} onClick={() => onChange(quantity - 1)} disabled={disabled || quantity <= 1} aria-label="Decrease quantity">
        <AppIcon icon={Minus} weight="bold" className="size-4" />
      </button>
      <span className="min-w-8 text-center text-sm font-extrabold tabular-nums" aria-live="polite">
        {quantity}
      </span>
      <button type="button" className={button} onClick={() => onChange(quantity + 1)} disabled={disabled || quantity >= max} aria-label="Increase quantity">
        <AppIcon icon={Plus} weight="bold" className="size-4" />
      </button>
    </div>
  );
}
