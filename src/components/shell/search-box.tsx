'use client';

import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react/ssr';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { PartThumbnail } from '@/components/catalog/part-thumbnail';
import { Spinner } from '@/components/ui/button';
import { AppIcon } from '@/components/ui/icon';
import { useVehicle } from '@/hooks/use-vehicle';
import { api } from '@/lib/api';
import { catalogHref, partHref, vehicleToParams } from '@/lib/catalog';
import { formatCurrency } from '@/lib/format';
import type { Paginated, PartSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Suggestions start after this many characters. */
const MIN_CHARS = 2;
const SUGGESTION_LIMIT = 6;
const SUGGEST_DEBOUNCE_MS = 200;

function useDebounced<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Header / hero search. While typing, matching parts for the selected bike are
 * listed below the field; Enter (or Search) opens the full catalogue results.
 */
export function SearchBox({ className, autoFocus }: { className?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const { filter } = useVehicle();
  const [value, setValue] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const formRef = useRef<HTMLFormElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const term = useDebounced(value.trim(), SUGGEST_DEBOUNCE_MS);
  const enabled = term.length >= MIN_CHARS;
  const suggestions = useQuery({
    queryKey: ['parts', 'suggest', term, vehicleToParams(filter)],
    queryFn: () => api.get<Paginated<PartSummary>>('parts', { ...vehicleToParams(filter), search: term, sortBy: 'name', sortOrder: 'asc', page: 1, limit: SUGGESTION_LIMIT }),
    enabled,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  const items = enabled ? (suggestions.data?.data ?? []) : [];
  const total = enabled ? (suggestions.data?.meta.total ?? 0) : 0;
  const typing = value.trim() !== term || suggestions.isFetching;
  const showPanel = open && value.trim().length >= MIN_CHARS;

  // Close on navigation; reset the keyboard highlight when the results change.
  const [seen, setSeen] = useState({ pathname, term });
  if (seen.pathname !== pathname || seen.term !== term) {
    if (seen.pathname !== pathname) setOpen(false);
    setActive(-1);
    setSeen({ pathname, term });
  }

  // Close when clicking outside the field and the panel.
  useEffect(() => {
    if (!showPanel) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (formRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    return () => document.removeEventListener('pointerdown', onDown);
  }, [showPanel]);

  const searchAll = useCallback(() => {
    setOpen(false);
    router.push(catalogHref({ vehicle: filter, search: value }));
  }, [filter, router, value]);

  const openPart = (part: PartSummary) => {
    setOpen(false);
    router.push(partHref(part.id, filter));
  };

  return (
    <form
      ref={formRef}
      role="search"
      className={cn('relative', className)}
      onSubmit={(event) => {
        event.preventDefault();
        const part = items[active];
        if (showPanel && part) openPart(part);
        else searchAll();
      }}
    >
      <AppIcon icon={MagnifyingGlass} className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-foreground-muted" />
      <input
        type="search"
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            if (showPanel) event.preventDefault();
            setOpen(false);
            return;
          }
          if (!showPanel || items.length === 0) return;
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActive((i) => (i + 1) % items.length);
          } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActive((i) => (i <= 0 ? items.length - 1 : i - 1));
          }
        }}
        autoFocus={autoFocus}
        maxLength={80}
        placeholder="Search part name or OEM number"
        aria-label="Search parts"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showPanel}
        aria-controls={listId}
        aria-activedescendant={showPanel && active >= 0 ? `${listId}-${active}` : undefined}
        autoComplete="off"
        className="h-11 w-full rounded-xl border border-transparent bg-surface pr-24 pl-11 text-sm text-foreground shadow-card outline-none placeholder:text-hint focus:border-brand focus:ring-3 focus:ring-brand/25"
      />
      <button type="submit" className="absolute top-1.5 right-1.5 h-8 rounded-lg bg-brand px-3 text-xs font-extrabold text-on-brand hover:brightness-95">
        Search
      </button>

      {showPanel ? (
        <SuggestionPanel anchor={formRef} panelRef={panelRef}>
          {items.length > 0 ? (
            <ul id={listId} role="listbox" aria-label="Matching parts" className="max-h-[min(26rem,60vh)] overflow-y-auto p-1.5">
              {items.map((part, index) => (
                <li key={part.id} id={`${listId}-${index}`} role="option" aria-selected={index === active}>
                  <Link
                    href={partHref(part.id, filter)}
                    onClick={() => setOpen(false)}
                    onMouseEnter={() => setActive(index)}
                    tabIndex={-1}
                    className={cn('flex items-center gap-3 rounded-lg p-2 text-left', index === active ? 'bg-muted' : 'hover:bg-muted')}
                  >
                    <PartThumbnail part={part} className="size-11 shrink-0 rounded-lg" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-foreground">
                        <Highlight text={part.name} term={term} />
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-foreground-muted">
                        <span className="part-number text-brand-text">
                          <Highlight text={part.partNumber} term={term} />
                        </span>
                        {' · '}
                        {part.brand.name} · {part.category.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-sm font-extrabold text-foreground tabular-nums">{formatCurrency(part.price)}</span>
                      <span className={cn('block text-[0.6875rem] font-semibold', part.inStock ? 'text-success' : 'text-danger')}>{part.inStock ? 'In stock' : 'Out of stock'}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div id={listId} role="listbox" aria-label="Matching parts" className="flex items-center gap-2 px-4 py-5 text-sm text-foreground-muted">
              {typing || !suggestions.data ? (
                <>
                  <Spinner className="size-4" /> Searching…
                </>
              ) : (
                <>No parts match “{term}”{filter.brandId || filter.modelId ? ' for your bike' : ''}.</>
              )}
            </div>
          )}
          {items.length > 0 ? (
            <button
              type="button"
              onClick={searchAll}
              className="flex w-full items-center justify-between gap-2 border-t border-border px-4 py-3 text-sm font-bold text-brand-text hover:bg-muted"
            >
              <span className="truncate">
                See all {total} result{total === 1 ? '' : 's'} for “{value.trim()}”
              </span>
              {typing ? <Spinner className="size-4" /> : <AppIcon icon={ArrowRight} weight="bold" className="size-4" />}
            </button>
          ) : null}
        </SuggestionPanel>
      ) : null}
    </form>
  );
}

/**
 * Dropdown drawn in a portal under the field, so containers with
 * overflow: hidden (the home hero) do not clip it.
 */
function SuggestionPanel({ anchor, panelRef, children }: { anchor: RefObject<HTMLElement | null>; panelRef: RefObject<HTMLDivElement | null>; children: ReactNode }) {
  const [rect, setRect] = useState<{ top: number; left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const update = () => {
      const box = anchor.current?.getBoundingClientRect();
      if (box) setRect({ top: box.bottom + 8, left: box.left, width: box.width });
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [anchor]);

  if (!rect) return null;
  return createPortal(
    <div
      ref={panelRef}
      style={{ top: rect.top, left: rect.left, width: rect.width }}
      className="fixed z-50 overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-raised"
    >
      {children}
    </div>,
    document.body,
  );
}

/** Bolds the matched part of a suggestion (case-insensitive). */
function Highlight({ text, term }: { text: string; term: string }) {
  const index = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1;
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <mark className="rounded-sm bg-brand/30 px-px text-inherit">{text.slice(index, index + term.length)}</mark>
      {text.slice(index + term.length)}
    </>
  );
}
