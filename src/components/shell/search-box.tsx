'use client';

import { MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppIcon } from '@/components/ui/icon';
import { useVehicle } from '@/hooks/use-vehicle';
import { catalogHref } from '@/lib/catalog';
import { cn } from '@/lib/utils';

/** Header search: opens the catalogue for the selected bike with the search text. */
export function SearchBox({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const { filter } = useVehicle();
  const [value, setValue] = useState('');

  return (
    <form
      role="search"
      className={cn('relative', className)}
      onSubmit={(event) => {
        event.preventDefault();
        router.push(catalogHref({ vehicle: filter, search: value }));
      }}
    >
      <AppIcon icon={MagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-foreground-muted" />
      <input
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoFocus={autoFocus}
        maxLength={80}
        placeholder="Search part name or OEM number"
        aria-label="Search parts"
        className="h-11 w-full rounded-xl border border-transparent bg-surface pr-24 pl-11 text-sm text-foreground shadow-card outline-none placeholder:text-hint focus:border-brand focus:ring-3 focus:ring-brand/25"
      />
      <button type="submit" className="absolute top-1.5 right-1.5 h-8 rounded-lg bg-brand px-3 text-xs font-extrabold text-on-brand hover:brightness-95">
        Search
      </button>
    </form>
  );
}
