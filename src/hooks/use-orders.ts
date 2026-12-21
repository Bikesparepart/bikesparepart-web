'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useSession } from '@/hooks/use-session';
import { api } from '@/lib/api';
import { PAGE_SIZE } from '@/lib/constants';
import type { Order, OrderSummary, Paginated } from '@/lib/types';

export function useOrders() {
  const { status } = useSession();
  return useInfiniteQuery({
    queryKey: ['orders', 'list'],
    queryFn: ({ pageParam }) => api.get<Paginated<OrderSummary>>('orders', { page: pageParam, limit: PAGE_SIZE }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    enabled: status === 'authenticated',
  });
}

export function useOrder(id: string) {
  const { status } = useSession();
  return useQuery({ queryKey: ['orders', 'detail', id], queryFn: () => api.get<Order>(`orders/${id}`), enabled: status === 'authenticated' });
}
