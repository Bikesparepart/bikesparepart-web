/**
 * Shapes returned by the customer API (`backend/src/modules/*`, entities).
 * Money is INR as a number with up to two decimals.
 */

export interface UserProfile {
  id: string;
  fullName: string;
  /** E.164, e.g. +919876543210 */
  mobileNumber: string;
  workshopName: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

// ── Catalogue ─────────────────────────────────────────────────────────────
export interface Brand {
  id: string;
  slug: string;
  name: string;
  /** Asset path (`asset:brands/x.svg`) or http(s) URL, or null. */
  logoUrl: string | null;
  modelCount: number;
}

export interface BikeModel {
  id: string;
  brandId: string;
  name: string;
  cc: number;
  years: string;
  docRef: string | null;
  variants: string[];
}

export interface Assembly {
  id: string;
  slug: string;
  name: string;
  plateRange: string;
  sortOrder: number;
  /** Parts matching the supplied vehicle filter. */
  partCount: number;
}

export interface PlateCallout {
  figNo: number;
  partId: string;
  partNumber: string;
  name: string;
  price: number;
  inStock: boolean;
}

export interface Plate {
  plateNo: string;
  plateTitle: string;
  callouts: PlateCallout[];
}

export type QualityGrade = 'OEM' | 'AFTERMARKET';

export interface PartRef {
  id: string;
  slug: string;
  name: string;
}

export interface PartSummary {
  id: string;
  partNumber: string;
  name: string;
  brand: PartRef;
  category: PartRef;
  plateNo: string;
  plateTitle: string;
  figNo: number;
  qualityGrade: QualityGrade;
  mrp: number;
  price: number;
  discountPercent: number;
  stock: number;
  inStock: boolean;
  warranty: string | null;
  isSample: boolean;
  imageUrl: string | null;
}

export interface FitmentResult {
  fits: boolean;
  reason: string;
}

export interface CompatibleModel {
  modelId: string;
  modelName: string;
  brandName: string;
  years: string;
  /** Empty = all variants of the model. */
  variants: string[];
}

export interface PartDetail extends PartSummary {
  images: { url: string; altText: string | null }[];
  kitContents: string[];
  description: string | null;
  compatibleModels: CompatibleModel[];
  fitment: FitmentResult | null;
}

export type PromotionType = 'PERCENTAGE_OFF' | 'FIXED_OFF' | 'BUY_X_GET_Y' | 'FREE_SHIPPING' | 'FEATURED';

export interface Promotion {
  id: string;
  title: string;
  description: string | null;
  bannerUrl: string | null;
  type: PromotionType;
  value: number | null;
  buyQuantity: number | null;
  getQuantity: number | null;
  startsAt: string;
  endsAt: string;
}

// ── Garage ────────────────────────────────────────────────────────────────
export interface GarageBike {
  id: string;
  modelId: string;
  modelName: string;
  brandId: string;
  brandName: string;
  brandSlug: string;
  cc: number;
  years: string;
  variant: string | null;
  nickname: string | null;
  isPrimary: boolean;
  createdAt: string;
}

// ── Cart & pricing ────────────────────────────────────────────────────────
export type DeliverySpeed = 'STANDARD' | 'EXPRESS';

export interface CartItem {
  id: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  /** False when the quantity now exceeds available stock. */
  available: boolean;
  part: PartSummary;
}

export interface Cart {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
}

export interface PriceQuote {
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  deliverySpeed: DeliverySpeed;
  promoCode: string | null;
  promoDescription: string | null;
  freeShippingThreshold: number;
}

// ── Orders ────────────────────────────────────────────────────────────────
export type PaymentMethod = 'UPI' | 'CARD' | 'COD' | 'GARAGE_CREDIT';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type OrderStatus = 'PLACED' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';

export interface PaymentConfig {
  razorpay: { enabled: boolean; keyId: string | null };
  onlineMethods: PaymentMethod[];
  expiryMinutes: number;
}

/** Options for Razorpay Checkout, created by POST /orders/:id/payment. */
export interface RazorpayCheckout {
  keyId: string;
  razorpayOrderId: string;
  amount: number;
  currency: string;
  merchantName: string;
  description: string;
  orderId: string;
  orderCode: string;
  method: 'upi' | 'card';
  prefill: { name: string; contact: string };
  expiresAt: string;
}

export interface DeliveryAddress {
  fullName: string;
  mobileNumber: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderSummary {
  id: string;
  orderCode: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  total: number;
  itemCount: number;
  createdAt: string;
}

export interface OrderItem {
  id: string;
  partId: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  part: {
    partNumber: string;
    name: string;
    brandName: string;
    categoryName: string;
    qualityGrade: QualityGrade;
    mrp: number;
    warranty: string | null;
  };
}

export interface Order extends OrderSummary {
  deliverySpeed: DeliverySpeed;
  deliveryEstimate: { minDays: number; maxDays: number; note: string };
  address: DeliveryAddress;
  promoCode: string | null;
  subtotal: number;
  discount: number;
  shipping: number;
  paymentNote: string;
  /** True while the order can still be paid online (Razorpay). */
  canPay: boolean;
  /** Unpaid online orders are cancelled after this. */
  paymentExpiresAt: string | null;
  paidAt: string | null;
  items: OrderItem[];
  updatedAt: string;
}
