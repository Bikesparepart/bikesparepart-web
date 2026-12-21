'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback } from 'react';
import { toast } from 'sonner';
import { useSession } from '@/hooks/use-session';
import { api, ApiError, errorMessage } from '@/lib/api';
import { useStore } from '@/lib/persistent-store';
import { checkoutStore } from '@/lib/stores';
import type { Cart, DeliverySpeed, PriceQuote } from '@/lib/types';

export const CART_KEY = ['cart'] as const;
const EMPTY_CART: Cart = { items: [], itemCount: 0, subtotal: 0 };

/**
 * Server-backed cart. Totals (discount, shipping, total) always come from
 * the server quote endpoint; the website never computes prices itself.
 */
export function useCart() {
  const { status } = useSession();
  const query = useQuery({ queryKey: CART_KEY, queryFn: () => api.get<Cart>('cart'), enabled: status === 'authenticated' });
  const cart = query.data ?? EMPTY_CART;
  return {
    ...query,
    cart,
    isEmpty: cart.items.length === 0,
    allAvailable: cart.items.every((item) => item.available),
  };
}

export interface QuoteResult {
  quote: PriceQuote;
  /** Set when the saved promo code stopped being valid and was dropped. */
  droppedPromo: { code: string; message: string } | null;
}

/**
 * Re-prices the cart with the saved promo and delivery speed. If the promo
 * is no longer valid, it is dropped and the cart re-priced without it.
 */
export function useCartQuote(cart: Cart) {
  const prefs = useStore(checkoutStore);
  // Any change to the cart's lines must fetch a fresh quote.
  const signature = cart.items.map((item) => `${item.id}:${item.quantity}:${item.unitPrice}`).join('|');
  const query = useQuery({
    queryKey: ['cart', 'quote', prefs.deliverySpeed, prefs.promoCode, signature],
    enabled: cart.items.length > 0,
    queryFn: async (): Promise<QuoteResult> => {
      try {
        const quote = await api.post<PriceQuote>('cart/quote', { deliverySpeed: prefs.deliverySpeed, promoCode: prefs.promoCode ?? undefined });
        return { quote, droppedPromo: null };
      } catch (error) {
        if (error instanceof ApiError && error.status === 400 && prefs.promoCode) {
          const code = prefs.promoCode;
          checkoutStore.set((current) => ({ ...current, promoCode: null }));
          const quote = await api.post<PriceQuote>('cart/quote', { deliverySpeed: prefs.deliverySpeed });
          return { quote, droppedPromo: { code, message: errorMessage(error) } };
        }
        throw error;
      }
    },
    staleTime: 30_000,
  });
  return { ...query, prefs };
}

export function setDeliverySpeed(speed: DeliverySpeed) {
  checkoutStore.set((current) => ({ ...current, deliverySpeed: speed }));
}

/** Validates a promo code with the server before saving it. */
export async function applyPromoCode(raw: string, deliverySpeed: DeliverySpeed): Promise<PriceQuote> {
  const code = raw.trim().toUpperCase();
  const quote = await api.post<PriceQuote>('cart/quote', { deliverySpeed, promoCode: code });
  checkoutStore.set((current) => ({ ...current, promoCode: quote.promoCode ?? code }));
  return quote;
}

export function removePromoCode() {
  checkoutStore.set((current) => ({ ...current, promoCode: null }));
}

/** Add / update / remove lines. Guests are sent to log in first. */
export function useCartActions() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const { status, requireLogin } = useSession();

  const onCart = (cart: Cart) => {
    queryClient.setQueryData(CART_KEY, cart);
    return queryClient.invalidateQueries({ queryKey: ['cart', 'quote'] });
  };

  const addMutation = useMutation({
    mutationFn: (v: { partId: string; quantity: number; buyNow?: boolean; name?: string }) => api.post<Cart>('cart', { partId: v.partId, quantity: v.quantity }),
    onSuccess: async (cart, v) => {
      await onCart(cart);
      if (v.buyNow) {
        router.push('/checkout');
        return;
      }
      toast.success(v.name ? `${v.name} added to cart` : 'Added to cart', { action: { label: 'View cart', onClick: () => router.push('/cart') } });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const update = useMutation({
    mutationFn: (v: { itemId: string; quantity: number }) => api.patch<Cart>(`cart/${v.itemId}`, { quantity: v.quantity }),
    onSuccess: onCart,
    onError: (error) => {
      toast.error(errorMessage(error));
      return queryClient.invalidateQueries({ queryKey: CART_KEY });
    },
  });

  const remove = useMutation({
    mutationFn: (itemId: string) => api.delete<Cart>(`cart/${itemId}`),
    onSuccess: async (cart) => {
      await onCart(cart);
      toast.success('Item removed');
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const add = useCallback(
    (partId: string, options: { quantity?: number; buyNow?: boolean; name?: string } = {}) => {
      if (status !== 'authenticated') {
        requireLogin(options.buyNow ? 'Log in to buy this part' : 'Log in to add parts to your cart');
        return;
      }
      addMutation.mutate({ partId, quantity: options.quantity ?? 1, buyNow: options.buyNow, name: options.name });
    },
    [addMutation, requireLogin, status],
  );

  return {
    add,
    adding: addMutation.isPending,
    addingPartId: addMutation.isPending ? addMutation.variables?.partId : undefined,
    update,
    remove,
    busy: addMutation.isPending || update.isPending || remove.isPending,
  };
}
