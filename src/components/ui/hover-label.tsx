import { cn } from '@/lib/utils';

/**
 * Small label shown under an icon button on hover or keyboard focus. The
 * parent needs `group relative`. Screen readers use the parent's aria-label,
 * so this is hidden from them.
 */
export function HoverLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        'pointer-events-none absolute top-full left-1/2 z-50 mt-2 -translate-x-1/2 rounded-lg bg-header px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-on-header opacity-0 shadow-lg ring-1 ring-white/15 transition-opacity duration-150',
        'group-hover:opacity-100 group-hover:delay-200 group-focus-visible:opacity-100',
        className,
      )}
    >
      {children}
    </span>
  );
}
