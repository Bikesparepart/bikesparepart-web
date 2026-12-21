import { ArrowsVertical, Disc, Drop, Engine, Faders, Gear, Lightning, Link as LinkIcon, Wind, Wrench } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { plural } from '@/lib/format';
import type { Assembly } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Icon per assembly category slug (unknown slugs get a wrench). */
const CATEGORY_ICONS: Record<string, IconComponent> = {
  engine: Engine,
  'clutch-transmission': Gear,
  brakes: Disc,
  'fuel-air': Wind,
  'chain-wheel': LinkIcon,
  suspension: ArrowsVertical,
  controls: Faders,
  electricals: Lightning,
  consumables: Drop,
};

export function categoryIcon(slug: string): IconComponent {
  return CATEGORY_ICONS[slug] ?? Wrench;
}

export function AssemblyGrid({ assemblies, isLoading, hrefFor, className }: { assemblies: Assembly[]; isLoading: boolean; hrefFor: (assembly: Assembly) => string; className?: string }) {
  if (isLoading && assemblies.length === 0) {
    return (
      <div className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5', className)}>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} className="shimmer h-36 rounded-2xl" />
        ))}
      </div>
    );
  }
  return (
    <ul className={cn('grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5', className)}>
      {assemblies.map((assembly) => {
        const empty = assembly.partCount === 0;
        return (
          <li key={assembly.id}>
            <Link
              href={hrefFor(assembly)}
              className={cn(
                'flex h-full flex-col rounded-2xl border border-border bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand/60 hover:shadow-raised',
                empty && 'opacity-60',
              )}
            >
              <span className={cn('grid size-12 place-items-center rounded-xl', empty ? 'bg-neutral-tint text-neutral' : 'bg-brand-tint text-brand-text')}>
                <AppIcon icon={categoryIcon(assembly.slug)} className="size-7" />
              </span>
              <span className="mt-3 line-clamp-2 text-sm leading-snug font-bold">{assembly.name}</span>
              <span className="mt-auto pt-1.5 text-xs text-foreground-muted">
                {assembly.plateRange} · {empty ? 'No parts yet' : plural(assembly.partCount, 'part')}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
