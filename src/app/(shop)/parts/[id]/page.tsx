import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense, cache } from 'react';
import { serverEnv } from '@/config/server-env';
import { PartDetailSkeleton, PartDetailView } from '@/features/catalog/part-detail-view';
import type { PartDetail } from '@/lib/types';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * One public-catalogue lookup per request, shared by the metadata and the page.
 * 'missing' only when the API says the part does not exist; any other failure is
 * 'unknown' so the client view can still try (and show its own retry state).
 */
const lookupPart = cache(async (id: string): Promise<PartDetail | 'missing' | 'unknown'> => {
  if (!UUID.test(id)) return 'missing';
  try {
    const response = await fetch(`${serverEnv.apiBaseUrl}/parts/${id}`, { next: { revalidate: 300 } });
    if (response.status === 404) return 'missing';
    if (!response.ok) return 'unknown';
    return (await response.json()) as PartDetail;
  } catch {
    return 'unknown';
  }
});

/** Title and description from the public catalogue, for sharing and search engines. */
export async function generateMetadata({ params }: PageProps<'/parts/[id]'>): Promise<Metadata> {
  const { id } = await params;
  const part = await lookupPart(id);
  if (part === 'missing') return { title: 'Part not found' };
  if (part === 'unknown') return { title: 'Part details' };
  const description = `${part.name} (${part.partNumber}) for ${part.brand.name}. ${part.qualityGrade === 'OEM' ? 'Genuine OEM' : 'Aftermarket'} · ${part.category.name}.`;
  return {
    title: `${part.name} · ${part.partNumber}`,
    description,
    openGraph: { title: part.name, description, images: part.imageUrl ? [part.imageUrl] : undefined },
  };
}

export default async function PartPage({ params }: PageProps<'/parts/[id]'>) {
  const { id } = await params;
  if ((await lookupPart(id)) === 'missing') notFound();
  return (
    <Suspense fallback={<PartDetailSkeleton />}>
      <PartDetailView partId={id} />
    </Suspense>
  );
}
