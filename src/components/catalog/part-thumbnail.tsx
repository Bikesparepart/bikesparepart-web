import { partIllustration } from '@/lib/catalog';
import type { PartSummary } from '@/lib/types';
import { cn } from '@/lib/utils';

/**
 * Product photo when one is uploaded, otherwise the studio render for the part
 * type, both on the same studio backdrop. Inside a `group`, the image eases in
 * slightly on hover.
 */
export function PartThumbnail({ part, imageUrl, className }: { part: Pick<PartSummary, 'name' | 'category' | 'imageUrl'>; imageUrl?: string | null; className?: string }) {
  const url = imageUrl ?? part.imageUrl;
  return (
    <div className={cn('studio-well relative aspect-square overflow-hidden rounded-xl', className)}>
      <img
        src={url ?? partIllustration(part.name, part.category.slug)}
        alt={url ? part.name : ''}
        className={cn(
          'absolute inset-0 m-auto object-contain transition-transform duration-500 ease-out group-hover:scale-[1.05] motion-reduce:transition-none motion-reduce:group-hover:scale-100',
          url ? 'size-[86%]' : 'size-[96%]',
        )}
        loading="lazy"
        decoding="async"
        draggable={false}
      />
    </div>
  );
}
