import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';
import { serverEnv } from '@/config/server-env';
import { PlateSkeleton, PlateView } from '@/features/catalogue/plate-view';
import type { PlateDetail } from '@/lib/types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 'missing' only when the API says the plate is not published; other failures let the client retry. */
const lookupPlate = cache(async (id: string): Promise<PlateDetail | 'missing' | 'unknown'> => {
  if (!UUID.test(id)) return 'missing';
  try {
    const response = await fetch(`${serverEnv.apiBaseUrl}/catalogue/plates/${id}`, { next: { revalidate: 120 } });
    if (response.status === 404) return 'missing';
    if (!response.ok) return 'unknown';
    return (await response.json()) as PlateDetail;
  } catch {
    return 'unknown';
  }
});

export async function generateMetadata({ params }: PageProps<'/catalogue/plates/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const plate = await lookupPlate(id);
  if (plate === 'missing') return { title: 'Plate not found' };
  if (plate === 'unknown') return { title: 'Catalogue plate' };
  const bike = `${plate.model.brand.name} ${plate.model.name}`;
  return {
    title: `${plate.title} · ${bike} · Plate ${plate.plateNo}`,
    description: `Exploded view of the ${plate.title.toLowerCase()} for the ${bike} with ${plate.rows.length} part numbers.`,
    openGraph: { images: plate.thumbUrl ? [plate.thumbUrl] : undefined },
  };
}

export default async function PlatePage({ params }: PageProps<'/catalogue/plates/[id]'>) {
  const { id } = await params;
  if ((await lookupPlate(id)) === 'missing') notFound();
  return (
    <Suspense fallback={<PlateSkeleton />}>
      <PlateView plateId={id} />
    </Suspense>
  );
}
