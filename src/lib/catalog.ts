import type { QueryParams } from '@/lib/api';
import { PAGE_SIZE } from '@/lib/constants';

/** Vehicle selection shared by catalogue, assembly and fitment queries. */
export interface VehicleFilter {
  brandId?: string;
  modelId?: string;
  /** Only meaningful with modelId. */
  variant?: string;
}

export type QualityFilter = 'oem' | 'aftermarket';

export const PART_SORTS = {
  name: { field: 'name', order: 'asc', label: 'Name A–Z' },
  'price-asc': { field: 'price', order: 'asc', label: 'Price: low to high' },
  'price-desc': { field: 'price', order: 'desc', label: 'Price: high to low' },
  newest: { field: 'createdAt', order: 'desc', label: 'Newest' },
} as const;
export type PartSort = keyof typeof PART_SORTS;

/** Catalogue filters, round-tripped through the /catalog URL (deep-link friendly). */
export interface CatalogQuery {
  vehicle: VehicleFilter;
  categoryId?: string;
  plateNo?: string;
  quality?: QualityFilter;
  search: string;
  sort: PartSort;
  title?: string;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean = (value: string | null | undefined, max = 80) => {
  const text = value?.trim();
  return text ? text.slice(0, max) : undefined;
};
const uuid = (value: string | null | undefined) => (value && UUID.test(value) ? value : undefined);

export function vehicleToParams(vehicle: VehicleFilter): QueryParams {
  return {
    brandId: vehicle.brandId,
    modelId: vehicle.modelId,
    variant: vehicle.modelId ? vehicle.variant : undefined,
  };
}

export function parseCatalogQuery(params: URLSearchParams): CatalogQuery {
  const modelId = uuid(params.get('modelId'));
  const quality = params.get('quality');
  const sort = params.get('sort');
  return {
    vehicle: {
      brandId: uuid(params.get('brandId')),
      modelId,
      variant: modelId ? clean(params.get('variant')) : undefined,
    },
    categoryId: uuid(params.get('categoryId')),
    plateNo: clean(params.get('plateNo'), 20),
    quality: quality === 'oem' || quality === 'aftermarket' ? quality : undefined,
    search: clean(params.get('search')) ?? '',
    sort: sort && sort in PART_SORTS ? (sort as PartSort) : 'name',
    title: clean(params.get('title'), 120),
  };
}

/** The /catalog URL for a query; default values are left out. */
export function catalogHref(query: Partial<CatalogQuery> = {}): string {
  const search = new URLSearchParams();
  const set = (key: string, value: string | undefined) => {
    if (value) search.set(key, value);
  };
  const vehicle = query.vehicle ?? {};
  set('brandId', vehicle.brandId);
  set('modelId', vehicle.modelId);
  if (vehicle.modelId) set('variant', vehicle.variant);
  set('categoryId', query.categoryId);
  set('plateNo', query.plateNo);
  set('quality', query.quality);
  set('search', query.search?.trim());
  if (query.sort && query.sort !== 'name') set('sort', query.sort);
  set('title', query.title);
  const text = search.toString();
  return text ? `/catalog?${text}` : '/catalog';
}

/** API parameters for GET /parts. */
export function partsApiParams(query: CatalogQuery, page: number, limit = PAGE_SIZE): QueryParams {
  const sort = PART_SORTS[query.sort];
  return {
    ...vehicleToParams(query.vehicle),
    categoryId: query.categoryId,
    plateNo: query.plateNo,
    quality: query.quality?.toUpperCase(),
    search: query.search.trim() || undefined,
    sortBy: sort.field,
    sortOrder: sort.order,
    page,
    limit,
  };
}

/** Part detail location carrying the vehicle context for fitment checks. */
export function partHref(partId: string, vehicle?: VehicleFilter): string {
  const search = new URLSearchParams();
  if (vehicle?.modelId) {
    search.set('modelId', vehicle.modelId);
    if (vehicle.variant) search.set('variant', vehicle.variant);
  }
  const text = search.toString();
  return `/parts/${partId}${text ? `?${text}` : ''}`;
}

/**
 * Original line illustrations of part types (`public/parts`), shown until a
 * product photo is uploaded. Picked from the part name, then its category.
 * Order matters: more specific names first ("fork oil seal" is a fork,
 * "oil filter" is not engine oil, "clutch cable" is a cable).
 */
const ILLUSTRATION_KEYWORDS: [string, string][] = [
  ['fork', 'fork'],
  ['shock', 'shock'],
  ['air filter', 'air-filter'],
  ['oil filter', 'oil-filter'],
  ['cable', 'cable'],
  ['lever', 'lever'],
  ['grip', 'grip'],
  ['master cylinder', 'master-cylinder'],
  ['oil', 'oil-bottle'],
  ['rotor', 'disc-rotor'],
  ['caliper', 'caliper'],
  ['pad', 'disc-pad'],
  ['shoe', 'brake-shoe'],
  ['sprocket', 'sprocket'],
  ['chain', 'chain'],
  ['belt', 'belt'],
  ['clutch', 'clutch-plate'],
  ['friction', 'clutch-plate'],
  ['crank', 'crankshaft'],
  ['piston', 'piston'],
  ['cylinder', 'piston'],
  ['carb', 'carburettor'],
  ['headlamp', 'headlamp'],
  ['headlight', 'headlamp'],
  ['bulb', 'bulb'],
  ['lamp', 'bulb'],
  ['spark', 'spark-plug'],
  ['wiring', 'wiring'],
  ['harness', 'wiring'],
];

const ILLUSTRATION_BY_CATEGORY: Record<string, string> = {
  engine: 'piston',
  'clutch-transmission': 'clutch-plate',
  brakes: 'disc-rotor',
  'fuel-air': 'air-filter',
  'chain-wheel': 'sprocket',
  suspension: 'shock',
  controls: 'lever',
  electricals: 'spark-plug',
  consumables: 'oil-bottle',
};

export function partIllustration(name: string | undefined, categorySlug: string): string {
  const lower = name?.toLowerCase() ?? '';
  for (const [keyword, art] of ILLUSTRATION_KEYWORDS) {
    if (lower.includes(keyword)) return `/parts/${art}.svg`;
  }
  return `/parts/${ILLUSTRATION_BY_CATEGORY[categorySlug] ?? 'generic'}.svg`;
}

/** A model's exploded-view catalogue. */
export function catalogueHref(modelId: string): string {
  return `/bikes/${modelId}/catalogue`;
}

/** One plate of a catalogue, optionally with a figure selected. */
export function plateHref(plateId: string, figNo?: string): string {
  return `/catalogue/plates/${plateId}${figNo ? `?fig=${encodeURIComponent(figNo)}` : ''}`;
}

/** Typographic initials used until licensed brand artwork is supplied. */
export function brandInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length > 1) return (words[0]![0]! + words[1]![0]!).toUpperCase();
  const word = words[0]!;
  return word.length <= 3 ? word.toUpperCase() : word[0]!.toUpperCase() + word[1]!.toLowerCase();
}

/** Neutral house tones from the brand palette (deliberately not manufacturers' trade dress). */
const MONOGRAM_TONES = ['#7A5C00', '#0A0A0B', '#3F3F46', '#5C4A12', '#52525B', '#27272A'];

export function brandTone(name: string): string {
  let sum = 0;
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i);
  return MONOGRAM_TONES[sum % MONOGRAM_TONES.length]!;
}
