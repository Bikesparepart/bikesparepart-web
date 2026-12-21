'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import { api } from '@/lib/api';
import type { VehicleFilter } from '@/lib/catalog';
import { useStore } from '@/lib/persistent-store';
import { EMPTY_VEHICLE, vehicleStore, type SelectedVehicle } from '@/lib/stores';
import type { BikeModel, Brand, GarageBike } from '@/lib/types';

export function vehicleFilterOf(selected: SelectedVehicle): VehicleFilter {
  return {
    brandId: selected.brand?.id,
    modelId: selected.model?.id,
    variant: selected.model ? (selected.variant ?? undefined) : undefined,
  };
}

/** "Bajaj Pulsar 150" / "Bajaj" / null */
export function vehicleTitle(selected: SelectedVehicle): string | null {
  if (selected.model && selected.brand) return `${selected.brand.name} ${selected.model.name}`;
  return selected.brand?.name ?? null;
}

/**
 * Cascading Brand → Model → Variant selection. A new brand clears model and
 * variant; a new model keeps the variant only if that model offers it.
 */
export function useVehicle() {
  const selected = useStore(vehicleStore);
  const queryClient = useQueryClient();

  const selectBrand = useCallback((brand: Brand | null) => {
    vehicleStore.set((current) =>
      current.brand?.id === brand?.id ? current : { brand: brand && { id: brand.id, slug: brand.slug, name: brand.name, logoUrl: brand.logoUrl }, model: null, variant: null },
    );
  }, []);

  const selectModel = useCallback((model: BikeModel | null) => {
    vehicleStore.set((current) => {
      if (!current.brand || current.model?.id === model?.id) return current;
      const keep = model && current.variant && model.variants.includes(current.variant) ? current.variant : null;
      return {
        ...current,
        model: model && { id: model.id, brandId: model.brandId, name: model.name, cc: model.cc, years: model.years, variants: model.variants },
        variant: keep,
      };
    });
  }, []);

  const selectVariant = useCallback((variant: string | null) => {
    vehicleStore.set((current) => {
      if (!current.model) return current;
      if (variant !== null && !current.model.variants.includes(variant)) return current;
      return { ...current, variant };
    });
  }, []);

  const clear = useCallback(() => vehicleStore.set(EMPTY_VEHICLE), []);

  /** Shops for a saved garage bike (loads the model to know its variants). */
  const applyBike = useCallback(
    async (bike: GarageBike) => {
      const brands = queryClient.getQueryData<Brand[]>(['brands']);
      const brand = brands?.find((b) => b.id === bike.brandId);
      const model = await queryClient
        .fetchQuery({ queryKey: ['models', bike.modelId], queryFn: () => api.get<BikeModel>(`models/${bike.modelId}`), staleTime: 5 * 60_000 })
        .catch(() => null);
      vehicleStore.set({
        brand: { id: bike.brandId, slug: bike.brandSlug, name: bike.brandName, logoUrl: brand?.logoUrl ?? null },
        model: model
          ? { id: model.id, brandId: model.brandId, name: model.name, cc: model.cc, years: model.years, variants: model.variants }
          : { id: bike.modelId, brandId: bike.brandId, name: bike.modelName, cc: bike.cc, years: bike.years, variants: bike.variant ? [bike.variant] : [] },
        variant: bike.variant,
      });
    },
    [queryClient],
  );

  const filter = useMemo(() => vehicleFilterOf(selected), [selected]);
  return { selected, filter, title: vehicleTitle(selected), hasModel: Boolean(selected.model), selectBrand, selectModel, selectVariant, clear, applyBike };
}
