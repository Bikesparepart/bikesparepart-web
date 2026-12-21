'use client';

import { calloutPosition } from '@/lib/catalog';
import { formatCurrency } from '@/lib/format';
import type { Plate, PlateCallout } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Interactive plate diagram with numbered call-outs. Only an original
 * placeholder schematic ships: manufacturer exploded views are copyrighted
 * and need a licence. Register licensed artwork per plate in PLATE_ARTWORK.
 */
const PLATE_ARTWORK: Record<string, { src: string; positions?: Record<number, { x: number; y: number }> }> = {};
const PLACEHOLDER = '/images/diagram_placeholder.svg';

export function PlateDiagram({ plate, selectedFigNo, onCalloutClick }: { plate: Plate; selectedFigNo?: number | null; onCalloutClick: (callout: PlateCallout) => void }) {
  const artwork = PLATE_ARTWORK[plate.plateNo];
  const callouts = [...plate.callouts].sort((a, b) => a.figNo - b.figNo);
  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-border bg-surface">
      <img src={artwork?.src ?? PLACEHOLDER} alt={`Plate ${plate.plateNo} diagram`} className="absolute inset-0 size-full object-contain p-10 dark:opacity-80" />
      {callouts.map((callout, index) => {
        const position = artwork?.positions?.[callout.figNo] ?? calloutPosition(index, callouts.length);
        const selected = callout.figNo === selectedFigNo;
        return (
          <button
            key={`${callout.figNo}-${callout.partId}`}
            type="button"
            onClick={() => onCalloutClick(callout)}
            title={`${callout.figNo}. ${callout.name} · ${formatCurrency(callout.price)}${callout.inStock ? '' : ' · Out of stock'}`}
            aria-label={`Figure ${callout.figNo}, ${callout.name}`}
            aria-pressed={selected}
            style={{ left: `${position.x * 100}%`, top: `${position.y * 100}%` }}
            className={cn(
              'absolute grid size-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-sm font-extrabold shadow-card transition hover:scale-110',
              !callout.inStock
                ? 'border-foreground-muted bg-surface text-foreground-muted'
                : selected
                  ? 'border-brand bg-brand text-on-brand'
                  : 'border-brand-text bg-surface text-brand-text',
            )}
          >
            {callout.figNo}
          </button>
        );
      })}
      {!artwork ? <span className="absolute bottom-2 left-3 text-[0.6875rem] font-semibold text-foreground-muted">Illustrative diagram</span> : null}
    </div>
  );
}
