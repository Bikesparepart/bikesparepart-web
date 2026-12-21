import { brandInitials, brandTone } from '@/lib/catalog';
import { cn } from '@/lib/utils';

/**
 * Brand logo: a remote (licensed) logo when the brand record has an http(s)
 * URL, otherwise a typographic monogram in neutral house tones (deliberately
 * not the manufacturer's trade dress).
 */
export function BrandBadge({ name, logoUrl, className }: { name: string; logoUrl?: string | null; className?: string }) {
  if (logoUrl && /^https?:\/\//.test(logoUrl)) {
    return <img src={logoUrl} alt={`${name} logo`} className={cn('size-12 rounded-full bg-white object-contain p-1', className)} loading="lazy" />;
  }
  const initials = brandInitials(name);
  return (
    <span
      role="img"
      aria-label={`${name} logo`}
      className={cn('grid size-12 shrink-0 place-items-center rounded-full font-display font-extrabold tracking-wide text-white', initials.length > 2 ? 'text-[0.7rem]' : 'text-sm', className)}
      style={{ backgroundColor: brandTone(name) }}
    >
      {initials}
    </span>
  );
}
