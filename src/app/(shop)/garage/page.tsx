import type { Metadata } from 'next';
import { Suspense } from 'react';
import { GarageView } from '@/features/account/garage-view';

export const metadata: Metadata = { title: 'My garage' };

export default function GaragePage() {
  return (
    <Suspense>
      <GarageView />
    </Suspense>
  );
}
