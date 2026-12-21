'use client';

import { MagnifyingGlass, MagnifyingGlassMinus, Motorcycle, SortAscending, X } from '@phosphor-icons/react/ssr';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { categoryIcon } from '@/components/catalog/assembly-grid';
import { BrandBadge } from '@/components/catalog/brand-badge';
import { PartCard, PartCardSkeleton } from '@/components/catalog/part-card';
import { PlateDiagram } from '@/components/catalog/plate-diagram';
import { VehiclePickerDialog } from '@/components/catalog/vehicle-picker';
import { PageContainer } from '@/components/shell/page-container';
import { Button, Spinner } from '@/components/ui/button';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { NativeSelect } from '@/components/ui/field';
import { AppIcon } from '@/components/ui/icon';
import { useAssemblies, useBrands, useModel, usePartsInfinite, usePlates } from '@/hooks/use-catalog';
import { useVehicle } from '@/hooks/use-vehicle';
import { errorMessage } from '@/lib/api';
import { catalogHref, parseCatalogQuery, partHref, PART_SORTS, type CatalogQuery, type PartSort, type QualityFilter, type VehicleFilter } from '@/lib/catalog';
import { SEARCH_DEBOUNCE_MS } from '@/lib/constants';
import { formatCc, plural } from '@/lib/format';
import type { PlateCallout } from '@/lib/types';
import { cn } from '@/lib/utils';

const sameVehicle = (a: VehicleFilter, b: VehicleFilter) => a.brandId === b.brandId && a.modelId === b.modelId && (a.variant ?? null) === (b.variant ?? null);

/**
 * Parts catalogue: search, OEM / aftermarket filter, sorting, assemblies and
 * diagram plates, scoped to a bike. Filters live in the URL. Without a bike
 * in the URL, the bike selected on this device is used.
 */
