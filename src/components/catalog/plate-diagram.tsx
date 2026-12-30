'use client';

import { TreeStructure } from '@phosphor-icons/react/ssr';
import { ExplodedView } from '@/components/catalog/exploded-view';
import { AppIcon } from '@/components/ui/icon';
import { formatCurrency } from '@/lib/format';
import type { Plate, PlateCallout } from '@/lib/types';

/** Printed figure label of a call-out ("14A"), falling back to its number. */
export const figLabelOf = (callout: PlateCallout) => callout.figLabel ?? String(callout.figNo);

/**
 * Exploded-view diagram of a plate with numbered call-outs, from the
 * published parts catalogue. Plates without a diagram show a compact
 * placeholder: the parts list beside it still works.
 */
export function PlateDiagram({ plate, selectedFig, onCalloutClick }: { plate: Plate; selectedFig?: string | null; onCalloutClick: (callout: PlateCallout) => void }) {
  if (!plate.diagramUrl) {
    return (
      <div className="grid aspect-[4/3] w-full place-items-center rounded-2xl border border-dashed border-border bg-muted/40 p-6 text-center">
        <div>
          <AppIcon icon={TreeStructure} className="mx-auto size-10 text-foreground-muted" />
          <p className="mt-2 text-sm font-semibold text-foreground-muted">Diagram coming soon</p>
          <p className="mt-1 text-xs text-foreground-muted">Pick a part from the list.</p>
        </div>
      </div>
    );
  }

  const byFig = new Map<string, PlateCallout>();
  for (const callout of plate.callouts) if (!byFig.has(figLabelOf(callout))) byFig.set(figLabelOf(callout), callout);

  return (
    <ExplodedView
      src={plate.diagramUrl}
      alt={`Plate ${plate.plateNo}: ${plate.plateTitle} exploded view`}
      hotspots={plate.hotspots ?? []}
      selectedFig={selectedFig}
      pinInfo={(fig) => {
        const callout = byFig.get(fig);
        return callout
          ? { label: `${fig}. ${callout.name} · ${formatCurrency(callout.price)}${callout.inStock ? '' : ' · Out of stock'}`, available: true }
          : { label: `Figure ${fig}: not sold online yet`, available: false };
      }}
      onSelect={(fig) => {
        const callout = byFig.get(fig);
        if (callout) onCalloutClick(callout);
      }}
    />
  );
}
