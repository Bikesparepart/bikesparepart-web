'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useSession } from '@/hooks/use-session';
import { api, errorMessage } from '@/lib/api';
import type { GarageBike } from '@/lib/types';

const KEY = ['garage'] as const;

export interface NewGarageBike {
  modelId: string;
  variant?: string;
  nickname?: string;
  isPrimary?: boolean;
}

/** Saved motorcycles of the signed-in customer. */
export function useGarage() {
  const { status } = useSession();
  return useQuery({ queryKey: KEY, queryFn: () => api.get<GarageBike[]>('garage'), enabled: status === 'authenticated' });
}

export function useGarageActions() {
  const queryClient = useQueryClient();
  const invalidate = () => queryClient.invalidateQueries({ queryKey: KEY });

  const add = useMutation({
    mutationFn: (bike: NewGarageBike) => api.post<GarageBike>('garage', bike),
    onSuccess: (bike) => {
      toast.success(`${bike.nickname ?? `${bike.brandName} ${bike.modelName}`} added to your garage`);
      return invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const makePrimary = useMutation({
    mutationFn: (id: string) => api.patch<GarageBike>(`garage/${id}/primary`),
    onSuccess: () => {
      toast.success('Primary bike updated');
      return invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`garage/${id}`),
    onSuccess: () => {
      toast.success('Bike removed from your garage');
      return invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return { add, makePrimary, remove, busy: add.isPending || makePrimary.isPending || remove.isPending };
}

export function bikeTitle(bike: GarageBike): string {
  return `${bike.brandName} ${bike.modelName}`;
}
