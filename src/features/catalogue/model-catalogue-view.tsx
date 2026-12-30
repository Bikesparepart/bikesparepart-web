'use client';

import { BookOpenText, MagnifyingGlass, MagnifyingGlassMinus } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PageContainer } from '@/components/shell/page-container';
import { buttonClass } from '@/components/ui/button';
import { EmptyState, ErrorState } from '@/components/ui/feedback';
import { AppIcon } from '@/components/ui/icon';
import { useModelCatalogue } from '@/hooks/use-catalog';
import { errorMessage, isStatus } from '@/lib/api';
import { catalogHref, plateHref } from '@/lib/catalog';
import { formatDate, plural } from '@/lib/format';
import type { PlateCard } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Every plate of a bike's published parts catalogue, filterable by assembly. */
export function ModelCatalogueView({ modelId }: { modelId: string }) {
  const query = useModelCatalogue(modelId);
  const [assembly, setAssembly] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const assemblies = useMemo(() => {
    const seen = new Map<string, string>();
    for (const plate of query.data?.plates ?? []) if (plate.category && !seen.has(plate.category.id)) seen.set(plate.category.id, plate.category.name);
    return [...seen].map(([id, name]) => ({ id, name }));
  }, [query.data]);

  const plates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (query.data?.plates ?? []).filter(
      (p) => (!assembly || p.category?.id === assembly) && (!term || p.title.toLowerCase().includes(term) || p.plateNo.toLowerCase() === term),
    );
  }, [assembly, query.data, search]);

  if (query.isPending) return <ModelCatalogueSkeleton />;
  if (query.isError) {
    return (
      <PageContainer>
        {isStatus(query.error, 404) || isStatus(query.error, 400) ? (
          <ErrorState message="This bike is not in our catalogue." />
        ) : (
          <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        )}
      </PageContainer>
    );
  }

  const { model, document } = query.data;
  const bikeName = `${model.brand.name} ${model.name}`;

  return (
    <PageContainer>
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-foreground-muted">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span aria-hidden>/</span>
        <Link href={catalogHref({ vehicle: { brandId: model.brand.id, modelId: model.id } })} className="hover:text-foreground">
          {bikeName}
        </Link>
        <span aria-hidden>/</span>
        <span className="font-semibold text-foreground">Parts catalogue</span>
      </nav>

      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="eyebrow text-brand-text">Exploded views</p>
          <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{bikeName} parts catalogue</h1>
          {document ? (
            <p className="mt-1 text-sm text-foreground-muted">
              {plural(query.data.plates.length, 'plate')}
              {document.revision ? ` · ${document.revision}` : ''}
              {document.publishedAt ? ` · Updated ${formatDate(document.publishedAt)}` : ''}
            </p>
          ) : null}
        </div>
        {document ? (
          <label className="relative w-full sm:w-72">
            <span className="sr-only">Find a plate</span>
            <AppIcon icon={MagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-foreground-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Find a plate, e.g. clutch"
              className="h-11 w-full rounded-xl border border-border bg-surface pr-3 pl-10 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/30"
            />
          </label>
        ) : null}
      </div>

      {!document ? (
        <EmptyState
          icon={BookOpenText}
          title="Catalogue coming soon"
          message={`We are still adding the exploded views for the ${bikeName}. You can browse its parts by assembly meanwhile.`}
          action={
            <Link href={catalogHref({ vehicle: { brandId: model.brand.id, modelId: model.id } })} className={buttonClass('primary')}>
              Browse parts
            </Link>
          }
        />
      ) : (
        <>
          {assemblies.length > 1 ? (
            <div className="scrollbar-none mb-5 flex gap-2 overflow-x-auto pb-1">
              <Chip active={!assembly} onClick={() => setAssembly(null)}>
                All assemblies
              </Chip>
              {assemblies.map((a) => (
                <Chip key={a.id} active={assembly === a.id} onClick={() => setAssembly(a.id)}>
                  {a.name}
                </Chip>
              ))}
            </div>
          ) : null}

          {plates.length === 0 ? (
            <EmptyState icon={MagnifyingGlassMinus} title="No matching plates" message="Try another word or assembly." />
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {plates.map((plate) => (
                <li key={plate.id}>
                  <PlateTile plate={plate} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </PageContainer>
  );
}

function PlateTile({ plate }: { plate: PlateCard }) {
  return (
    <Link
      href={plateHref(plate.id)}
      className="group flex h-full flex-col rounded-2xl border border-border/70 bg-surface p-2 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand hover:shadow-raised motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <span className="relative block aspect-[4/3] overflow-hidden rounded-xl border border-border/60 bg-white">
        {plate.thumbUrl ? (
          <img
            src={plate.thumbUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 size-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none"
          />
        ) : null}
        <span className="absolute top-2 left-2 rounded-full bg-ink px-2 py-0.5 text-[0.6875rem] font-extrabold text-canary tabular-nums">{plate.plateNo}</span>
      </span>
      <span className="flex flex-1 flex-col px-1.5 pt-2.5 pb-1">
        <span className="line-clamp-2 text-sm leading-snug font-bold">{plate.title}</span>
        {plate.category ? <span className="mt-0.5 truncate text-xs text-foreground-muted">{plate.category.name}</span> : null}
        <span className="mt-auto pt-2 text-xs font-semibold">
          {plate.availableCount > 0 ? (
            <span className="text-success">{plural(plate.availableCount, 'part')} to buy</span>
          ) : (
            <span className="text-foreground-muted">{plural(plate.itemCount, 'part')} listed</span>
          )}
        </span>
      </span>
    </Link>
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

export function ModelCatalogueSkeleton() {
  return (
    <PageContainer>
      <div className="shimmer mb-4 h-4 w-56 rounded" />
      <div className="shimmer h-9 w-80 max-w-full rounded-lg" />
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="rounded-2xl border border-border/70 bg-surface p-2">
            <div className="shimmer aspect-[4/3] rounded-xl" />
            <div className="shimmer mt-3 h-4 w-4/5 rounded" />
            <div className="shimmer mt-2 h-3 w-1/2 rounded" />
          </div>
        ))}
      </div>
    </PageContainer>
  );
}
