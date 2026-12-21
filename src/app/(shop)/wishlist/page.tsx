import type { Metadata } from 'next';
import { WishlistView } from '@/features/cart/wishlist-view';

export const metadata: Metadata = { title: 'Wishlist' };

export default function WishlistPage() {
  return <WishlistView />;
}
