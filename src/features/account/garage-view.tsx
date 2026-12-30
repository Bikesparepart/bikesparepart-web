'use client';

import { DotsThreeVertical, MagnifyingGlass, Motorcycle, Plus, Star, Trash } from '@phosphor-icons/react/ssr';
import { useRouter, useSearchParams } from 'next/navigation';
import { DropdownMenu } from 'radix-ui';
import { useState } from 'react';
import { BrandBadge } from '@/components/catalog/brand-badge';
import { CatalogueLink } from '@/components/catalog/catalogue-link';
import { BrandStrip, ModelVariantSelect } from '@/components/catalog/vehicle-selectors';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState, ErrorState, Notice, Pill, Skeleton } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { AppIcon } from '@/components/ui/icon';
import { bikeTitle, useGarage, useGarageActions } from '@/hooks/use-garage';
import { useVehicle } from '@/hooks/use-vehicle';
import { errorMessage } from '@/lib/api';
import { catalogHref } from '@/lib/catalog';
import { formatCc } from '@/lib/format';
import type { BikeModel, Brand, GarageBike } from '@/lib/types';

/** Saved motorcycles: add, set primary, remove, shop by bike. */
export function GarageView() {
  const garage = useGarage();
  const params = useSearchParams();
  const [adding, setAdding] = useState(false);
  const bikes = garage.data ?? [];

  return (
    <PageContainer>
      <PageTitle
        title="My garage"
        description="Save your motorcycles to see parts that fit them first. Your primary bike is selected automatically."
        actions={
          <Button onClick={() => setAdding(true)}>
            <AppIcon icon={Plus} weight="bold" className="size-4" /> Add bike
          </Button>
        }
      />
      {params.get('welcome') === '1' && bikes.length === 0 ? (
        <Notice tone="success" icon={Motorcycle} className="mb-6">
          Your account is ready. Add your bike so every part you see is matched to it.
        </Notice>
      ) : null}
      {garage.isPending ? (
        <div className="grid gap-3 md:grid-cols-2">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : garage.isError ? (
        <ErrorState message={errorMessage(garage.error)} onRetry={() => void garage.refetch()} />
      ) : bikes.length === 0 ? (
        <EmptyState
          icon={Motorcycle}
          title="Your garage is empty"
          message="Save your motorcycles to see parts that fit them first."
          action={<Button onClick={() => setAdding(true)}>Add your first bike</Button>}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {bikes.map((bike) => (
            <li key={bike.id}>
              <GarageBikeCard bike={bike} />
            </li>
          ))}
        </ul>
      )}
      <AddBikeDialog open={adding} onOpenChange={setAdding} />
    </PageContainer>
  );
}

function GarageBikeCard({ bike }: { bike: GarageBike }) {
  const router = useRouter();
  const { applyBike } = useVehicle();
  const { makePrimary, remove, busy } = useGarageActions();
  const [confirm, setConfirm] = useState(false);
  const title = bikeTitle(bike);

  return (
    <article className="flex h-full flex-col rounded-2xl border border-border bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <BrandBadge name={bike.brandName} className="size-13" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-lg font-extrabold">{bike.nickname ?? title}</h2>
          {bike.nickname ? <p className="truncate text-sm">{title}</p> : null}
          <p className="text-xs text-foreground-muted">
            {bike.variant ?? 'All variants'} · {bike.years} · {formatCc(bike.cc)}
          </p>
        </div>
        {bike.isPrimary ? (
          <Pill tone="brand" icon={Star}>
            Primary
          </Pill>
        ) : null}
        <DropdownMenu.Root modal={false}>
          <DropdownMenu.Trigger disabled={busy} className="grid size-9 place-items-center rounded-lg text-foreground-muted hover:bg-muted disabled:opacity-40" aria-label={`Options for ${title}`}>
            <AppIcon icon={DotsThreeVertical} weight="bold" className="size-5" />
          </DropdownMenu.Trigger>
          <DropdownMenu.Portal>
            <DropdownMenu.Content align="end" sideOffset={6} className="z-50 min-w-44 rounded-xl border border-border bg-elevated p-1 shadow-raised">
              {!bike.isPrimary ? (
                <DropdownMenu.Item className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold outline-none data-[highlighted]:bg-muted" onSelect={() => makePrimary.mutate(bike.id)}>
                  <AppIcon icon={Star} className="size-4" /> Make primary
                </DropdownMenu.Item>
              ) : null}
              <DropdownMenu.Item className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-danger outline-none data-[highlighted]:bg-muted" onSelect={() => setConfirm(true)}>
                <AppIcon icon={Trash} className="size-4" /> Remove
              </DropdownMenu.Item>
            </DropdownMenu.Content>
          </DropdownMenu.Portal>
        </DropdownMenu.Root>
      </div>
      <Button
        variant="secondary"
        className="mt-4 w-full"
        onClick={async () => {
          await applyBike(bike);
          router.push(catalogHref({ vehicle: { brandId: bike.brandId, modelId: bike.modelId, variant: bike.variant ?? undefined }, title }));
        }}
      >
        <AppIcon icon={MagnifyingGlass} className="size-5" /> Shop parts for this bike
      </Button>
      <CatalogueLink modelId={bike.modelId} size="md" className="mt-2 w-full" label="Exploded-view diagrams" />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Remove bike?"
        description={`${title} will be removed from your garage.`}
        confirmLabel="Remove"
        destructive
        loading={remove.isPending}
        onConfirm={() => remove.mutate(bike.id, { onSettled: () => setConfirm(false) })}
      />
    </article>
  );
}

/** Its own brand → model → variant selection, so adding a bike does not change the shopping filter. */
function AddBikeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { add } = useGarageActions();
  const [brand, setBrand] = useState<Brand | null>(null);
  const [model, setModel] = useState<BikeModel | null>(null);
  const [variant, setVariant] = useState<string | null>(null);
  const [nickname, setNickname] = useState('');
  const [primary, setPrimary] = useState(false);

  const reset = () => {
    setBrand(null);
    setModel(null);
    setVariant(null);
    setNickname('');
    setPrimary(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) reset();
      }}
      title="Add a bike"
      description="Choose the brand, model and variant of your motorcycle."
      className="sm:max-w-2xl"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!model}
            loading={add.isPending}
            onClick={() =>
              model &&
              add.mutate(
                { modelId: model.id, variant: variant ?? undefined, nickname: nickname.trim() || undefined, isPrimary: primary || undefined },
                {
                  onSuccess: () => {
                    onOpenChange(false);
                    reset();
                  },
                },
              )
            }
          >
            Save to garage
          </Button>
        </>
      }
    >
      <p className="eyebrow mb-2 text-foreground-muted">Brand</p>
      <BrandStrip
        selectedId={brand?.id}
        onSelect={(b) => {
          setBrand(b);
          setModel(null);
          setVariant(null);
        }}
      />
      <ModelVariantSelect
        className="mt-4"
        brandId={brand?.id}
        modelId={model?.id}
        variant={variant}
        onModel={(m) => {
          setModel(m);
          setVariant((v) => (m && v && m.variants.includes(v) ? v : null));
        }}
        onVariant={setVariant}
      />
      <Field label="Nickname (optional)" className="mt-4">
        {(p) => <Input {...p} value={nickname} onChange={(e) => setNickname(e.target.value)} maxLength={40} placeholder="Daily rider" />}
      </Field>
      <label className="mt-4 flex cursor-pointer items-center gap-3 text-sm font-semibold">
        <input type="checkbox" checked={primary} onChange={(e) => setPrimary(e.target.checked)} className="size-4 accent-brand" />
        Set as primary bike
      </label>
    </Dialog>
  );
}
