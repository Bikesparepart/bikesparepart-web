'use client';

import { AssemblyGrid } from '@/components/catalog/assembly-grid';
import { VehicleBar } from '@/components/catalog/vehicle-picker';
import { BrandStrip, ModelVariantSelect } from '@/components/catalog/vehicle-selectors';
import { PageContainer, PageTitle } from '@/components/shell/page-container';
import { Card, ErrorState } from '@/components/ui/feedback';
import { useAssemblies } from '@/hooks/use-catalog';
import { useVehicle } from '@/hooks/use-vehicle';
import { catalogHref } from '@/lib/catalog';

/** Pick a bike, then an assembly; part counts follow the selected bike. */
export function CategoriesView() {
  const vehicle = useVehicle();
  const assemblies = useAssemblies(vehicle.filter);
  const { selected } = vehicle;
  return (
    <PageContainer>
      <PageTitle eyebrow="Browse" title="Shop by assembly" description="Choose your bike for an exact fit, then pick an assembly to see its parts and diagram plates." />
      <Card>
        <p className="eyebrow mb-2 text-foreground-muted">Brand</p>
        <BrandStrip selectedId={selected.brand?.id} onSelect={vehicle.selectBrand} />
        <ModelVariantSelect
          className="mt-4"
          brandId={selected.brand?.id}
          modelId={selected.model?.id}
          variant={selected.variant}
          onModel={vehicle.selectModel}
          onVariant={vehicle.selectVariant}
        />
      </Card>
      <VehicleBar className="mt-4" />
      {assemblies.isError && !assemblies.data ? (
        <ErrorState message="Could not load categories." onRetry={() => void assemblies.refetch()} />
      ) : (
        <AssemblyGrid
          className="mt-6"
          assemblies={assemblies.data ?? []}
          isLoading={assemblies.isLoading}
          hrefFor={(a) => catalogHref({ vehicle: vehicle.filter, categoryId: a.id, title: a.name })}
        />
      )}
    </PageContainer>
  );
}
