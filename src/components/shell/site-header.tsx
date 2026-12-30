'use client';

import { Heart, Receipt } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AccountMenu } from '@/components/shell/account-menu';
import { CartButton } from '@/components/shell/cart-button';
import { Logo } from '@/components/shell/logo';
import { SearchBox } from '@/components/shell/search-box';
import { HoverLabel } from '@/components/ui/hover-label';
import { AppIcon } from '@/components/ui/icon';
import { useSession } from '@/hooks/use-session';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/categories', label: 'Categories' },
  { href: '/catalog', label: 'All parts' },
  { href: '/garage', label: 'My garage' },
] as const;

/** Charcoal brand header: logo, search, navigation, wishlist, orders, cart and account. */
export function SiteHeader() {
  const pathname = usePathname();
  const { status } = useSession();
  return (
    <header className="sticky top-0 z-40 bg-header text-on-header shadow-[0_1px_0_rgb(255_255_255/0.06)]">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
        <Logo onDark className="mr-2" />
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn('rounded-lg px-3 py-2 text-sm font-semibold text-on-header-muted hover:bg-white/10 hover:text-on-header', active && 'text-on-header')}
              >
                {item.label}
                {active ? <span className="mx-auto mt-0.5 block h-0.5 w-4 rounded-full bg-canary" /> : null}
              </Link>
            );
          })}
        </nav>
        <SearchBox className="ml-auto hidden max-w-md flex-1 md:block" />
        <div className="ml-auto flex items-center gap-1 md:ml-2">
          <Link href="/wishlist" className="group relative hidden size-10 place-items-center rounded-xl hover:bg-white/10 sm:grid" aria-label="Wishlist">
            <AppIcon icon={Heart} className="size-6" />
            <HoverLabel>Wishlist</HoverLabel>
          </Link>
          {status === 'authenticated' ? (
            <Link href="/orders" className="group relative hidden size-10 place-items-center rounded-xl hover:bg-white/10 sm:grid" aria-label="My orders">
              <AppIcon icon={Receipt} className="size-6" />
              <HoverLabel>My orders</HoverLabel>
            </Link>
          ) : null}
          <CartButton />
          <div className="hidden sm:block">
            <AccountMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
