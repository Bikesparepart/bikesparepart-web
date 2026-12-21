'use client';

import { PartCard, PartCardSkeleton } from '@/components/catalog/part-card';
import { SectionHeader } from '@/components/ui/feedback';
import type { VehicleFilter } from '@/lib/catalog';
import type { PartSummary } from '@/lib/types';

/** Horizontal rail on phones, a grid row on larger screens. */
export function PartRail({
  eyebrow,
  title,
  parts,
  isLoading = false,
  emptyMessage,
  vehicle,
  action,
}: {
  eyebrow: string;
  title: string;
  parts: PartSummary[];
  isLoading?: boolean;
  emptyMessage?: string | null;
  vehicle?: VehicleFilter;
  action?: React.ReactNode;
}) {
  if (!isLoading && parts.length === 0 && !emptyMessage) return null;
  return (
    <section className="mt-12">
      <SectionHeader eyebrow={eyebrow} title={title} action={action} />
      {parts.length === 0 && !isLoading ? (
        <p className="mt-3 text-sm text-foreground-muted">{emptyMessage}</p>
      ) : (
        <div className="scrollbar-none -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4">
          {isLoading
            ? Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="w-[46vw] max-w-56 shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <PartCardSkeleton />
                </div>
              ))
            : parts.map((part) => (
                <div key={part.id} className="w-[46vw] max-w-56 shrink-0 snap-start sm:w-auto sm:max-w-none">
                  <PartCard part={part} vehicle={vehicle} className="h-full" />
                </div>
              ))}
        </div>
      )}
    </section>
  );
}
