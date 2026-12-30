'use client';

import { ShoppingBag } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { HoverLabel } from '@/components/ui/hover-label';
import { AppIcon } from '@/components/ui/icon';
import { useCart } from '@/hooks/use-cart';
import { cn } from '@/lib/utils';

/** Cart icon with the server item count. */
export function CartButton({ className }: { className?: string }) {
  const { cart } = useCart();
  const count = cart.itemCount;
  return (
    <Link href="/cart" className={cn('group relative grid size-10 place-items-center rounded-xl hover:bg-white/10', className)} aria-label={count > 0 ? `Cart, ${count} items` : 'Cart'}>
      <AppIcon icon={ShoppingBag} className="size-6" />
      {count > 0 ? (
        <span className="absolute -top-0.5 -right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] font-extrabold text-on-brand ring-2 ring-header">
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
      <HoverLabel>{count > 0 ? `Cart · ${count} item${count === 1 ? '' : 's'}` : 'Cart'}</HoverLabel>
    </Link>
  );
}
