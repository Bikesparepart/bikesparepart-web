'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle, CreditCard, Info, LockKey, Money, QrCode, ShieldCheck, ShoppingBag, WarningCircle } from '@phosphor-icons/react/ssr';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { PartThumbnail } from '@/components/catalog/part-thumbnail';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Button, buttonClass } from '@/components/ui/button';
import { Card, EmptyState, Notice, Skeleton } from '@/components/ui/feedback';
import { Field, Input, NativeSelect } from '@/components/ui/field';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { MobileInput } from '@/features/auth/auth-fields';
import { PriceSummary } from '@/features/cart/price-summary';
import { CART_KEY, setDeliverySpeed, useCart, useCartQuote } from '@/hooks/use-cart';
import { usePincodeLookup } from '@/hooks/use-pincode';
import { usePaymentConfig, useRazorpayPayment } from '@/hooks/use-razorpay';
import { useSession } from '@/hooks/use-session';
import { api, errorMessage } from '@/lib/api';
import { CHECKOUT_PAYMENT_METHODS, DELIVERY_SPEEDS, formatCurrency, PAYMENT_METHODS, type CheckoutPaymentMethod } from '@/lib/format';
import { checkoutStore } from '@/lib/stores';
import type { DeliverySpeed, Order, PaymentMethod } from '@/lib/types';
import { cn } from '@/lib/utils';
import { addressSchema, digitsOnly, INDIAN_STATES, normalizeIndianMobile, type AddressInput, type AddressValues } from '@/lib/validation';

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
    // Errors appear once a field is left, then update while typing.
    mode: 'onTouched',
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

  // PIN code → city and state. The state always follows the PIN; the city is
  // filled when empty (or still the one filled before), never over typed input.
  const pinLookup = usePincodeLookup(useWatch({ control: form.control, name: 'pincode' }) ?? '');
  const autoCity = useRef<string | null>(null);
  useEffect(() => {
    const found = pinLookup.data;
    if (!found) return;
    const options = { shouldDirty: true, shouldValidate: true, shouldTouch: true } as const;
    if (form.getValues('state') !== found.state) form.setValue('state', found.state, options);
    const city = form.getValues('city').trim();
    if (!city || city === autoCity.current) {
      form.setValue('city', found.city, options);
      autoCity.current = found.city;
    }
    void form.trigger('pincode');
  }, [form, pinLookup.data]);
  const pinHint = pinLookup.isLoading ? (
    'Finding city and state…'
  ) : pinLookup.data ? (
    <span className="inline-flex items-center gap-1 font-medium text-success">
      <AppIcon icon={CheckCircle} weight="fill" className="size-3.5" />
      {pinLookup.data.city}, {pinLookup.data.state}
    </span>
  ) : pinLookup.notFound ? (
    'PIN code not found in India Post records. Check it, or enter the city and state.'
  ) : pinLookup.failed ? (
    'Could not look up this PIN code. Enter the city and state.'
  ) : (
    'City and state are filled in from the PIN code'
  );
  const areaListId = 'checkout-pin-areas';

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
                {(p) => (
                  <>
                    <Input {...p} {...form.register('line2')} autoComplete="address-line2" maxLength={160} list={pinLookup.data?.areas.length ? areaListId : undefined} />
                    {pinLookup.data?.areas.length ? (
                      <datalist id={areaListId}>
                        {pinLookup.data.areas.map((area) => (
                          <option key={area} value={area} />
                        ))}
                      </datalist>
                    ) : null}
                  </>
                )}
              </Field>
              <Field label="PIN code" error={errors.pincode?.message} hint={pinHint}>
                {(p) => {
                  const pin = form.register('pincode');
                  return (
                    <Input
                      {...p}
                      {...pin}
                      onChange={(event) => {
                        event.target.value = digitsOnly(event.target.value);
                        void pin.onChange(event);
                      }}
                      autoComplete="postal-code"
                      inputMode="numeric"
                      maxLength={7}
                      placeholder="6 digits"
                    />
                  );
                }}
              </Field>
              <Field label="City" error={errors.city?.message}>
                {(p) => <Input {...p} {...form.register('city')} autoComplete="address-level2" maxLength={80} />}
              </Field>
              <Field label="State" error={errors.state?.message} className="sm:col-span-2">
                {(p) => (
                  <NativeSelect
                    {...p}
                    {...form.register('state', {
                      // A PIN entered before the state is re-checked against it.
                      onChange: () => {
                        if (form.getFieldState('pincode').isTouched) void form.trigger('pincode');
                      },
                    })}
                    autoComplete="address-level1"
                  >
                    <option value="" disabled>
                      Select state
                    </option>
                    {Object.keys(INDIAN_STATES).map((state) => (
                      <option key={state} value={state}>
                        {state}
                      </option>
                    ))}
                  </NativeSelect>
                )}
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
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-extrabold">Payment method</h2>
              {onlineEnabled ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground-muted">
                  <AppIcon icon={ShieldCheck} className="size-4" /> Secured by Razorpay
                </span>
              ) : null}
            </div>
            <fieldset className="grid gap-2.5">
              <legend className="sr-only">Payment method</legend>
              {CHECKOUT_PAYMENT_METHODS.map((method) => (
                <PaymentOption
                  key={method}
                  checked={payment === method}
                  onChange={() => setPayment(method)}
                  icon={PAYMENT_OPTION_DETAILS[method].icon}
                  title={PAYMENT_METHODS[method]}
                  subtitle={PAYMENT_OPTION_DETAILS[method].subtitle}
                />
              ))}
            </fieldset>
            {!onlineEnabled && (payment === 'UPI' || payment === 'CARD') && paymentConfig.isSuccess ? (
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

/** Icon and one-line description of each checkout payment method. */
const PAYMENT_OPTION_DETAILS: Record<CheckoutPaymentMethod, { icon: IconComponent; subtitle: string }> = {
  UPI: { icon: QrCode, subtitle: 'Google Pay, PhonePe, Paytm or any UPI app' },
  CARD: { icon: CreditCard, subtitle: 'Visa, Mastercard, RuPay and more' },
  COD: { icon: Money, subtitle: 'Pay in cash when your order arrives' },
};

/** Full-width payment choice: icon tile, name and description, with a radio on the right. */
function PaymentOption({ checked, onChange, icon, title, subtitle }: { checked: boolean; onChange: () => void; icon: IconComponent; title: string; subtitle: string }) {
  return (
    <label
      className={cn(
        'group flex cursor-pointer items-center gap-3.5 rounded-xl border p-3.5 transition has-[:focus-visible]:ring-3 has-[:focus-visible]:ring-brand/30',
        checked ? 'border-brand bg-brand-tint' : 'border-border bg-surface hover:border-brand/50 hover:bg-muted/40',
      )}
    >
      <input type="radio" name="payment" checked={checked} onChange={onChange} className="sr-only" />
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl transition', checked ? 'bg-brand text-on-brand' : 'bg-muted text-foreground')}>
        <AppIcon icon={icon} className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">{title}</span>
        <span className="mt-0.5 block text-xs text-foreground-muted">{subtitle}</span>
      </span>
      <span
        aria-hidden
        className={cn('grid size-5 shrink-0 place-items-center rounded-full border-2 transition', checked ? 'border-brand-text' : 'border-border group-hover:border-brand/60')}
      >
        <span className={cn('size-2.5 rounded-full bg-brand-text transition', checked ? 'scale-100' : 'scale-0')} />
      </span>
    </label>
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
