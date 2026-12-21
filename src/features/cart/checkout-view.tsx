'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle, Info, LockKey, ShieldCheck, ShoppingBag, WarningCircle } from '@phosphor-icons/react/ssr';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { PartThumbnail } from '@/components/catalog/part-thumbnail';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, EmptyState, Notice, Skeleton } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/field';
import { AppIcon } from '@/components/ui/icon';
import { MobileInput } from '@/features/auth/auth-fields';
import { PriceSummary } from '@/features/cart/price-summary';
import { CART_KEY, setDeliverySpeed, useCart, useCartQuote } from '@/hooks/use-cart';
import { usePaymentConfig, useRazorpayPayment } from '@/hooks/use-razorpay';
import { useSession } from '@/hooks/use-session';
import { api, errorMessage } from '@/lib/api';
import { DELIVERY_SPEEDS, formatCurrency, PAYMENT_METHODS } from '@/lib/format';
import { checkoutStore } from '@/lib/stores';
import type { DeliverySpeed, Order, PaymentMethod } from '@/lib/types';
import { cn } from '@/lib/utils';
import { addressSchema, normalizeIndianMobile, type AddressInput, type AddressValues } from '@/lib/validation';

export function CheckoutView() {
  const { cart, isEmpty, allAvailable, isPending } = useCart();
  const quote = useCartQuote(cart);
  const { user } = useSession();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [payment, setPayment] = useState<PaymentMethod>('UPI');
  const [placing, setPlacing] = useState(false);
  const paymentConfig = usePaymentConfig();
  const razorpay = useRazorpayPayment();
  const onlineEnabled = paymentConfig.data?.razorpay.enabled ?? false;
  const paysOnline = onlineEnabled && (paymentConfig.data?.onlineMethods ?? []).includes(payment);

  const form = useForm<AddressInput, unknown, AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      fullName: user?.fullName ?? '',
      mobileNumber: user ? normalizeIndianMobile(user.mobileNumber) : '',
      line1: '',
      line2: '',
      city: '',
      state: '',
      pincode: '',
    },
  });
  const { errors } = form.formState;

  // The session may load after the form: prefill contact details without overwriting input.
  useEffect(() => {
    if (!user) return;
    if (!form.getValues('fullName')) form.setValue('fullName', user.fullName);
    if (!form.getValues('mobileNumber')) form.setValue('mobileNumber', normalizeIndianMobile(user.mobileNumber));
  }, [form, user]);

  const placeOrder = form.handleSubmit(async (address) => {
    if (placing) return;
    setPlacing(true);
    try {
      const order = await api.post<Order>('orders', {
        address: { ...address, line2: address.line2 || undefined },
        deliverySpeed: quote.prefs.deliverySpeed,
        paymentMethod: payment,
        promoCode: quote.prefs.promoCode ?? undefined,
      });
      queryClient.setQueryData(CART_KEY, { items: [], itemCount: 0, subtotal: 0 });
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      checkoutStore.set((current) => ({ ...current, promoCode: null }));
      if (order.canPay) {
        // The order exists now (stock reserved): take the payment, and land on the
        // order page whatever happens, where it can be paid again until it expires.
        try {
          const outcome = await razorpay.pay(order.id);
          if (outcome.kind === 'dismissed') toast.info('Payment not completed. You can pay from the order page.');
        } catch (e) {
          toast.error(errorMessage(e) || 'Payment could not be completed. You can try again from the order page.');
        }
      }
      router.replace(`/orders/${order.id}?placed=1`);
    } catch (e) {
      toast.error(errorMessage(e) || 'Could not place the order');
      // Prices or stock may have changed: re-sync the cart.
      void queryClient.invalidateQueries({ queryKey: ['cart'] });
      setPlacing(false);
    }
  });

  if (isPending) {
    return (
      <PageContainer>
        <Skeleton className="mb-6 h-9 w-40" />
        <Skeleton className="h-96" />
      </PageContainer>
    );
  }
  if (isEmpty && !placing) {
    return (
      <PageContainer>
        <EmptyState
          icon={ShoppingBag}
          title="Nothing to check out"
          message="Your cart is empty."
          action={
            <Link href="/catalog" className={buttonClass()}>
              Find parts
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const canPlace = allAvailable && Boolean(quote.data) && !placing;

  return (
    <PageContainer>
      <PageTitle title="Checkout" description="Delivery details, speed and payment. Totals are calculated by the server." />
      <form onSubmit={placeOrder} noValidate className="grid items-start gap-6 lg:grid-cols-[1fr_400px]">
        <div className="grid gap-6">
          <Card>
            <h2 className="mb-4 font-display text-lg font-extrabold">Delivery address</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" error={errors.fullName?.message}>
                {(p) => <Input {...p} {...form.register('fullName')} autoComplete="name" maxLength={120} />}
              </Field>
              <Field label="Mobile number" error={errors.mobileNumber?.message}>
                {(p) => <MobileInput {...p} {...form.register('mobileNumber')} />}
              </Field>
              <Field label="House / shop, street" error={errors.line1?.message} className="sm:col-span-2">
                {(p) => <Input {...p} {...form.register('line1')} autoComplete="address-line1" maxLength={160} />}
              </Field>
              <Field label="Landmark / area (optional)" error={errors.line2?.message} className="sm:col-span-2">
                {(p) => <Input {...p} {...form.register('line2')} autoComplete="address-line2" maxLength={160} />}
              </Field>
              <Field label="City" error={errors.city?.message}>
                {(p) => <Input {...p} {...form.register('city')} autoComplete="address-level2" maxLength={80} />}
              </Field>
              <Field label="PIN code" error={errors.pincode?.message}>
                {(p) => <Input {...p} {...form.register('pincode')} autoComplete="postal-code" inputMode="numeric" maxLength={6} />}
              </Field>
              <Field label="State" error={errors.state?.message} className="sm:col-span-2">
                {(p) => <Input {...p} {...form.register('state')} autoComplete="address-level1" maxLength={80} />}
              </Field>
            </div>
          </Card>

          <Card>
            <h2 className="mb-4 font-display text-lg font-extrabold">Delivery speed</h2>
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="sr-only">Delivery speed</legend>
              {(Object.keys(DELIVERY_SPEEDS) as DeliverySpeed[]).map((speed) => (
                <RadioCard key={speed} name="speed" checked={quote.prefs.deliverySpeed === speed} onChange={() => setDeliverySpeed(speed)} title={DELIVERY_SPEEDS[speed].label} subtitle={DELIVERY_SPEEDS[speed].description} />
              ))}
            </fieldset>
          </Card>

          <Card>
            <h2 className="mb-4 font-display text-lg font-extrabold">Payment method</h2>
            <fieldset className="grid gap-2 sm:grid-cols-2">
              <legend className="sr-only">Payment method</legend>
              {(Object.keys(PAYMENT_METHODS) as PaymentMethod[]).map((method) => (
                <RadioCard key={method} name="payment" checked={payment === method} onChange={() => setPayment(method)} title={PAYMENT_METHODS[method]} />
              ))}
            </fieldset>
            {paysOnline ? (
              <Notice tone="info" icon={ShieldCheck} className="mt-4">
                You will pay securely with Razorpay right after placing the order. Unpaid orders are cancelled after {paymentConfig.data?.expiryMinutes ?? 30} minutes.
              </Notice>
            ) : !onlineEnabled && (payment === 'UPI' || payment === 'CARD') && paymentConfig.isSuccess ? (
              <Notice tone="warning" icon={Info} className="mt-4">
                Online payment is not available right now. Your order is placed with payment pending, and the selected method is recorded for follow-up.
              </Notice>
            ) : null}
          </Card>
        </div>

        <div className="grid gap-4 lg:sticky lg:top-20">
          <Card>
            <h2 className="mb-3 font-display text-lg font-extrabold">Order summary</h2>
            <ul className="mb-4 grid max-h-64 gap-3 overflow-y-auto">
              {cart.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3">
                  <PartThumbnail part={item.part} className="w-12 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.part.name}</p>
                    <p className="text-xs text-foreground-muted">
                      {item.quantity} × {formatCurrency(item.unitPrice)}
                    </p>
                  </div>
                  <p className="text-sm font-bold">{formatCurrency(item.lineTotal)}</p>
                </li>
              ))}
            </ul>
            {quote.data ? <PriceSummary quote={quote.data.quote} /> : quote.isError ? <p className="text-sm text-danger">{errorMessage(quote.error)}</p> : <Skeleton className="h-28" />}
            {!allAvailable ? (
              <Notice tone="danger" icon={WarningCircle} className="mt-4">
                Some items exceed available stock.{' '}
                <Link href="/cart" className="font-bold underline">
                  Adjust your cart
                </Link>{' '}
                to continue.
              </Notice>
            ) : null}
            <Button type="submit" size="lg" className="mt-5 w-full" disabled={!canPlace} loading={placing}>
              {placing ? null : <AppIcon icon={paysOnline ? LockKey : CheckCircle} className="size-5" />} {placing && razorpay.paying ? 'Completing payment…' : paysOnline ? `Place order & pay${quote.data ? ` ${formatCurrency(quote.data.quote.total)}` : ''}` : 'Place order'}
            </Button>
          </Card>
        </div>
      </form>
    </PageContainer>
  );
}

function RadioCard({ name, checked, onChange, title, subtitle }: { name: string; checked: boolean; onChange: () => void; title: string; subtitle?: string }) {
  return (
    <label className={cn('flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition', checked ? 'border-brand bg-brand-tint' : 'border-border hover:border-brand/50')}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-0.5 size-4 accent-brand" />
      <span>
        <span className="block text-sm font-bold">{title}</span>
        {subtitle ? <span className="mt-0.5 block text-xs text-foreground-muted">{subtitle}</span> : null}
      </span>
    </label>
  );
}
