'use client';

import { CaretLeft, CaretRight, ShoppingCart } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StockDot } from '@/components/catalog/commerce';
import { ExplodedView } from '@/components/catalog/exploded-view';
import { PageContainer } from '@/components/shell/page-container';
import { Button } from '@/components/ui/button';
import { ErrorState, Notice } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { useCartActions } from '@/hooks/use-cart';
import { usePlate } from '@/hooks/use-catalog';
import { errorMessage, isStatus } from '@/lib/api';
import { catalogueHref, partHref, plateHref } from '@/lib/catalog';
import { formatCurrency } from '@/lib/format';
import type { PlateDetail, PlateRow } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * One catalogue plate: the exploded view with numbered pins beside its parts
 * table. A pin and its rows select each other; rows on sale can be added to
 * the cart, the others are listed as not yet available.
 */
export function PlateView({ plateId }: { plateId: string }) {
  const query = usePlate(plateId);
  if (query.isPending) return <PlateSkeleton />;
  if (query.isError) {
    return (
      <PageContainer>
        {isStatus(query.error, 404) || isStatus(query.error, 400) ? (
          <ErrorState message="This plate is not in a published catalogue." />
        ) : (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }
  return <PlateContent plate={query.data} />;
}

function PlateContent({ plate }: { plate: PlateDetail }) {
  const params = useSearchParams();
  const router = useRouter();
  const [selected, setSelected] = useState<string | null>(params.get('fig'));
  const rowRefs = useRef(new Map<string, HTMLElement>());
  const vehicle = { brandId: plate.model.brand.id, modelId: plate.model.id };

  const byFig = useMemo(() => {
    const map = new Map<string, PlateRow[]>();
    for (const row of plate.rows) map.set(row.figNo, [...(map.get(row.figNo) ?? []), row]);
    return map;
  }, [plate.rows]);
  const available = plate.rows.filter((r) => r.part).length;

  const select = (fig: string, scroll: boolean) => {
    setSelected(fig);
    router.replace(plateHref(plate.id, fig), { scroll: false });
    if (scroll) rowRefs.current.get(fig)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  // A figure from the link (e.g. from a part page) is brought into view once.
  const initialFig = useRef(params.get('fig'));
  useEffect(() => {
    const fig = initialFig.current;
    if (fig) rowRefs.current.get(fig)?.scrollIntoView({ block: 'center' });
  }, []);

  return (
    <PageContainer>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-foreground-muted">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span aria-hidden>/</span>
        <Link href={catalogueHref(plate.model.id)} className="hover:text-foreground">
          {plate.model.brand.name} {plate.model.name} catalogue
        </Link>
        <span aria-hidden>/</span>
        <span className="font-semibold text-foreground">Plate {plate.plateNo}</span>
      </nav>

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="eyebrow text-brand-text">
            Plate {plate.plateNo}
            {plate.category ? ` · ${plate.category.name}` : ''}
          </p>
          <h1 className="font-display text-2xl leading-tight font-extrabold sm:text-3xl">{plate.title}</h1>
          <p className="mt-1 text-sm text-foreground-muted">
            {plate.rows.length} parts listed · {available} available online
          </p>
        </div>
        <PlatePager plate={plate} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="lg:sticky lg:top-20 lg:self-start">
          {plate.diagram ? (
            <ExplodedView
              src={plate.diagram.url}
              alt={`Plate ${plate.plateNo}: ${plate.title} exploded view`}
              width={plate.diagram.width}
              height={plate.diagram.height}
              hotspots={plate.hotspots}
              selectedFig={selected}
              onSelect={(fig) => select(fig, true)}
              pinInfo={(fig) => {
                const rows = byFig.get(fig);
                if (!rows) return undefined;
                return { label: rows.map((r) => r.description).join(' / '), available: rows.some((r) => r.part) };
              }}
            />
          ) : (
            <Notice tone="info">The diagram for this plate is not available yet.</Notice>
          )}
          <p className="mt-2 text-xs text-foreground-muted">
            Tap a number to find the part. Zoom with the buttons, pinch, Ctrl + scroll or a double click; drag to move around.
          </p>
        </div>

        <section aria-label="Parts on this plate" className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
          <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] gap-3 border-b border-border bg-muted/60 px-3 py-2 text-[0.6875rem] font-bold tracking-wide text-foreground-muted uppercase">
            <span>Fig.</span>
            <span>Part</span>
            <span className="text-right">Price</span>
          </div>
          <ol className="divide-y divide-border">
            {plate.rows.map((row, i) => {
              const first = plate.rows.findIndex((r) => r.figNo === row.figNo) === i;
              return (
                <li
                  key={row.id}
                  ref={(node) => {
                    if (!first) return;
                    if (node) rowRefs.current.set(row.figNo, node);
                    else rowRefs.current.delete(row.figNo);
                  }}
                >
                  <PlateRowItem row={row} selected={row.figNo === selected} onSelect={() => select(row.figNo, false)} vehicle={vehicle} />
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="mt-8 flex justify-center">
        <PlatePager plate={plate} />
      </div>
      <p className="mt-6 text-center text-xs text-foreground-muted">
        Part numbers from {plate.document.title}
        {plate.document.revision ? ` (${plate.document.revision})` : ''}. Check the part number against your bike before ordering.
      </p>
    </PageContainer>
  );
}

function PlateRowItem({ row, selected, onSelect, vehicle }: { row: PlateRow; selected: boolean; onSelect: () => void; vehicle: { brandId: string; modelId: string } }) {
  const { add, addingPartId } = useCartActions();
  const part = row.part;
  return (
    <div
      className={cn('grid cursor-pointer grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/60', selected && 'bg-brand-tint hover:bg-brand-tint')}
      onClick={onSelect}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelect();
        }}
        aria-pressed={selected}
        aria-label={`Show figure ${row.figNo} on the diagram`}
        className={cn(
          'grid h-8 min-w-8 place-items-center rounded-full border-2 px-1 text-xs font-extrabold tabular-nums',
          selected ? 'border-canary bg-ink text-canary' : part ? 'border-ink bg-canary text-ink' : 'border-border text-foreground-muted',
        )}
      >
        {row.figNo}
      </button>
      <div className="min-w-0">
        {part ? (
          <Link href={partHref(part.id, vehicle)} onClick={(e) => e.stopPropagation()} className="block truncate text-sm font-bold hover:underline">
            {part.name}
          </Link>
        ) : (
          <p className="truncate text-sm font-bold text-foreground-muted">{row.description}</p>
        )}
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-foreground-muted">
          <span className="part-number text-brand-text">{row.partNumber}</span>
          {row.quantity ? <span>Qty {row.quantity}</span> : null}
          {row.remarks ? <span className="truncate">{row.remarks}</span> : null}
        </p>
      </div>
      <div className="text-right">
        {part ? (
          <div className="flex items-center justify-end gap-2">
            <div>
              <p className="text-sm font-extrabold tabular-nums">{formatCurrency(part.price)}</p>
              <StockDot stock={part.stock} className="text-[0.6875rem]" />
            </div>
            <Button
              size="sm"
              className="size-9 rounded-full p-0"
              disabled={!part.inStock}
              loading={addingPartId === part.id}
              onClick={(e) => {
                e.stopPropagation();
                add(part.id, { name: part.name });
              }}
              aria-label={part.inStock ? `Add ${part.name} to cart` : `${part.name} is out of stock`}
              title={part.inStock ? 'Add to cart' : 'Out of stock'}
            >
              {addingPartId === part.id ? null : <AppIcon icon={ShoppingCart} weight="bold" className="size-4" />}
            </Button>
          </div>
        ) : (
          <span className="text-xs font-semibold text-foreground-muted">Not available yet</span>
        )}
      </div>
    </div>
  );
}

function PlatePager({ plate }: { plate: PlateDetail }) {
  const link = 'inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface px-3 text-sm font-semibold transition hover:border-brand';
  return (
    <div className="flex gap-2">
      {plate.previous ? (
        <Link href={plateHref(plate.previous.id)} className={link} title={plate.previous.title}>
          <AppIcon icon={CaretLeft} weight="bold" className="size-4" /> Plate {plate.previous.plateNo}
        </Link>
      ) : null}
      {plate.next ? (
        <Link href={plateHref(plate.next.id)} className={link} title={plate.next.title}>
          Plate {plate.next.plateNo} <AppIcon icon={CaretRight} weight="bold" className="size-4" />
        </Link>
      ) : null}
    </div>
  );
}

export function PlateSkeleton() {
  return (
    <PageContainer>
      <div className="shimmer mb-4 h-4 w-64 rounded" />
      <div className="shimmer h-9 w-72 max-w-full rounded-lg" />
      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="shimmer aspect-[4/3] rounded-2xl" />
        <div className="grid content-start gap-2">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="shimmer h-14 rounded-xl" />
          ))}
        </div>
      </div>
    </PageContainer>
  );
}
