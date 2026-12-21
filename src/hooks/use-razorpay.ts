'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { api } from '@/lib/api';
import type { Order, PaymentConfig, RazorpayCheckout } from '@/lib/types';

const CHECKOUT_SRC = 'https://checkout.razorpay.com/v1/checkout.js';

interface RazorpaySuccess {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: 'payment.failed', handler: (response: { error?: { description?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

let scriptPromise: Promise<void> | null = null;

/** Loads Razorpay Checkout once per page; a failed load can be retried. */
function loadCheckoutScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = CHECKOUT_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      scriptPromise = null;
      reject(new Error('Could not load the payment window. Check your connection and try again.'));
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
}

export function usePaymentConfig() {
  return useQuery({ queryKey: ['payments', 'config'], queryFn: () => api.get<PaymentConfig>('payments/config'), staleTime: 5 * 60_000 });
}

/** How a payment attempt ended. `dismissed`: the customer closed the window without paying. */
export type PaymentOutcome = { kind: 'paid'; order: Order } | { kind: 'dismissed' };

/**
 * Pays an order with Razorpay Checkout: asks the API for checkout options,
 * opens the Razorpay window, then has the API verify the signature and the
 * payment before the order counts as paid. Never trusts the browser alone.
 */
export function useRazorpayPayment() {
  const queryClient = useQueryClient();
  const [paying, setPaying] = useState(false);

  const pay = useCallback(
    async (orderId: string): Promise<PaymentOutcome> => {
      setPaying(true);
      try {
        const [checkout] = await Promise.all([api.post<RazorpayCheckout>(`orders/${orderId}/payment`), loadCheckoutScript()]);
        const success = await openCheckout(checkout);
        if (!success) return { kind: 'dismissed' };
        const order = await api.post<Order>(`orders/${orderId}/payment/verify`, {
          razorpayOrderId: success.razorpay_order_id,
          razorpayPaymentId: success.razorpay_payment_id,
          razorpaySignature: success.razorpay_signature,
        });
        queryClient.setQueryData(['orders', 'detail', orderId], order);
        return { kind: 'paid', order };
      } finally {
        void queryClient.invalidateQueries({ queryKey: ['orders'] });
        setPaying(false);
      }
    },
    [queryClient],
  );

  return { pay, paying };
}

function openCheckout(checkout: RazorpayCheckout): Promise<RazorpaySuccess | null> {
  return new Promise((resolve, reject) => {
    if (!window.Razorpay) {
      reject(new Error('Could not load the payment window. Check your connection and try again.'));
      return;
    }
    const rzp = new window.Razorpay({
      key: checkout.keyId,
      order_id: checkout.razorpayOrderId,
      amount: checkout.amount,
      currency: checkout.currency,
      name: checkout.merchantName,
      description: checkout.description,
      prefill: { name: checkout.prefill.name, contact: checkout.prefill.contact, method: checkout.method },
      notes: { orderCode: checkout.orderCode },
      theme: { color: '#FFD60A' },
      // Failed attempts stay inside the window so the customer can retry another way;
      // closing it resolves as dismissed.
      retry: { enabled: true },
      handler: (response: RazorpaySuccess) => resolve(response),
      modal: { ondismiss: () => resolve(null), confirm_close: true },
    });
    rzp.open();
  });
}
