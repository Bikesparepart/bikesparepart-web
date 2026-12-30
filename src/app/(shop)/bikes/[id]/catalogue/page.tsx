import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache, Suspense } from 'react';
import { serverEnv } from '@/config/server-env';
import { ModelCatalogueSkeleton, ModelCatalogueView } from '@/features/catalogue/model-catalogue-view';
import type { ModelCatalogue } from '@/lib/types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 'missing' only when the API says the bike does not exist; other failures let the client retry. */
const lookupCatalogue = cache(async (id: string): Promise<ModelCatalogue | 'missing' | 'unknown'> => {
  if (!UUID.test(id)) return 'missing';
  try {
    const response = await fetch(`${serverEnv.apiBaseUrl}/models/${id}/catalogue`, { next: { revalidate: 300 } });
    if (response.status === 404) return 'missing';
    if (!response.ok) return 'unknown';
    return (await response.json()) as ModelCatalogue;
  } catch {
    return 'unknown';
  }
});

export async function generateMetadata({ params }: PageProps<'/bikes/[id]/catalogue'>): Promise<Metadata> {
  const { id } = await params;
  const catalogue = await lookupCatalogue(id);
  if (catalogue === 'missing') return { title: 'Bike not found' };
  if (catalogue === 'unknown') return { title: 'Parts catalogue' };
  const bike = `${catalogue.model.brand.name} ${catalogue.model.name}`;
  return {
    title: `${bike} parts catalogue`,
    description: `Exploded-view diagrams and part numbers for the ${bike}: ${catalogue.plates.length} plates covering engine, frame, electricals and more.`,
  };
}

export default async function ModelCataloguePage({ params }: PageProps<'/bikes/[id]/catalogue'>) {
  const { id } = await params;
  if ((await lookupCatalogue(id)) === 'missing') notFound();
  return (
    <Suspense fallback={<ModelCatalogueSkeleton />}>
      <ModelCatalogueView modelId={id} />
    </Suspense>
  );
}