export function CatalogView() {
  const router = useRouter();
  const params = useSearchParams();
  const urlQuery = useMemo(() => parseCatalogQuery(new URLSearchParams(params.toString())), [params]);
  const globalVehicle = useVehicle();
  const urlHasVehicle = Boolean(urlQuery.vehicle.brandId || urlQuery.vehicle.modelId);
  const query: CatalogQuery = useMemo(() => (urlHasVehicle ? urlQuery : { ...urlQuery, vehicle: globalVehicle.filter }), [globalVehicle.filter, urlHasVehicle, urlQuery]);

  const navigate = useCallback((changes: Partial<CatalogQuery>) => router.replace(catalogHref({ ...query, ...changes }), { scroll: false }), [query, router]);

  // When the shopper picks another bike on this page, the URL follows it.
  const lastGlobal = useRef(globalVehicle.filter);
  useEffect(() => {
    if (sameVehicle(lastGlobal.current, globalVehicle.filter)) return;
    lastGlobal.current = globalVehicle.filter;
    if (urlHasVehicle) router.replace(catalogHref({ ...urlQuery, vehicle: globalVehicle.filter, plateNo: undefined }), { scroll: false });
  }, [globalVehicle.filter, router, urlHasVehicle, urlQuery]);

  const parts = usePartsInfinite(query);
  const assemblies = useAssemblies(query.vehicle);
  const plates = usePlates(query.categoryId, query.vehicle);
  const items = useMemo(() => parts.data?.pages.flatMap((page) => page.data) ?? [], [parts.data]);
  const total = parts.data?.pages[0]?.meta.total ?? 0;
  const category = assemblies.data?.find((a) => a.id === query.categoryId);

  // Plate call-out → highlight and scroll to the matching card.
  const [selected, setSelected] = useState<PlateCallout | null>(null);
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const onCallout = (callout: PlateCallout) => {
    setSelected(callout);
    const card = cardRefs.current.get(callout.partId);
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
    else router.push(partHref(callout.partId, query.vehicle));
  };

  // Infinite scroll.
  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = parts;
  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasNextPage) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting && !isFetchingNextPage) void fetchNextPage();
    }, { rootMargin: '600px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const title = query.title ?? (query.search ? `Results for “${query.search}”` : category?.name ?? 'Parts catalogue');
  const fitsLabel = query.vehicle.modelId ? 'Fits selected bike' : null;
  const activePlate = plates.data?.find((p) => p.plateNo === query.plateNo) ?? plates.data?.[0];

  return (
    <PageContainer>
      <div className="mb-5">
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{title}</h1>
        <CatalogVehicleBar
          vehicle={query.vehicle}
          onClear={() => {
            globalVehicle.clear();
            lastGlobal.current = {};
            router.replace(catalogHref({ ...query, vehicle: {}, plateNo: undefined }), { scroll: false });
          }}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Filters */}
        <aside className="hidden lg:block" aria-label="Filters">
          <div className="sticky top-20 grid gap-5">
            <FilterGroup title="Assembly">
              <ul className="grid gap-0.5">
                <li>
                  <AssemblyLink active={!query.categoryId} onClick={() => navigate({ categoryId: undefined, plateNo: undefined, title: undefined })} label="All assemblies" />
                </li>
                {assemblies.data?.map((a) => (
                  <li key={a.id}>
                    <AssemblyLink
                      active={a.id === query.categoryId}
                      onClick={() => navigate({ categoryId: a.id, plateNo: undefined, title: undefined })}
                      label={a.name}
                      count={a.partCount}
                      slug={a.slug}
                    />
                  </li>
                ))}
              </ul>
            </FilterGroup>
          </div>
        </aside>

        <div className="min-w-0">
          <SearchField initial={query.search} onSearch={(search) => navigate({ search, title: undefined })} />

          <div className="scrollbar-none mt-3 flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                [undefined, 'All'],
                ['oem', 'Genuine OEM'],
                ['aftermarket', 'Aftermarket'],
              ] as [QualityFilter | undefined, string][]
            ).map(([value, label]) => (
              <Chip key={label} active={query.quality === value} onClick={() => navigate({ quality: value })}>
                {label}
              </Chip>
            ))}
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <AppIcon icon={SortAscending} className="size-5 text-foreground-muted" />
              <NativeSelect aria-label="Sort" value={query.sort} onChange={(e) => navigate({ sort: e.target.value as PartSort })} className="h-9 w-48 text-sm">
                {Object.entries(PART_SORTS).map(([key, sort]) => (
                  <option key={key} value={key}>
                    {sort.label}
                  </option>
                ))}
              </NativeSelect>
            </div>
          </div>

          {/* Assemblies on small screens */}
          <div className="scrollbar-none mt-2 flex gap-2 overflow-x-auto pb-1 lg:hidden">
            <Chip active={!query.categoryId} onClick={() => navigate({ categoryId: undefined, plateNo: undefined, title: undefined })}>
              All assemblies
            </Chip>
            {assemblies.data?.map((a) => (
              <Chip key={a.id} active={a.id === query.categoryId} onClick={() => navigate({ categoryId: a.id, plateNo: undefined, title: undefined })}>
                {a.name}
              </Chip>
            ))}
          </div>

          {plates.data && plates.data.length > 0 && activePlate ? (
            <section className="mt-5 rounded-2xl border border-border bg-surface p-4 shadow-card" aria-label="Diagram plates">
              <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
                <Chip active={!query.plateNo} onClick={() => navigate({ plateNo: undefined })}>
                  All plates
                </Chip>
                {plates.data.map((p) => (
                  <Chip key={p.plateNo} active={p.plateNo === query.plateNo} onClick={() => navigate({ plateNo: p.plateNo })}>
                    {p.plateNo} · {p.plateTitle}
                  </Chip>
                ))}
              </div>
              <div className="mt-3 grid gap-4 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <div>
                  <p className="mb-2 text-sm font-bold">
                    Plate {activePlate.plateNo}: {activePlate.plateTitle}
                  </p>
                  <PlateDiagram plate={activePlate} selectedFigNo={activePlate.callouts.some((c) => c.partId === selected?.partId) ? selected?.figNo : null} onCalloutClick={onCallout} />
                  <p className="mt-2 text-xs text-foreground-muted">Click a number to highlight the matching part.</p>
                </div>
                <ol className="grid content-start gap-1 text-sm">
                  {[...activePlate.callouts]
                    .sort((a, b) => a.figNo - b.figNo)
                    .map((c) => (
                      <li key={`${c.figNo}-${c.partId}`}>
                        <button
                          type="button"
                          onClick={() => onCallout(c)}
                          className={cn('flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left hover:bg-muted', selected?.partId === c.partId && 'bg-brand-tint')}
                        >
                          <span className={cn('grid size-7 shrink-0 place-items-center rounded-full border-2 text-xs font-extrabold', c.inStock ? 'border-brand-text text-brand-text' : 'border-foreground-muted text-foreground-muted')}>
                            {c.figNo}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-semibold">{c.name}</span>
                            <span className="part-number block text-foreground-muted">{c.partNumber}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                </ol>
              </div>
            </section>
          ) : null}

          <div className="mt-5">
            {parts.isPending ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }, (_, i) => (
                  <PartCardSkeleton key={i} />
                ))}
              </div>
            ) : parts.isError && items.length === 0 ? (
              <ErrorState message={errorMessage(parts.error)} onRetry={() => void parts.refetch()} />
            ) : items.length === 0 ? (
              <EmptyState icon={MagnifyingGlassMinus} title="No matching parts" message="Try another search term, assembly or bike." />
            ) : (
              <>
                <p className="mb-3 text-sm font-semibold text-foreground-muted" aria-live="polite">
                  {plural(total, 'part')}
                </p>
                <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                  {items.map((part) => (
                    <li key={part.id}>
                      <PartCard
                        ref={(node) => {
                          if (node) cardRefs.current.set(part.id, node);
                          else cardRefs.current.delete(part.id);
                        }}
                        part={part}
                        vehicle={query.vehicle}
                        fitsLabel={fitsLabel}
                        highlighted={part.id === selected?.partId}
                        showBuyNow
                        className="h-full"
                      />
                    </li>
                  ))}
                </ul>
                <div ref={sentinel} className="flex justify-center py-6">
                  {isFetchingNextPage ? <Spinner className="size-6 text-brand" /> : hasNextPage ? (
                    <Button variant="outline" onClick={() => void fetchNextPage()}>
                      Load more
                    </Button>
                  ) : items.length > 8 ? (
                    <p className="text-sm text-foreground-muted">You have seen all {plural(total, 'part')}.</p>
                  ) : null}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}

