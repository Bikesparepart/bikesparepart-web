'use client';

import { MAX_RECENTLY_VIEWED, MAX_WISHLIST } from '@/lib/constants';
import { createPersistentStore, isRecord } from '@/lib/persistent-store';
import type { BikeModel, Brand, DeliverySpeed, PartSummary } from '@/lib/types';

// ── Selected bike ───────────────────────────────────────────────────────
export interface SelectedVehicle {
  brand: Pick<Brand, 'id' | 'slug' | 'name' | 'logoUrl'> | null;
  model: Pick<BikeModel, 'id' | 'brandId' | 'name' | 'cc' | 'years' | 'variants'> | null;
  variant: string | null;
}

export const EMPTY_VEHICLE: SelectedVehicle = { brand: null, model: null, variant: null };

function validateVehicle(value: unknown): SelectedVehicle | null {
  if (!isRecord(value)) return null;
  const brand = isRecord(value.brand) && typeof value.brand.id === 'string' && typeof value.brand.name === 'string' ? (value.brand as SelectedVehicle['brand']) : null;
  const model =
    brand && isRecord(value.model) && typeof value.model.id === 'string' && Array.isArray(value.model.variants) && value.model.brandId === brand.id
      ? (value.model as SelectedVehicle['model'])
      : null;
  const variant = model && typeof value.variant === 'string' && model.variants.includes(value.variant) ? value.variant : null;
  return { brand, model, variant };
}

/** The bike the customer is shopping for (device-local, like the app's selector). */
export const vehicleStore = createPersistentStore<SelectedVehicle>('msp.vehicle', EMPTY_VEHICLE, validateVehicle);

// ── Saved parts ─────────────────────────────────────────────────────────
function validateParts(max: number) {
  return (value: unknown): PartSummary[] | null => {
    if (!Array.isArray(value)) return null;
    // Cached shapes from an older version are discarded, not trusted.
    return value
      .filter((p): p is PartSummary => isRecord(p) && typeof p.id === 'string' && typeof p.name === 'string' && isRecord(p.category) && isRecord(p.brand) && typeof p.price === 'number')
      .slice(0, max);
  };
}

export const wishlistStore = createPersistentStore<PartSummary[]>('msp.wishlist', [], validateParts(MAX_WISHLIST));
export const recentlyViewedStore = createPersistentStore<PartSummary[]>('msp.recent', [], validateParts(MAX_RECENTLY_VIEWED));

export function toggleWishlist(part: PartSummary): boolean {
  let added = false;
  wishlistStore.set((current) => {
    if (current.some((p) => p.id === part.id)) return current.filter((p) => p.id !== part.id);
    added = true;
    return [part, ...current].slice(0, MAX_WISHLIST);
  });
  return added;
}

export function recordRecentlyViewed(part: PartSummary): void {
  recentlyViewedStore.set((current) => [part, ...current.filter((p) => p.id !== part.id)].slice(0, MAX_RECENTLY_VIEWED));
}

// ── Checkout choices ────────────────────────────────────────────────────
/** Delivery speed and promo code are shared by the cart and checkout pages. */
export interface CheckoutPrefs {
  deliverySpeed: DeliverySpeed;
  promoCode: string | null;
}

export const DEFAULT_CHECKOUT: CheckoutPrefs = { deliverySpeed: 'STANDARD', promoCode: null };

export const checkoutStore = createPersistentStore<CheckoutPrefs>('msp.checkout', DEFAULT_CHECKOUT, (value) => {
  if (!isRecord(value)) return null;
  return {
    deliverySpeed: value.deliverySpeed === 'EXPRESS' ? 'EXPRESS' : 'STANDARD',
    promoCode: typeof value.promoCode === 'string' && value.promoCode.length <= 20 ? value.promoCode : null,
  };
});

/** Personal, device-local data cleared on log-out (the selected bike is kept). */
export function clearPersonalStores(): void {
  wishlistStore.reset();
  recentlyViewedStore.reset();
  checkoutStore.reset();
}
