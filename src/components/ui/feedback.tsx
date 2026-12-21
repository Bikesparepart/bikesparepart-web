import { ArrowClockwise, WarningCircle } from '@phosphor-icons/react/ssr';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { cn } from '@/lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-xl', className)} aria-hidden />;
}

export function Card({ className, children, ...props }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('rounded-2xl border border-border bg-surface p-4 shadow-card sm:p-5', className)} {...props}>
      {children}
    </div>
  );
}

const PILL_TONES = {
  brand: 'bg-brand-tint text-brand-text',
  success: 'bg-success-tint text-success',
  danger: 'bg-danger-tint text-danger',
  warning: 'bg-warning-tint text-warning',
  neutral: 'bg-neutral-tint text-neutral',
  solid: 'bg-brand text-on-brand',
  dark: 'bg-ink text-white',
} as const;

export function Pill({ tone = 'neutral', icon, children, className }: { tone?: keyof typeof PILL_TONES; icon?: IconComponent; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[0.6875rem] leading-none font-extrabold tracking-wide uppercase', PILL_TONES[tone], className)}>
      {icon ? <AppIcon icon={icon} weight="bold" className="size-3.5" /> : null}
      {children}
    </span>
  );
}

export function IconTile({ icon, className, tone = 'brand' }: { icon: IconComponent; className?: string; tone?: 'brand' | 'neutral' | 'solid' }) {
  const tones = { brand: 'bg-brand-tint text-brand-text', neutral: 'bg-neutral-tint text-neutral', solid: 'bg-brand text-on-brand' };
  return (
    <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl', tones[tone], className)}>
      <AppIcon icon={icon} className="size-[55%]" />
    </span>
  );
}

export function SectionHeader({ eyebrow, title, action, className }: { eyebrow?: string; title: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex items-end justify-between gap-4', className)}>
      <div>
        {eyebrow ? <p className="eyebrow text-brand-text">{eyebrow}</p> : null}
        <h2 className="mt-0.5 font-display text-xl font-extrabold sm:text-2xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, message, action, className }: { icon: IconComponent; title: string; message: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center', className)}>
      <span className="grid size-20 place-items-center rounded-full bg-brand-tint text-brand-text">
        <AppIcon icon={icon} className="size-10" />
      </span>
      <h2 className="mt-5 font-display text-xl font-extrabold">{title}</h2>
      <p className="mt-1.5 text-sm text-foreground-muted">{message}</p>
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

export function ErrorState({ message, onRetry, className }: { message: string; onRetry?: () => void; className?: string }) {
  return (
    <div className={cn('mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center', className)} role="alert">
      <span className="grid size-16 place-items-center rounded-full bg-danger-tint text-danger">
        <AppIcon icon={WarningCircle} className="size-8" />
      </span>
      <h2 className="mt-4 font-display text-lg font-extrabold">Something went wrong</h2>
      <p className="mt-1 text-sm text-foreground-muted">{message}</p>
      {onRetry ? (
        <Button variant="outline" className="mt-5" onClick={onRetry}>
          <AppIcon icon={ArrowClockwise} weight="bold" className="size-4" /> Try again
        </Button>
      ) : null}
    </div>
  );
}

export function Notice({ tone = 'warning', icon, children, className }: { tone?: 'warning' | 'danger' | 'success' | 'info'; icon?: IconComponent; children: ReactNode; className?: string }) {
  const tones = {
    warning: 'bg-warning-tint text-foreground [&_svg]:text-warning',
    danger: 'bg-danger-tint text-foreground [&_svg]:text-danger',
    success: 'bg-success-tint text-foreground [&_svg]:text-success',
    info: 'bg-neutral-tint text-foreground [&_svg]:text-neutral',
  };
  return (
    <div className={cn('flex items-start gap-2.5 rounded-xl p-3 text-sm', tones[tone], className)}>
      {icon ? <AppIcon icon={icon} className="mt-px size-5" /> : null}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
