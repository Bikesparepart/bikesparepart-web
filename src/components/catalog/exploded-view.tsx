'use client';

import { ArrowsIn, MagnifyingGlassMinus, MagnifyingGlassPlus } from '@phosphor-icons/react/ssr';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/ui/icon';
import type { Hotspot } from '@/lib/types';
import { cn } from '@/lib/utils';

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

interface View {
  zoom: number;
  x: number;
  y: number;
}

export interface PinInfo {
  /** Shown on hover / focus. */
  label: string;
  /** False when no part of the figure can be bought online. */
  available: boolean;
}

/**
 * Exploded-view diagram with numbered call-out pins. Zoom with the buttons,
 * Ctrl/⌘ + scroll, a trackpad or touch pinch, or a double click; drag to pan.
 * Pins keep their size at every zoom level.
 */
export function ExplodedView({
  src,
  alt,
  width,
  height,
  hotspots,
  selectedFig,
  onSelect,
  pinInfo,
  className,
}: {
  src: string;
  alt: string;
  width?: number | null;
  height?: number | null;
  hotspots: Hotspot[];
  selectedFig?: string | null;
  onSelect?: (figNo: string) => void;
  pinInfo?: (figNo: string) => PinInfo | undefined;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ zoom: 1, x: 0, y: 0 });
  const [loaded, setLoaded] = useState(false);
  // True while a finger or mouse moves the view: transforms then follow it without easing.
  const [gesturing, setGesturing] = useState(false);
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ distance: number; zoom: number } | null>(null);

  const clamp = useCallback((next: View): View => {
    const el = frame.current;
    if (!el) return next;
    const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, next.zoom));
    const w = el.clientWidth;
    const h = el.clientHeight;
    return { zoom, x: Math.min(0, Math.max(w - w * zoom, next.x)), y: Math.min(0, Math.max(h - h * zoom, next.y)) };
  }, []);

  /** Zooms keeping the point (px, py) of the frame still. */
  const zoomAt = useCallback(
    (factor: number, px?: number, py?: number) => {
      const el = frame.current;
      if (!el) return;
      setView((v) => {
        const cx = px ?? el.clientWidth / 2;
        const cy = py ?? el.clientHeight / 2;
        const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.zoom * factor));
        const k = zoom / v.zoom;
        return clamp({ zoom, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
      });
    },
    [clamp],
  );

  // Ctrl/⌘ + wheel (and trackpad pinch, which arrives as ctrl + wheel) zooms; plain wheel scrolls the page.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0022), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomAt]);

  // Bring a figure chosen elsewhere (parts list) into view when zoomed in.
  useEffect(() => {
    if (!selectedFig) return;
    const el = frame.current;
    const spot = hotspots.find((h) => h.figNo === selectedFig);
    if (!el || !spot) return;
    setView((v) => {
      if (v.zoom <= 1.05) return v;
      const w = el.clientWidth;
      const h = el.clientHeight;
      return clamp({ zoom: v.zoom, x: w / 2 - spot.x * w * v.zoom, y: h / 2 - spot.y * h * v.zoom });
    });
  }, [selectedFig, hotspots, clamp]);

  const local = (e: React.PointerEvent) => {
    const rect = frame.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const ratio = width && height ? `${width} / ${height}` : '4 / 3';

  return (
    <div className={cn('relative overflow-hidden rounded-2xl border border-border bg-white shadow-card', className)}>
      <div
        ref={frame}
        className={cn('relative w-full touch-pan-y select-none', view.zoom > 1 ? 'cursor-grab active:cursor-grabbing' : 'cursor-zoom-in')}
        style={{ aspectRatio: ratio, touchAction: view.zoom > 1 ? 'none' : 'pan-y' }}
        onDoubleClick={(e) => {
          const rect = frame.current!.getBoundingClientRect();
          if (view.zoom >= MAX_ZOOM * 0.8) setView({ zoom: 1, x: 0, y: 0 });
          else zoomAt(2, e.clientX - rect.left, e.clientY - rect.top);
        }}
        onPointerDown={(e) => {
          pointers.current.set(e.pointerId, local(e));
          if (pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
            pinch.current = { distance: Math.hypot(a.x - b.x, a.y - b.y), zoom: view.zoom };
            drag.current = null;
            setGesturing(true);
          } else if (view.zoom > 1) {
            drag.current = { id: e.pointerId, ...local(e), moved: false };
          }
        }}
        onPointerMove={(e) => {
          if (!pointers.current.has(e.pointerId)) return;
          const p = local(e);
          pointers.current.set(e.pointerId, p);
          if (pinch.current && pointers.current.size === 2) {
            const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
            const distance = Math.hypot(a.x - b.x, a.y - b.y);
            const target = pinch.current.zoom * (distance / pinch.current.distance);
            zoomAt(target / view.zoom, (a.x + b.x) / 2, (a.y + b.y) / 2);
            return;
          }
          const d = drag.current;
          if (!d || d.id !== e.pointerId) return;
          const dx = p.x - d.x;
          const dy = p.y - d.y;
          if (!d.moved && Math.hypot(dx, dy) < 4) return;
          if (!d.moved) {
            frame.current?.setPointerCapture(e.pointerId);
            setGesturing(true);
          }
          d.moved = true;
          d.x = p.x;
          d.y = p.y;
          setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          if (pointers.current.size < 2) pinch.current = null;
          if (drag.current?.id === e.pointerId) drag.current = null;
          if (!drag.current && !pinch.current) setGesturing(false);
        }}
        onPointerCancel={(e) => {
          pointers.current.delete(e.pointerId);
          pinch.current = null;
          drag.current = null;
          setGesturing(false);
        }}
      >
        <div
          className="absolute inset-0 origin-top-left will-change-transform"
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.zoom})`, transition: gesturing ? 'none' : 'transform 160ms ease-out' }}
        >
          <img
            src={src}
            alt={alt}
            draggable={false}
            onLoad={() => setLoaded(true)}
            className={cn('absolute inset-0 size-full object-contain transition-opacity duration-300', loaded ? 'opacity-100' : 'opacity-0')}
          />
          {loaded
            ? hotspots.map((spot, i) => {
                const info = pinInfo?.(spot.figNo);
                const selected = spot.figNo === selectedFig;
                return (
                  <button
                    key={`${spot.figNo}-${i}`}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelect?.(spot.figNo);
                    }}
                    onDoubleClick={(e) => e.stopPropagation()}
                    onPointerDown={(e) => e.stopPropagation()}
                    title={info?.label ?? `Figure ${spot.figNo}`}
                    aria-label={`Figure ${spot.figNo}${info ? `: ${info.label}` : ''}`}
                    aria-pressed={selected}
                    style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%`, transform: `translate(-50%, -50%) scale(${1 / view.zoom})` }}
                    className={cn(
                      'absolute grid h-7 min-w-7 place-items-center rounded-full border-2 px-1 text-xs font-extrabold tabular-nums shadow-[0_2px_6px_rgb(0_0_0/0.25)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                      selected
                        ? 'z-10 border-canary bg-ink text-canary ring-4 ring-canary/60'
                        : info && !info.available
                          ? 'border-ink/30 bg-white text-ink/50 hover:border-ink/60'
                          : 'border-ink bg-canary text-ink hover:ring-4 hover:ring-canary/40',
                    )}
                  >
                    {spot.figNo}
                  </button>
                );
              })
            : null}
        </div>
        {!loaded ? <div className="shimmer absolute inset-0" /> : null}
      </div>

      <div className="absolute right-3 bottom-3 flex overflow-hidden rounded-xl border border-border bg-surface/95 shadow-card backdrop-blur">
        <button type="button" onClick={() => zoomAt(1 / 1.5)} disabled={view.zoom <= MIN_ZOOM} className="grid size-9 place-items-center text-foreground hover:bg-muted disabled:opacity-40" aria-label="Zoom out">
          <AppIcon icon={MagnifyingGlassMinus} className="size-5" />
        </button>
        <button type="button" onClick={() => setView({ zoom: 1, x: 0, y: 0 })} disabled={view.zoom <= MIN_ZOOM} className="grid size-9 place-items-center border-x border-border text-foreground hover:bg-muted disabled:opacity-40" aria-label="Fit diagram">
          <AppIcon icon={ArrowsIn} className="size-5" />
        </button>
        <button type="button" onClick={() => zoomAt(1.5)} disabled={view.zoom >= MAX_ZOOM} className="grid size-9 place-items-center text-foreground hover:bg-muted disabled:opacity-40" aria-label="Zoom in">
          <AppIcon icon={MagnifyingGlassPlus} className="size-5" />
        </button>
      </div>
    </div>
  );
}
