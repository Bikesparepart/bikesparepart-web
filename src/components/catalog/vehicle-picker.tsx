'use client';

import { Motorcycle, Star, X } from '@phosphor-icons/react/ssr';
import { useState, type ReactNode } from 'react';
import { BrandBadge } from '@/components/catalog/brand-badge';
import { BrandStrip, ModelVariantSelect } from '@/components/catalog/vehicle-selectors';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { AppIcon } from '@/components/ui/icon';
import { bikeTitle, useGarage } from '@/hooks/use-garage';
import { useVehicle } from '@/hooks/use-vehicle';
import { formatCc } from '@/lib/format';
import { cn } from '@/lib/utils';

/** "Choose your bike": saved garage bikes, then brand → model → variant. Changes apply live. */
export function VehiclePickerDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const vehicle = useVehicle();
  const garage = useGarage();
  const bikes = garage.data ?? [];
  const { selected } = vehicle;
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Choose your bike"
      description="Parts are filtered to fit the bike you choose."
      className="sm:max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={vehicle.clear} disabled={!selected.brand}>
            Clear
          </Button>
          <Button onClick={() => onOpenChange(false)}>Done</Button>
        </>
      }
    >
      {bikes.length > 0 ? (
        <section className="mb-5">
          <p className="eyebrow mb-2 text-foreground-muted">My garage</p>
          <div className="flex flex-wrap gap-2">
            {bikes.map((bike) => {
              const active = selected.model?.id === bike.modelId && (selected.variant ?? null) === (bike.variant ?? null);
              return (
                <button
                  key={bike.id}
                  type="button"
                  onClick={() => void vehicle.applyBike(bike)}
                  aria-pressed={active}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-semibold transition',
                    active ? 'border-brand bg-brand-tint text-brand-text' : 'border-border bg-surface hover:border-brand/60',
                  )}
                >
                  {bike.isPrimary ? <AppIcon icon={Star} weight="fill" className="size-4 text-brand-text" /> : <AppIcon icon={Motorcycle} className="size-4" />}
                  {bike.nickname ?? bikeTitle(bike)}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}
      <p className="eyebrow mb-2 text-foreground-muted">Brand</p>
      <BrandStrip selectedId={selected.brand?.id} onSelect={vehicle.selectBrand} />
      <p className="eyebrow mt-5 mb-2 text-foreground-muted">Model & variant</p>
      <ModelVariantSelect
        brandId={selected.brand?.id}
        modelId={selected.model?.id}
        variant={selected.variant}
        onModel={vehicle.selectModel}
        onVariant={vehicle.selectVariant}
      />
    </Dialog>
  );
}

/** Opens the bike picker from any trigger. */
export function VehiclePickerTrigger({ children }: { children: (open: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {children(() => setOpen(true))}
      <VehiclePickerDialog open={open} onOpenChange={setOpen} />
    </>
  );
}

/** Compact "Showing parts for…" bar with Change and Clear. */
export function VehicleBar({ className, onCleared }: { className?: string; onCleared?: () => void }) {
  const vehicle = useVehicle();
  const { selected } = vehicle;
  return (
    <VehiclePickerTrigger>
      {(open) => (
        <div className={cn('flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-card', className)}>
          {selected.brand ? (
            <BrandBadge name={selected.brand.name} logoUrl={selected.brand.logoUrl} className="size-10" />
          ) : (
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-text">
              <AppIcon icon={Motorcycle} className="size-6" />
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="eyebrow text-brand-text">{selected.model ? 'Showing parts for' : 'All bikes'}</p>
            <p className="truncate text-sm font-bold">
              {vehicle.title ?? 'No bike selected'}
              {selected.model ? <span className="font-medium text-foreground-muted"> · {selected.variant ?? 'All variants'} · {formatCc(selected.model.cc)}</span> : null}
            </p>
          </div>
          {selected.brand ? (
            <button
              type="button"
              onClick={() => {
                vehicle.clear();
                onCleared?.();
              }}
              className="grid size-9 place-items-center rounded-lg text-foreground-muted hover:bg-muted"
              aria-label="Clear bike"
            >
              <AppIcon icon={X} weight="bold" className="size-4" />
            </button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={open}>
            {selected.brand ? 'Change' : 'Select bike'}
          </Button>
        </div>
      )}
    </VehiclePickerTrigger>
  );
}
