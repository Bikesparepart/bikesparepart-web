'use client';

import { Copy, EnvelopeSimple, Headset, Phone } from '@phosphor-icons/react/ssr';
import { toast } from 'sonner';
import { Card, IconTile } from '@/components/ui/feedback';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, supportEmailHref, supportPhoneHref } from '@/lib/constants';
import { cn } from '@/lib/utils';

/**
 * Call and email rows for customer support. The links open the dialer or mail
 * app; the copy buttons help on desktops where neither is set up.
 */
export function SupportCard({ title, message, emailSubject, className }: { title?: string; message?: string; emailSubject?: string; className?: string }) {
  return (
    <Card className={cn('p-0 sm:p-0', className)}>
      {title ? (
        <div className="flex items-start gap-3 border-b border-border px-4 py-4 sm:px-5">
          <IconTile icon={Headset} className="size-10" />
          <div className="min-w-0">
            <h3 className="font-display text-lg font-extrabold">{title}</h3>
            {message ? <p className="mt-0.5 text-sm text-foreground-muted">{message}</p> : null}
          </div>
        </div>
      ) : null}
      <ul className="divide-y divide-border">
        <SupportRow href={supportPhoneHref} icon={Phone} label="Call us" value={SUPPORT_PHONE_DISPLAY} copyLabel="Support number" />
        <SupportRow href={supportEmailHref(emailSubject)} icon={EnvelopeSimple} label="Email us" value={SUPPORT_EMAIL} copyLabel="Support email" />
      </ul>
    </Card>
  );
}

function SupportRow({ href, icon, label, value, copyLabel }: { href: string; icon: IconComponent; label: string; value: string; copyLabel: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      toast.success(`${copyLabel} copied`);
    } catch {
      toast.error(`Could not copy. ${copyLabel}: ${value}`);
    }
  };
  return (
    <li className="flex items-center gap-2 pr-2 sm:pr-3">
      <a href={href} className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3.5 transition hover:bg-muted sm:px-5">
        <IconTile icon={icon} className="size-10" />
        <span className="min-w-0">
          <span className="block text-sm font-bold">{label}</span>
          <span className="block truncate text-sm text-foreground-muted">{value}</span>
        </span>
      </a>
      <button
        type="button"
        onClick={() => void copy()}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-foreground-muted transition hover:bg-muted hover:text-foreground"
        aria-label={`Copy ${copyLabel.toLowerCase()}`}
        title="Copy"
      >
        <AppIcon icon={Copy} className="size-4" />
      </button>
    </li>
  );
}
