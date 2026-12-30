'use client';

import { CheckCircle, Copy, Info, Lightning, LockKey, SealCheck, ShieldCheck, ShoppingCart, Truck, Warning } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { BrandBadge } from '@/components/catalog/brand-badge';
import { PriceTag, QualityPill, QuantityStepper, SamplePill, StockPill } from '@/components/catalog/commerce';
import { PartThumbnail } from '@/components/catalog/part-thumbnail';
import { WishlistButton } from '@/components/catalog/wishlist-button';
import { PageContainer } from '@/components/shell/page-container';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, ErrorState, IconTile, Notice, Skeleton } from '@/components/ui/feedback';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { useCartActions } from '@/hooks/use-cart';
import { usePart } from '@/hooks/use-catalog';
import { useVehicle } from '@/hooks/use-vehicle';
import { errorMessage, isStatus } from '@/lib/api';
import { catalogHref, plateHref, type VehicleFilter } from '@/lib/catalog';
import { MAX_LINE_QUANTITY } from '@/lib/constants';
import { formatCurrency } from '@/lib/format';
import { recordRecentlyViewed } from '@/lib/stores';
import type { PartDetail, PartSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

export function PartDetailView({ partId }: { partId: string }) {
  const params = useSearchParams();
  const global = useVehicle();
  // Fitment is checked against the bike in the link, else the selected bike.
  const urlModel = params.get('modelId') ?? undefined;
  const vehicle: VehicleFilter = urlModel ? { modelId: urlModel, variant: params.get('variant') ?? undefined } : { modelId: global.filter.modelId, variant: global.filter.variant };
  const query = usePart(partId, vehicle);
  const part = query.data;

  useEffect(() => {
    if (part) recordRecentlyViewed(toSummary(part));
  }, [part]);

  if (query.isPending) return <PartDetailSkeleton />;
  if (query.isError || !part) {
    return (
      <PageContainer>
        {isStatus(query.error, 404) || isStatus(query.error, 400) ? (
          <ErrorState message="This part does not exist or is no longer listed." />
        ) : (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }
  return <PartContent part={part} vehicle={vehicle} />;
}

/** The listing fields stored for wishlist and recently viewed. */
function toSummary(p: PartDetail): PartSummary {
  return {
    id: p.id,
    partNumber: p.partNumber,
    name: p.name,
    brand: p.brand,
    category: p.category,
    plateNo: p.plateNo,
    plateTitle: p.plateTitle,
    figNo: p.figNo,
    qualityGrade: p.qualityGrade,
    mrp: p.mrp,
    price: p.price,
    discountPercent: p.discountPercent,
    stock: p.stock,
    inStock: p.inStock,
    warranty: p.warranty,
    isSample: p.isSample,
    imageUrl: p.imageUrl,
  };
}

function PartContent({ part, vehicle }: { part: PartDetail; vehicle: VehicleFilter }) {
  const [quantity, setQuantity] = useState(1);
  const { add, adding } = useCartActions();
  const max = Math.max(1, Math.min(part.stock, MAX_LINE_QUANTITY));

  const copyPartNumber = () =>
    void navigator.clipboard?.writeText(part.partNumber).then(
      () => toast.success('Part number copied'),
      () => toast.error('Could not copy'),
    );

  return (
    <PageContainer className="pb-32 sm:pb-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-foreground-muted">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span aria-hidden>/</span>
        <Link href={catalogHref({ vehicle, categoryId: part.category.id, title: part.category.name })} className="hover:text-foreground">
          {part.category.name}
        </Link>
        <span aria-hidden>/</span>
        <span className="truncate font-semibold text-foreground">{part.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10">
        <Gallery part={part} />

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="eyebrow truncate text-brand-text">
              {part.brand.name} · {part.category.name}
            </p>
            <StockPill stock={part.stock} />
          </div>
          <h1 className="mt-1.5 font-display text-2xl leading-tight font-extrabold sm:text-3xl">{part.name}</h1>
          <button type="button" onClick={copyPartNumber} className="mt-2 inline-flex items-center gap-2 rounded-lg bg-muted px-3 py-2 hover:bg-neutral-tint" aria-label={`Copy part number ${part.partNumber}`}>
            <span className="part-number text-brand-text">{part.qualityGrade === 'OEM' ? 'OEM' : 'SKU'}</span>
            <span className="part-number text-sm text-foreground">{part.partNumber}</span>
            <AppIcon icon={Copy} className="size-4 text-foreground-muted" />
          </button>

          <PriceTag price={part.price} mrp={part.mrp} large className="mt-4" />
          <p className="mt-0.5 text-xs text-foreground-muted">Inclusive of all taxes · Final price confirmed at checkout</p>

          {part.fitment ? <FitmentBanner fits={part.fitment.fits} reason={part.fitment.reason} /> : vehicle.modelId ? null : (
            <Notice tone="info" icon={Info} className="mt-4">
              Select your bike to check whether this part fits.
            </Notice>
          )}

          <Card className="mt-4 hidden sm:block">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold">Quantity</span>
                <QuantityStepper quantity={quantity} max={max} onChange={setQuantity} disabled={!part.inStock} />
              </div>
              <p className="ml-auto text-sm text-foreground-muted">
                {quantity > 1 ? `${quantity} items · ` : ''}
                <span className="font-display text-lg font-extrabold text-foreground">{formatCurrency(part.price * quantity)}</span>
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="secondary" size="lg" className="flex-1" disabled={!part.inStock} loading={adding} onClick={() => add(part.id, { quantity, name: part.name })}>
                {adding ? null : <AppIcon icon={ShoppingCart} className="size-5" />} Add to cart
              </Button>
              <Button size="lg" className="flex-1" disabled={!part.inStock || adding} onClick={() => add(part.id, { quantity, buyNow: true })}>
                <AppIcon icon={Lightning} className="size-5" /> {part.inStock ? 'Buy now' : 'Out of stock'}
              </Button>
              <WishlistButton part={toSummary(part)} className="size-12 rounded-xl" />
            </div>
          </Card>

          <Assurances />

          {part.warranty || part.description ? (
            <Section title="About this part">
              {part.warranty ? (
                <p className="flex items-center gap-2 text-sm">
                  <AppIcon icon={ShieldCheck} className="size-5 text-brand-text" />
                  <span className="font-bold">Warranty:</span> {part.warranty}
                </p>
              ) : null}
              {part.description ? <p className={cn('text-sm whitespace-pre-line text-foreground-muted', part.warranty && 'mt-3')}>{part.description}</p> : null}
            </Section>
          ) : null}

          {part.kitContents.length > 0 ? (
            <Section title="What's in the box">
              <ul className="grid gap-2">
                {part.kitContents.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-sm">
                    <AppIcon icon={CheckCircle} className="size-5 text-success" /> {item}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          <Section title="Compatible bikes">
            {part.compatibleModels.length === 0 ? (
              <p className="text-sm text-foreground-muted">No fitment records yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {part.compatibleModels.map((m) => (
                  <li key={m.modelId} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                    <BrandBadge name={m.brandName} className="size-9 text-[0.65rem]" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold">
                        {m.brandName} {m.modelName}
                      </p>
                      <p className="text-xs text-foreground-muted">
                        {m.years} · {m.variants.length === 0 ? 'All variants' : m.variants.join(', ')}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Section>

          {part.plates && part.plates.length > 0 ? (
            <Section title="In the parts catalogue">
              <ul className="grid gap-2 sm:grid-cols-2">
                {part.plates.map((p) => (
                  <li key={`${p.plateId}-${p.figNo}`}>
                    <Link href={plateHref(p.plateId, p.figNo)} className="flex items-center gap-3 rounded-xl border border-border p-2 transition hover:border-brand hover:bg-brand-tint">
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-border bg-white">
                        {p.thumbUrl ? <img src={p.thumbUrl} alt="" loading="lazy" className="absolute inset-0 size-full object-contain" /> : null}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold">
                          Plate {p.plateNo} · Fig. {p.figNo}
                        </span>
                        <span className="block truncate text-xs text-foreground-muted">
                          {p.title} · {p.modelName}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}

          {part.isSample ? (
            <Notice tone="warning" icon={Info} className="mt-4">
              Sample listing. Part number, fitment and price are illustrative and must be verified against the manufacturer catalogue before purchase.
            </Notice>
          ) : null}
        </div>
      </div>

      {/* Sticky buy bar on phones */}
      <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 border-t border-border bg-elevated p-3 shadow-raised sm:hidden">
        <div className="flex items-center gap-2">
          <QuantityStepper quantity={quantity} max={max} onChange={setQuantity} disabled={!part.inStock} />
          <Button variant="secondary" size="icon" className="size-11" disabled={!part.inStock} loading={adding} onClick={() => add(part.id, { quantity, name: part.name })} aria-label="Add to cart">
            {adding ? null : <AppIcon icon={ShoppingCart} className="size-5" />}
          </Button>
          <Button className="flex-1" disabled={!part.inStock || adding} onClick={() => add(part.id, { quantity, buyNow: true })}>
            {part.inStock ? `Buy · ${formatCurrency(part.price * quantity)}` : 'Out of stock'}
          </Button>
        </div>
      </div>
    </PageContainer>
  );
}

function Gallery({ part }: { part: PartDetail }) {
  const images = part.images.length > 0 ? part.images : part.imageUrl ? [{ url: part.imageUrl, altText: part.name }] : [];
  const [index, setIndex] = useState(0);
  const current = images[Math.min(index, images.length - 1)];
  return (
    <div>
      <div className="relative rounded-3xl border border-border bg-surface p-2 shadow-card">
        <PartThumbnail part={part} imageUrl={current?.url ?? null} className="aspect-[16/11] rounded-2xl" />
        <div className="absolute top-5 left-5 flex flex-wrap gap-1.5">
          <QualityPill grade={part.qualityGrade} />
          {part.isSample ? <SamplePill /> : null}
        </div>
        <span className="absolute right-5 bottom-5 rounded-lg border border-border bg-surface/95 px-2.5 py-1.5 text-xs font-bold text-brand-text">
          Plate {part.plateNo} · Fig. {part.figNo}
        </span>
        <WishlistButton part={toSummary(part)} className="absolute top-5 right-5 sm:hidden" />
      </div>
      {images.length > 1 ? (
        <ul className="mt-3 flex gap-2 overflow-x-auto">
          {images.map((image, i) => (
            <li key={image.url}>
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1}`}
                aria-pressed={i === index}
                className={cn('size-16 overflow-hidden rounded-xl border-2 bg-surface', i === index ? 'border-brand' : 'border-border')}
              >
                <img src={image.url} alt={image.altText ?? ''} className="size-full object-contain" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function FitmentBanner({ fits, reason }: { fits: boolean; reason: string }) {
  return (
    <div className={cn('mt-4 flex items-center gap-3 rounded-xl border p-3', fits ? 'border-success/30 bg-success-tint' : 'border-danger/30 bg-danger-tint')}>
      <span className={cn('grid size-9 shrink-0 place-items-center rounded-full text-white', fits ? 'bg-success' : 'bg-danger')}>
        <AppIcon icon={fits ? CheckCircle : Warning} weight="fill" className="size-5" />
      </span>
      <div>
        <p className={cn('text-sm font-extrabold', fits ? 'text-success' : 'text-danger')}>{fits ? 'Fits your bike' : 'May not fit your bike'}</p>
        <p className="text-xs text-foreground-muted">{reason}</p>
      </div>
    </div>
  );
}

function Assurances() {
  const items: [IconComponent, string][] = [
    [SealCheck, 'Quality checked'],
    [Truck, 'Express available'],
    [LockKey, 'Secure checkout'],
  ];
  return (
    <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-brand-tint p-3">
      {items.map(([icon, label]) => (
        <div key={label} className="flex flex-col items-center gap-1.5 text-center">
          <IconTile icon={icon} className="bg-surface" />
          <span className="text-xs font-semibold">{label}</span>
        </div>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="mt-4">
      <h2 className="mb-3 font-display text-lg font-extrabold">{title}</h2>
      {children}
    </Card>
  );
}

export function PartDetailSkeleton() {
  return (
    <PageContainer>
      <Skeleton className="mb-4 h-4 w-64" />
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <Skeleton className="aspect-[16/11] rounded-3xl" />
        <div className="grid content-start gap-3">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-8 w-4/5" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
      <p className="sr-only">Loading part details…</p>
      <Link href="/catalog" className={buttonClass('link', 'md', 'sr-only')}>
        Back to catalogue
      </Link>
    </PageContainer>
  );
}
