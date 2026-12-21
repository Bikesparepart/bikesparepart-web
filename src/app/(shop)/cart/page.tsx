import type { Metadata } from 'next';
import { CartView } from '@/features/cart/cart-view';

export const metadata: Metadata = { title: 'My cart' };

export default function CartPage() {
  return <CartView />;
}