/** Debounced search input; follows the URL when it changes elsewhere (e.g. header search). */
function SearchField({ initial, onSearch }: { initial: string; onSearch: (search: string) => void }) {
  const [text, setText] = useState(initial);
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    if (initial !== text.trim()) setText(initial);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (value: string) => {
    setText(value);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (value.trim() !== initial) onSearch(value.trim());
    }, SEARCH_DEBOUNCE_MS);
  };

  return (
    <div className="relative">
      <AppIcon icon={MagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-foreground-muted" />
      <input
        type="search"
        value={text}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            clearTimeout(timer.current);
            onSearch(text.trim());
          }
        }}
        maxLength={80}
        placeholder="Search part name or OEM number"
        aria-label="Search parts"
        className="h-12 w-full rounded-xl border border-border bg-surface pr-10 pl-11 text-sm shadow-card outline-none placeholder:text-hint focus:border-brand focus:ring-3 focus:ring-brand/20"
      />
      {text ? (
        <button type="button" onClick={() => { clearTimeout(timer.current); setText(''); onSearch(''); }} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-foreground-muted hover:bg-muted" aria-label="Clear search">
          <AppIcon icon={X} weight="bold" className="size-4" />
        </button>
      ) : null}
    </div>
  );
}

function CatalogVehicleBar({ vehicle, onClear }: { vehicle: VehicleFilter; onClear: () => void }) {
  const [open, setOpen] = useState(false);
  const brands = useBrands();
  const model = useModel(vehicle.modelId);
  const brand = brands.data?.find((b) => b.id === vehicle.brandId);
  const label = brand ? `${brand.name}${model.data ? ` ${model.data.name}` : ''}` : null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      {label ? (
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface py-1 pr-1 pl-1 text-sm shadow-card">
          <BrandBadge name={brand!.name} logoUrl={brand!.logoUrl} className="size-7 text-[0.6rem]" />
          <span className="font-bold">{label}</span>
          {model.data ? (
            <span className="text-foreground-muted">
              · {vehicle.variant ?? 'All variants'} · {formatCc(model.data.cc)}
            </span>
          ) : null}
          <button type="button" onClick={onClear} className="grid size-7 place-items-center rounded-full hover:bg-muted" aria-label="Show parts for all bikes">
            <AppIcon icon={X} weight="bold" className="size-3.5" />
          </button>
        </span>
      ) : (
        <span className="text-sm text-foreground-muted">Showing parts for all bikes.</span>
      )}
      <Button variant="secondary" size="sm" onClick={() => setOpen(true)}>
        <AppIcon icon={Motorcycle} className="size-4" /> {label ? 'Change bike' : 'Select your bike'}
      </Button>
      <VehiclePickerDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-surface p-3 shadow-card">
      <h2 className="eyebrow px-2 pt-1 pb-2 text-foreground-muted">{title}</h2>
      {children}
    </section>
  );
}

function AssemblyLink({ active, onClick, label, count, slug }: { active: boolean; onClick: () => void; label: string; count?: number; slug?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn('flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left text-sm transition', active ? 'bg-brand-tint font-bold text-brand-text' : 'font-medium hover:bg-muted')}
    >
      {slug ? <AppIcon icon={categoryIcon(slug)} className="size-5" /> : null}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count !== undefined ? <span className={cn('text-xs', count === 0 ? 'text-hint' : 'text-foreground-muted')}>{count}</span> : null}
    </button>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-semibold whitespace-nowrap transition',
        active ? 'border-brand bg-brand text-on-brand' : 'border-border bg-surface text-foreground hover:border-brand/60',
      )}
    >
      {children}
    </button>
  );
}
