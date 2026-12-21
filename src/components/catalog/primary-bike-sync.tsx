'use client';

import { useEffect, useRef } from 'react';
import { useGarage } from '@/hooks/use-garage';
import { useVehicle } from '@/hooks/use-vehicle';

/**
 * Pre-selects the customer's primary garage bike once, when no bike is
 * selected yet on this device (as the app's home screen does).
 */
export function PrimaryBikeSync() {
  const garage = useGarage();
  const { selected, applyBike } = useVehicle();
  const done = useRef(false);
  const primary = garage.data?.find((bike) => bike.isPrimary);

  useEffect(() => {
    if (done.current || !primary) return;
    done.current = true;
    if (!selected.brand) void applyBike(primary);
  }, [applyBike, primary, selected.brand]);

  return null;
}
