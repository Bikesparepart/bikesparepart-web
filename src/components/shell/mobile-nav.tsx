'use client';

import { Heart, House, MagnifyingGlass, SquaresFour, User } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AppIcon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

/** Bottom navigation on small screens: the app's five tabs. */
const TABS = [
  { href: '/', label: 'Home', icon: House, match: (p: string) => p === '/' },
  { href: '/categories', label: 'Categories', icon: SquaresFour, match: (p: string) => p.startsWith('/categories') },
  { href: '/catalog', label: 'Search', icon: MagnifyingGlass, match: (p: string) => p.startsWith('/catalog') || p.startsWith('/parts') },
  { href: '/wishlist', label: 'Wishlist', icon: Heart, match: (p: string) => p.startsWith('/wishlist') },
  { href: '/account', label: 'Account', icon: User, match: (p: string) => ['/account', '/orders', '/garage', '/settings', '/login', '/signup'].some((x) => p.startsWith(x)) },
] as const;

export function MobileNav() {
  const pathname = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-white/5 bg-header pb-[env(safe-area-inset-bottom)] sm:hidden" aria-label="Main">
      <ul className="grid grid-cols-5">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <li key={tab.href}>
              <Link href={tab.href} aria-current={active ? 'page' : undefined} className="flex flex-col items-center gap-1 py-2 text-[0.6875rem] font-semibold">
                <span className={cn('grid h-7 w-12 place-items-center rounded-full transition', active ? 'bg-canary text-ink' : 'text-on-header-muted')}>
                  <AppIcon icon={tab.icon} weight={active ? 'fill' : 'duotone'} className="size-5" />
                </span>
                <span className={active ? 'text-on-header' : 'text-on-header-muted'}>{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
