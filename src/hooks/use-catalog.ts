'use client';

import { keepPreviousData, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { partsApiParams, vehicleToParams, type CatalogQuery, type VehicleFilter } from '@/lib/catalog';
import type { Assembly, BikeModel, Brand, ModelCatalogue, Paginated, PartDetail, PartSummary, Plate, PlateDetail, Promotion } from '@/lib/types';

const CATALOG_STALE = 5 * 60_000;

export function useBrands() {
  return useQuery({ queryKey: ['brands'], queryFn: () => api.get<Brand[]>('brands'), staleTime: CATALOG_STALE });
}

export function useModels(brandId: string | undefined) {
  return useQuery({
    queryKey: ['brands', brandId, 'models'],
    queryFn: () => api.get<BikeModel[]>(`brands/${brandId}/models`),
    enabled: Boolean(brandId),
    staleTime: CATALOG_STALE,
  });
}

export function useModel(modelId: string | undefined) {
  return useQuery({
    queryKey: ['models', modelId],
    queryFn: () => api.get<BikeModel>(`models/${modelId}`),
    enabled: Boolean(modelId),
    staleTime: CATALOG_STALE,
  });
}

/** Assembly categories with part counts for the vehicle. */
export function useAssemblies(vehicle: VehicleFilter) {
  const params = vehicleToParams(vehicle);
  return useQuery({
    queryKey: ['assemblies', params],
    queryFn: () => api.get<Assembly[]>('assemblies', params),
    staleTime: CATALOG_STALE,
    placeholderData: keepPreviousData,
  });
}

/** Diagram plates of an assembly. Supplementary: the parts list works without them. */
export function usePlates(categoryId: string | undefined, vehicle: VehicleFilter) {
  const params = vehicleToParams(vehicle);
  return useQuery({
    queryKey: ['assemblies', categoryId, 'plates', params],
    queryFn: () => api.get<Plate[]>(`assemblies/${categoryId}/plates`, params),
    enabled: Boolean(categoryId),
    staleTime: CATALOG_STALE,
    retry: false,
  });
}

/** Paginated parts list ("load more" / infinite scroll). */
export function usePartsInfinite(query: CatalogQuery) {
  return useInfiniteQuery({
    queryKey: ['parts', 'list', { ...query, title: undefined }],
    queryFn: ({ pageParam }) => api.get<Paginated<PartSummary>>('parts', partsApiParams(query, pageParam)),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    staleTime: 60_000,
  });
}

/** A short list of parts, e.g. newest parts for the home page. */
export function usePartsPreview(query: CatalogQuery, limit = 8) {
  return useQuery({
    queryKey: ['parts', 'preview', { ...query, title: undefined }, limit],
    queryFn: () => api.get<Paginated<PartSummary>>('parts', partsApiParams(query, 1, limit)),
    staleTime: 60_000,
  });
}

/** Part with compatibility; `fitment` is set when a model is given. */
export function usePart(partId: string, vehicle: VehicleFilter) {
  const params = vehicleToParams({ modelId: vehicle.modelId, variant: vehicle.variant });
  return useQuery({
    queryKey: ['parts', 'detail', partId, params],
    queryFn: () => api.get<PartDetail>(`parts/${partId}`, params),
    staleTime: 60_000,
  });
}

/** Live campaigns for the website. Optional: failures simply hide the section. */
export function usePromotions() {
  return useQuery({
    queryKey: ['promotions', 'WEB'],
    queryFn: () => api.get<Promotion[]>('promotions', { channel: 'WEB' }),
    staleTime: CATALOG_STALE,
    retry: false,
  });
}

/** Published exploded-view catalogue of a bike model (`document` is null when there is none). */
export function useModelCatalogue(modelId: string | undefined) {
  return useQuery({
    queryKey: ['catalogue', 'model', modelId],
    queryFn: () => api.get<ModelCatalogue>(`models/${modelId}/catalogue`),
    enabled: Boolean(modelId),
    staleTime: CATALOG_STALE,
  });
}

/** One plate: diagram, call-outs and its full parts table. */
export function usePlate(plateId: string) {
  return useQuery({
    queryKey: ['catalogue', 'plate', plateId],
    queryFn: () => api.get<PlateDetail>(`catalogue/plates/${plateId}`),
    staleTime: 60_000,
  });
}
