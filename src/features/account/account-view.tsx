'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CaretRight, DeviceMobile, Gear, Heart, Motorcycle, PencilSimple, Receipt, ShieldCheck, ShoppingBag, SignOut } from '@phosphor-icons/react/ssr';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { PageContainer } from '@/components/shell/page-container';
import { SupportCard } from '@/components/support-card';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { Card, IconTile, Skeleton } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { useGarage } from '@/hooks/use-garage';
import { SESSION_KEY, useSession } from '@/hooks/use-session';
import { api, errorMessage } from '@/lib/api';
import { APP_NAME } from '@/lib/constants';
import { formatDate, formatMobile, plural } from '@/lib/format';
import type { UserProfile } from '@/lib/types';
import { profileSchema, type ProfileInput } from '@/lib/validation';
import type { z } from 'zod';

export function AccountView() {
  const { user, signOut } = useSession();
  const garage = useGarage();
  const [editing, setEditing] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [leaving, setLeaving] = useState(false);

  if (!user) {
    return (
      <PageContainer className="max-w-3xl">
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="mt-4 h-72" />
      </PageContainer>
    );
  }

  const bikeCount = garage.data?.length ?? 0;
  return (
    <PageContainer className="max-w-3xl">
      <section className="brand-glow flex items-center gap-4 rounded-3xl bg-header p-5 text-on-header sm:p-6">
        <span className="grid size-16 shrink-0 place-items-center rounded-full bg-ink font-display text-2xl font-extrabold text-canary ring-2 ring-white/40">
          {user.fullName.trim()[0]?.toUpperCase() ?? '?'}
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-display text-xl font-extrabold sm:text-2xl">{user.fullName}</h1>
          <p className="text-sm text-on-header-muted">{formatMobile(user.mobileNumber)}</p>
          {user.workshopName ? <p className="text-sm text-on-header-muted">{user.workshopName}</p> : null}
          <p className="text-xs text-on-header-muted">Member since {formatDate(user.createdAt)}</p>
        </div>
        <button type="button" onClick={() => setEditing(true)} className="grid size-11 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25" aria-label="Edit profile">
          <AppIcon icon={PencilSimple} className="size-5" />
        </button>
      </section>

      <Card className="mt-5 p-0 sm:p-0">
        <ul className="divide-y divide-border">
          <MenuRow href="/orders" icon={Receipt} title="Order history" />
          <MenuRow href="/garage" icon={Motorcycle} title="Saved bikes" subtitle={garage.data ? `${plural(bikeCount, 'bike')} in your garage` : undefined} />
          <MenuRow href="/cart" icon={ShoppingBag} title="My cart" />
          <MenuRow href="/wishlist" icon={Heart} title="Wishlist" />
          <MenuRow href="/settings" icon={Gear} title="Settings" subtitle="Appearance: light, dark or system" />
        </ul>
      </Card>

      <h2 className="mt-8 mb-2 font-display text-lg font-extrabold">Security</h2>
      <Card className="grid gap-4">
        <div className="flex items-start gap-3">
          <IconTile icon={ShieldCheck} />
          <div>
            <p className="text-sm font-bold">How your data is protected</p>
            <p className="mt-0.5 text-sm text-foreground-muted">
              Your session is kept in secure, HTTP-only cookies that page scripts cannot read, and is sent only to this site. Prices and totals are always calculated by our server.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <IconTile icon={DeviceMobile} tone="neutral" />
          <div>
            <p className="text-sm font-bold">Biometric unlock</p>
            <p className="mt-0.5 text-sm text-foreground-muted">Fingerprint and face unlock are available in the {APP_NAME} mobile app. On the web, log in with your mobile number and password.</p>
          </div>
        </div>
      </Card>

      <h2 className="mt-8 mb-2 font-display text-lg font-extrabold">Help &amp; support</h2>
      <SupportCard />

      <Button variant="danger" size="lg" className="mt-8 w-full" onClick={() => setConfirmLogout(true)}>
        <AppIcon icon={SignOut} className="size-5" /> Log out
      </Button>
      <p className="mt-6 text-center text-xs text-foreground-muted">{APP_NAME}</p>

      <EditProfileDialog open={editing} onOpenChange={setEditing} user={user} />
      <ConfirmDialog
        open={confirmLogout}
        onOpenChange={setConfirmLogout}
        title="Log out?"
        description="You will need your mobile number and password to log in again. Your wishlist and recently viewed parts on this device are cleared."
        confirmLabel="Log out"
        destructive
        loading={leaving}
        onConfirm={() => {
          setLeaving(true);
          void signOut();
        }}
      />
    </PageContainer>
  );
}

function MenuRow({ href, icon, title, subtitle }: { href: string; icon: IconComponent; title: string; subtitle?: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-3.5 transition first:rounded-t-2xl last:rounded-b-2xl hover:bg-muted sm:px-5">
        <IconTile icon={icon} className="size-10" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">{title}</span>
          {subtitle ? <span className="block text-xs text-foreground-muted">{subtitle}</span> : null}
        </span>
        <AppIcon icon={CaretRight} weight="bold" className="size-4 text-foreground-muted" />
      </Link>
    </li>
  );
}

function EditProfileDialog({ open, onOpenChange, user }: { open: boolean; onOpenChange: (open: boolean) => void; user: UserProfile }) {
  const queryClient = useQueryClient();
  const form = useForm<ProfileInput, unknown, z.output<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    values: { fullName: user.fullName, workshopName: user.workshopName ?? '' },
  });
  const save = useMutation({
    mutationFn: (values: z.output<typeof profileSchema>) => api.patch<UserProfile>('users/me', { fullName: values.fullName, workshopName: values.workshopName || null }),
    onSuccess: (updated) => {
      queryClient.setQueryData(SESSION_KEY, { user: updated });
      toast.success('Profile updated');
      onOpenChange(false);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const { errors } = form.formState;

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Edit profile"
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="profile-form" loading={save.isPending}>
            Save
          </Button>
        </>
      }
    >
      <form id="profile-form" noValidate onSubmit={form.handleSubmit((values) => save.mutate(values))} className="grid gap-4">
        <Field label="Full name" error={errors.fullName?.message}>
          {(p) => <Input {...p} {...form.register('fullName')} autoComplete="name" maxLength={120} />}
        </Field>
        <Field label="Workshop / garage name (optional)" error={errors.workshopName?.message}>
          {(p) => <Input {...p} {...form.register('workshopName')} autoComplete="organization" maxLength={120} />}
        </Field>
        <p className="text-xs text-foreground-muted">Your mobile number is your login and cannot be changed here.</p>
      </form>
    </Dialog>
  );
}
