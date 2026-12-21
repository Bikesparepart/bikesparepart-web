'use client';

import { Gear, Heart, Motorcycle, Receipt, SignOut, User } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { DropdownMenu } from 'radix-ui';
import { useState } from 'react';
import { buttonClass } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { useSession } from '@/hooks/use-session';
import { firstName } from '@/lib/format';

const itemClass = 'flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold text-foreground outline-none data-[highlighted]:bg-muted';

function MenuLink({ href, icon, children }: { href: string; icon: IconComponent; children: string }) {
  return (
    <DropdownMenu.Item asChild className={itemClass}>
      <Link href={href}>
        <AppIcon icon={icon} className="size-5 text-brand-text" /> {children}
      </Link>
    </DropdownMenu.Item>
  );
}

export function AccountMenu() {
  const { user, status, signOut } = useSession();
  const [confirm, setConfirm] = useState(false);
  const [leaving, setLeaving] = useState(false);

  if (status === 'loading') return <span className="h-10 w-24 rounded-xl bg-white/10" aria-hidden />;
  if (!user) {
    return (
      <div className="flex items-center gap-1">
        <Link href="/login" className={buttonClass('ghost', 'sm', 'text-on-header hover:bg-white/10')}>
          Log in
        </Link>
        <Link href="/signup" className={buttonClass('primary', 'sm')}>
          Sign up
        </Link>
      </div>
    );
  }

  return (
    <>
      <DropdownMenu.Root modal={false}>
        <DropdownMenu.Trigger className="flex h-10 items-center gap-2 rounded-xl px-2 text-on-header hover:bg-white/10" aria-label="Account menu">
          <span className="grid size-8 place-items-center rounded-full bg-ink font-display text-sm font-extrabold text-canary ring-2 ring-white/40">
            {user.fullName.trim()[0]?.toUpperCase() ?? '?'}
          </span>
          <span className="hidden max-w-28 truncate text-sm font-semibold lg:block">{firstName(user.fullName)}</span>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content align="end" sideOffset={8} className="z-50 min-w-56 rounded-2xl border border-border bg-elevated p-1.5 shadow-raised">
            <div className="px-3 pt-2 pb-2.5">
              <p className="truncate text-sm font-bold">{user.fullName}</p>
              {user.workshopName ? <p className="truncate text-xs text-foreground-muted">{user.workshopName}</p> : null}
            </div>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <MenuLink href="/account" icon={User}>
              Account
            </MenuLink>
            <MenuLink href="/orders" icon={Receipt}>
              Order history
            </MenuLink>
            <MenuLink href="/garage" icon={Motorcycle}>
              My garage
            </MenuLink>
            <MenuLink href="/wishlist" icon={Heart}>
              Wishlist
            </MenuLink>
            <MenuLink href="/settings" icon={Gear}>
              Settings
            </MenuLink>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item className={`${itemClass} text-danger`} onSelect={() => setConfirm(true)}>
              <AppIcon icon={SignOut} className="size-5" /> Log out
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Log out?"
        description="You will need your mobile number and password to log in again."
        confirmLabel="Log out"
        destructive
        loading={leaving}
        onConfirm={() => {
          setLeaving(true);
          void signOut();
        }}
      />
    </>
  );
}
