'use client';

import { ArrowClockwise, Check, Motorcycle, SlidersHorizontal } from '@phosphor-icons/react/ssr';
import { BrandBadge } from '@/components/catalog/brand-badge';
import { Button } from '@/components/ui/button';
import { Field, NativeSelect } from '@/components/ui/field';
import { AppIcon } from '@/components/ui/icon';
import { useBrands, useModels } from '@/hooks/use-catalog';
import { formatCc } from '@/lib/format';
import type { BikeModel, Brand } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Round brand tiles; selecting the selected brand again clears it. */
export function BrandStrip({ selectedId, onSelect, className }: { selectedId: string | undefined; onSelect: (brand: Brand | null) => void; className?: string }) {
  const brands = useBrands();
  if (brands.isError) {
    return (
      <Button variant="link" onClick={() => void brands.refetch()} className={className}>
        <AppIcon icon={ArrowClockwise} weight="bold" className="size-4" /> Retry loading brands
      </Button>
    );
  }
  return (
    <ul className={cn('scrollbar-none -mx-1 flex snap-x gap-3 overflow-x-auto px-1 py-1', className)} aria-label="Brand">
      {(brands.data ?? Array.from({ length: 8 }, () => null)).map((brand, i) => {
        if (!brand) {
          return (
            <li key={i} className="flex w-20 shrink-0 flex-col items-center gap-2">
              <span className="shimmer size-16 rounded-full" />
              <span className="shimmer h-2.5 w-12 rounded" />
            </li>
          );
        }
        const selected = brand.id === selectedId;
        return (
          <li key={brand.id} className="w-20 shrink-0 snap-start">
            <button
              type="button"
              onClick={() => onSelect(selected ? null : brand)}
              aria-pressed={selected}
              className="group flex w-full flex-col items-center gap-2 rounded-xl py-1"
            >
              <span
                className={cn(
                  'relative grid size-16 place-items-center rounded-full border bg-surface p-1.5 shadow-card transition group-hover:border-brand/60',
                  selected ? 'border-2 border-brand' : 'border-border',
                )}
              >
                <BrandBadge name={brand.name} logoUrl={brand.logoUrl} className="size-12" />
                {selected ? (
                  <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-brand text-on-brand">
                    <AppIcon icon={Check} weight="bold" className="size-3" />
                  </span>
                ) : null}
              </span>
              <span className={cn('w-full truncate text-center text-xs', selected ? 'font-extrabold text-foreground' : 'font-semibold text-foreground-muted')}>{brand.name}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Model and variant selects cascading from the selected brand. */
export function ModelVariantSelect({
  brandId,
  modelId,
  variant,
  onModel,
  onVariant,
  className,
}: {
  brandId: string | undefined;
  modelId: string | undefined;
  variant: string | null;
  onModel: (model: BikeModel | null) => void;
  onVariant: (variant: string | null) => void;
  className?: string;
}) {
  const models = useModels(brandId);
  const model = models.data?.find((m) => m.id === modelId);
  const variants = model?.variants ?? [];
  return (
    <div className={cn('grid gap-3 sm:grid-cols-2', className)}>
      <Field label={<span className="inline-flex items-center gap-1.5"><AppIcon icon={Motorcycle} className="size-4 text-brand-text" /> Model</span>}>
        {(props) => (
          <NativeSelect
            {...props}
            value={modelId ?? ''}
            disabled={!brandId || models.isLoading}
            onChange={(event) => onModel(models.data?.find((m) => m.id === event.target.value) ?? null)}
          >
            <option value="">{!brandId ? 'Choose a brand first' : models.isLoading ? 'Loading models…' : 'Select model'}</option>
            {models.data?.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {formatCc(m.cc)} · {m.years}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
      <Field label={<span className="inline-flex items-center gap-1.5"><AppIcon icon={SlidersHorizontal} className="size-4 text-brand-text" /> Variant</span>}>
        {(props) => (
          <NativeSelect {...props} value={variant ?? ''} disabled={!model} onChange={(event) => onVariant(event.target.value || null)}>
            <option value="">All variants</option>
            {variants.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </NativeSelect>
        )}
      </Field>
    </div>
  );
}
