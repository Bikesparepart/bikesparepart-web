import Link from 'next/link';
import { APP_NAME } from '@/lib/constants';
import { cn } from '@/lib/utils';

/** Winged-motorcycle mark + "bikesparepart" wordmark ("sparepart" in canary or deep gold). */
export function Logo({ onDark = false, className, markClassName }: { onDark?: boolean; className?: string; markClassName?: string }) {
  return (
    <Link href="/" className={cn('inline-flex min-w-0 items-center gap-2', className)} aria-label={`${APP_NAME} home`}>
      <span className={cn('relative h-8 w-[39px] shrink-0', markClassName)}>
        {/* White linework on dark surfaces (and in dark mode), black otherwise. */}
        <img src="/logos/bikesparepart_mark_dark.svg" alt="" className={cn('absolute inset-0 size-full', onDark ? 'block' : 'hidden dark:block')} />
        <img src="/logos/bikesparepart_mark.svg" alt="" className={cn('absolute inset-0 size-full', onDark ? 'hidden' : 'block dark:hidden')} />
      </span>
      <span className="truncate font-display text-xl leading-none font-extrabold tracking-tight">
        <span className={onDark ? 'text-white' : 'text-foreground'}>bike</span>
        <span className={onDark ? 'text-canary' : 'text-brand-text'}>sparepart</span>
      </span>
    </Link>
  );
}
