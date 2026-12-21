import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrderDetailView } from '@/features/account/order-detail-view';

export const metadata: Metadata = { title: 'Order details' };

export default async function OrderPage({ params }: PageProps<'/orders/[id]'>) {
  const { id } = await params;
  return (
    <Suspense>
      <OrderDetailView orderId={id} />
    </Suspense>
  );
}
