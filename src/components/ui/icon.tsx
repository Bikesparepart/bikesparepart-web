import type { Icon as PhosphorIcon, IconWeight } from '@phosphor-icons/react';
import { cn } from '@/lib/utils';

export type IconComponent = PhosphorIcon;

/**
 * Draws a Phosphor icon. Meaningful icons use the duotone weight with a
 * canary second layer (see .icon-duo in globals.css), as in the mobile app;
 * small utility glyphs (chevrons, close, plus/minus) use bold.
 */
export function AppIcon({
  icon: Icon,
  weight = 'duotone',
  className,
  label,
}: {
  icon: IconComponent;
  weight?: IconWeight;
  className?: string;
  /** Accessible name; omit for decorative icons next to text. */
  label?: string;
}) {
  return (
    <Icon
      weight={weight}
      className={cn('size-5 shrink-0', weight === 'duotone' && 'icon-duo', className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  );
}
