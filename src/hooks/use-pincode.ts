'use client';

import { useQuery } from '@tanstack/react-query';
import { api, isStatus } from '@/lib/api';

/** City (district), state and post-office localities of an Indian PIN code. */
export interface PincodeLookup {
  pincode: string;
  city: string;
  state: string;
  areas: string[];
}

const VALID_PIN = /^[1-9]\d{5}$/;

/**
 * Looks a PIN code up once it has 6 valid digits (via the API, which asks
 * India Post). `notFound` is set for PIN codes the directory does not know;
 * other failures leave the address to be typed by hand.
 */
export function usePincodeLookup(pincode: string) {
  const pin = VALID_PIN.test(pincode) ? pincode : null;
  const query = useQuery({
    queryKey: ['locations', 'pincode', pin],
    queryFn: () => api.get<PincodeLookup>(`locations/pincodes/${pin}`),
    enabled: pin !== null,
    staleTime: Infinity,
    gcTime: 60 * 60_000,
    retry: false,
  });
  return {
    pin,
    data: pin ? query.data : undefined,
    isLoading: pin !== null && query.isFetching,
    notFound: pin !== null && query.isError && isStatus(query.error, 404),
    failed: pin !== null && query.isError && !isStatus(query.error, 404),
  };
}
