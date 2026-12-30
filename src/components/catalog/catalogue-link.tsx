'use client';

import { TreeStructure } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { buttonClass, type ButtonSize, type ButtonVariant } from '@/components/ui/button';
import { AppIcon } from '@/components/ui/icon';
import { useModelCatalogue } from '@/hooks/use-catalog';
import { catalogueHref } from '@/lib/catalog';

/** "Exploded views" link for a bike; renders nothing until its catalogue is known to be published. */
export function CatalogueLink({
  modelId,
  variant = 'outline',
  size = 'sm',
  className,
  label = 'Exploded views',
}: {
  modelId: string | undefined;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  label?: string;
}) {
  const catalogue = useModelCatalogue(modelId);
  if (!modelId || !catalogue.data?.document) return null;
  return (
    <Link href={catalogueHref(modelId)} className={buttonClass(variant, size, className)}>
      <AppIcon icon={TreeStructure} className="size-4" /> {label}
    </Link>
  );
}
