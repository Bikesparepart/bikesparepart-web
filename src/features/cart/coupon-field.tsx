'use client';

import { Tag } from '@phosphor-icons/react/ssr';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { inputClass } from '@/components/ui/field';
import { AppIcon } from '@/components/ui/icon';
import { applyPromoCode, removePromoCode } from '@/hooks/use-cart';
import { ApiError, errorMessage } from '@/lib/api';
import { DEMO_PROMO_CODE } from '@/lib/constants';
import type { DeliverySpeed } from '@/lib/types';
import { cn } from '@/lib/utils';

/** Promo code entry. Validation is done by the server quote. */
export function CouponField({ promoCode, description, deliverySpeed, droppedMessage }: { promoCode: string | null; description: string | null; deliverySpeed: DeliverySpeed; droppedMessage?: string | null }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (promoCode) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl bg-success-tint p-3">
        <AppIcon icon={Tag} className="size-5 text-success" />
        <p className="min-w-0 flex-1 text-sm font-bold text-success">
          {promoCode} applied{description ? `: ${description}` : ''}
        </p>
        <Button variant="link" onClick={removePromoCode}>
          Remove
        </Button>
      </div>
    );
  }

  const apply = async () => {
    const value = code.trim().toUpperCase();
    if (!value) return;
    setBusy(true);
    setError(null);
    try {
      await applyPromoCode(value, deliverySpeed);
      toast.success(`${value} applied`);
      setCode('');
    } catch (e) {
      if (e instanceof ApiError && e.status === 400) setError(errorMessage(e));
      else toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void apply();
        }}
      >
        <div className="relative flex-1">
          <AppIcon icon={Tag} className="pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2 text-foreground-muted" />
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={20}
            placeholder="Promo code"
            aria-label="Promo code"
            aria-invalid={error ? true : undefined}
            className={cn(inputClass, 'pl-11 uppercase')}
          />
        </div>
        <Button type="submit" variant="outline" loading={busy} disabled={!code.trim()}>
          Apply
        </Button>
      </form>
      {error ?? droppedMessage ? <p className="mt-1.5 text-xs font-medium text-danger">{error ?? droppedMessage}</p> : null}
      <p className="mt-1.5 text-xs text-foreground-muted">Try {DEMO_PROMO_CODE} for 10% off.</p>
    </div>
  );
}
