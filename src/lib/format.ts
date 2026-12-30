import type { DeliverySpeed, OrderStatus, PaymentMethod, PaymentStatus } from '@/lib/types';

const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const inrPaise = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const BUSINESS_TZ = 'Asia/Kolkata';

/** ₹4,290, with paise only when present (₹33.34). */
export function formatCurrency(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—';
  return Number.isInteger(Math.round(amount * 100) / 100) ? inr.format(amount) : inrPaise.format(amount);
}

export function formatDate(value: string | Date): string {
  return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: BUSINESS_TZ });
}

export function formatDateTime(value: string | Date): string {
  return new Date(value).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: BUSINESS_TZ,
  });
}

/** +919876543210 → +91 98765 43210 */
export function formatMobile(e164: string): string {
  if (e164.startsWith('+91') && e164.length === 13) return `+91 ${e164.slice(3, 8)} ${e164.slice(8)}`;
  return e164;
}

/** 149.5 → "149.5 cc", 150 → "150 cc" */
export function formatCc(cc: number): string {
  return `${Number.isInteger(cc) ? cc : Number(cc.toFixed(1))} cc`;
}

export function plural(count: number, singular: string, pluralForm = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}

/** Percentage saved versus MRP, rounded. */
export function discountPercent(price: number, mrp: number): number {
  return mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;
}

export const DELIVERY_SPEEDS: Record<DeliverySpeed, { label: string; description: string }> = {
  STANDARD: { label: 'Standard delivery', description: 'Usually 3–7 days (estimate, not guaranteed)' },
  EXPRESS: { label: 'Same-Day Express', description: 'Same day where available (estimate, not guaranteed)' },
};

export const PAYMENT_METHODS: Record<PaymentMethod, string> = {
  UPI: 'UPI',
  CARD: 'Credit / Debit Card',
  COD: 'Cash on Delivery',
  GARAGE_CREDIT: 'Garage Credit',
};

/** Methods offered at checkout. Garage Credit is no longer offered; its label stays for past orders. */
export const CHECKOUT_PAYMENT_METHODS = ['UPI', 'CARD', 'COD'] as const satisfies readonly PaymentMethod[];
export type CheckoutPaymentMethod = (typeof CHECKOUT_PAYMENT_METHODS)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: 'Order Placed',
  CONFIRMED: 'Confirmed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
};

/** The four tracking stages shown on the timeline. */
export const ORDER_TIMELINE: OrderStatus[] = ['PLACED', 'CONFIRMED', 'SHIPPED', 'DELIVERED'];

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Payment pending',
  PAID: 'Paid',
  FAILED: 'Payment failed',
  REFUNDED: 'Refunded',
};
