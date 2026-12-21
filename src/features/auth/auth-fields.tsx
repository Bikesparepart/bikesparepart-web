'use client';

import { Eye, EyeSlash, WarningCircle } from '@phosphor-icons/react/ssr';
import { useState, type ComponentProps } from 'react';
import { inputClass } from '@/components/ui/field';
import { AppIcon } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

/** 10-digit Indian mobile with a fixed +91 prefix. */
export function MobileInput({ className, ...props }: ComponentProps<'input'>) {
  return (
    <div className="relative">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-semibold text-foreground-muted">+91</span>
      <input type="tel" inputMode="numeric" autoComplete="tel-national" maxLength={14} placeholder="98765 43210" className={cn(inputClass, 'pl-12', className)} {...props} />
    </div>
  );
}

export function PasswordInput({ className, ...props }: ComponentProps<'input'>) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input type={visible ? 'text' : 'password'} maxLength={72} className={cn(inputClass, 'pr-12', className)} {...props} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-foreground-muted hover:bg-muted"
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        <AppIcon icon={visible ? EyeSlash : Eye} className="size-5" />
      </button>
    </div>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-xl border border-danger/30 bg-danger-tint p-3 text-sm text-danger">
      <AppIcon icon={WarningCircle} className="size-5" />
      <span className="font-medium">{message}</span>
    </div>
  );
}
