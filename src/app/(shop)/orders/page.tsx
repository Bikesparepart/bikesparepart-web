import type { Metadata } from 'next';
import { OrdersView } from '@/features/account/orders-view';

export const metadata: Metadata = { title: 'My orders' };

export default function OrdersPage() {
  return <OrdersView />;
}
