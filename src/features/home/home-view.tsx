'use client';

import { Copy, LockKey, MagnifyingGlass, Motorcycle, SealCheck, Tag, Truck, Wrench } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { toast } from 'sonner';
import { HeroBackdrop } from '@/components/brand/hero-backdrop';
import { AssemblyGrid } from '@/components/catalog/assembly-grid';
import { BrandBadge } from '@/components/catalog/brand-badge';
import { CatalogueLink } from '@/components/catalog/catalogue-link';
import { PartRail } from '@/components/catalog/part-rail';
import { VehiclePickerTrigger } from '@/components/catalog/vehicle-picker';
import { SearchBox } from '@/components/shell/search-box';
import { buttonClass } from '@/components/ui/button';
import { Card, IconTile, SectionHeader } from '@/components/ui/feedback';
import { AppIcon, type IconComponent } from '@/components/ui/icon';
import { useAssemblies, usePartsPreview, usePromotions } from '@/hooks/use-catalog';
import { useSession } from '@/hooks/use-session';
import { useVehicle } from '@/hooks/use-vehicle';
import { catalogHref } from '@/lib/catalog';
import { DEMO_PROMO_CODE } from '@/lib/constants';
import { firstName, formatCc, formatCurrency } from '@/lib/format';
import { useStore } from '@/lib/persistent-store';
import { recentlyViewedStore } from '@/lib/stores';
import type { Promotion } from '@/lib/types';
import { cn } from '@/lib/utils';

export function HomeView() {
  const vehicle = useVehicle();
  const assemblies = useAssemblies(vehicle.filter);
  const featured = usePartsPreview({ vehicle: vehicle.filter, search: '', sort: 'newest' });
  const recent = useStore(recentlyViewedStore);
  const model = vehicle.selected.model;

  return (
    <>
      <Hero />
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative z-10 -mt-14 grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <MyBikeCard />
          <div className="grid grid-cols-2 gap-3">
            <ShortcutTile
              href={catalogHref({ vehicle: vehicle.filter, quality: 'oem', title: 'Genuine OEM parts' })}
              icon={SealCheck}
              title="Genuine OEM"
              subtitle="Manufacturer parts"
              emphasised
            />
            <ShortcutTile
              href={catalogHref({ vehicle: vehicle.filter, quality: 'aftermarket', title: 'Aftermarket parts' })}
              icon={Wrench}
              title="Aftermarket"
              subtitle="Quality alternatives"
            />
          </div>
        </div>

        <section className="mt-12">
          <SectionHeader
            eyebrow="Browse"
            title="Shop by assembly"
            action={
              <Link href="/categories" className={buttonClass('link')}>
                All categories
              </Link>
            }
          />
          <AssemblyGrid
            className="mt-4"
            assemblies={assemblies.data ?? []}
            isLoading={assemblies.isLoading}
            hrefFor={(a) => catalogHref({ vehicle: vehicle.filter, categoryId: a.id, title: a.name })}
          />
          {assemblies.isError ? <p className="mt-3 text-sm text-danger">Could not load categories. Refresh the page to try again.</p> : null}
        </section>

        <PromoStrip />
        <LivePromotions />

        <PartRail
          eyebrow={model ? `For your ${model.name}` : 'Just in'}
          title={model ? 'Parts that fit' : 'New arrivals'}
          parts={featured.data?.data ?? []}
          isLoading={featured.isLoading}
          emptyMessage={featured.isError ? 'Could not load parts. Refresh the page to try again.' : null}
          vehicle={vehicle.filter}
          action={
            <Link href={catalogHref({ vehicle: vehicle.filter, sort: 'newest', title: model ? `Parts for ${model.name}` : 'New arrivals' })} className={buttonClass('link')}>
              View all
            </Link>
          }
        />
        <PartRail eyebrow="Pick up where you left off" title="Recently viewed" parts={recent} vehicle={vehicle.filter} />

        <TrustStrip />
      </div>
    </>
  );
}

function Hero() {
  const { user } = useSession();
  return (
    <section className="brand-glow relative isolate overflow-hidden bg-header text-on-header">
      <HeroBackdrop />
      <div className="relative mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6 sm:pt-12 lg:pt-16 lg:pb-32">
        <p className="font-medium text-on-header-muted">{user ? `Hi, ${firstName(user.fullName)}` : 'Welcome'}</p>
        <h1 className="mt-1 font-display text-3xl leading-tight font-extrabold sm:text-5xl">
          Find the perfect part
          <br />
          <span className="text-canary">for your ride.</span>
        </h1>
        <p className="mt-3 max-w-xl text-sm text-on-header-muted sm:text-base">Genuine OEM and quality aftermarket parts, matched to your bike by brand, model and variant.</p>
        <SearchBox className="mt-6 max-w-xl" />
      </div>
    </section>
  );
}

function MyBikeCard() {
  const vehicle = useVehicle();
  const { selected } = vehicle;
  return (
    <VehiclePickerTrigger>
      {(open) => (
        <Card className="shadow-raised">
          <button type="button" onClick={open} className="flex w-full items-center gap-4 rounded-xl text-left">
            {selected.brand ? (
              <span className="rounded-full bg-muted p-1">
                <BrandBadge name={selected.brand.name} logoUrl={selected.brand.logoUrl} />
              </span>
            ) : (
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-brand-tint text-brand-text">
                <AppIcon icon={Motorcycle} className="size-7" />
              </span>
            )}
            <span className="min-w-0 flex-1">
              <span className="eyebrow block text-brand-text">My bike</span>
              <span className="mt-0.5 block truncate text-lg font-bold">{vehicle.title ?? 'Select your bike'}</span>
              <span className="block truncate text-sm text-foreground-muted">
                {selected.model ? `${selected.variant ?? 'All variants'} · ${formatCc(selected.model.cc)}` : 'Choose brand and model for an exact fit'}
              </span>
            </span>
            <span className="rounded-lg bg-brand-tint px-3 py-2 text-sm font-bold text-brand-text">{selected.brand ? 'Change' : 'Select'}</span>
          </button>
          {selected.model ? (
            <Link href={catalogHref({ vehicle: vehicle.filter, title: selected.model.name })} className={buttonClass('primary', 'md', 'mt-4 w-full')}>
              <AppIcon icon={MagnifyingGlass} className="size-5" /> Shop parts for {selected.model.name}
            </Link>
          ) : null}
          {selected.model ? <CatalogueLink modelId={selected.model.id} size="md" className="mt-2 w-full" label="Browse exploded-view diagrams" /> : null}
        </Card>
      )}
    </VehiclePickerTrigger>
  );
}

function ShortcutTile({ href, icon, title, subtitle, emphasised = false }: { href: string; icon: IconComponent; title: string; subtitle: string; emphasised?: boolean }) {
  return (
    <Link href={href} className="flex flex-col rounded-2xl border border-border bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand/60">
      <IconTile icon={icon} tone={emphasised ? 'solid' : 'neutral'} />
      <span className="mt-3 text-sm font-bold">{title}</span>
      <span className="text-xs text-foreground-muted">{subtitle}</span>
    </Link>
  );
}

/** Classic-black offer strip, as in the app. The server validates the code at checkout. */
function PromoStrip() {
  return (
    <section className="mt-12 flex flex-wrap items-center gap-4 rounded-3xl bg-inverse brand-glow p-5 text-on-inverse sm:p-7">
      <span className="grid size-12 place-items-center rounded-2xl bg-white/10 text-canary">
        <AppIcon icon={Tag} className="size-7" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="eyebrow text-canary">Limited offer</p>
        <p className="font-display text-xl font-extrabold sm:text-2xl">10% off your order</p>
        <p className="text-sm text-on-inverse-muted">Free standard delivery above {formatCurrency(999)}</p>
      </div>
      <button
        type="button"
        onClick={() => {
          void navigator.clipboard?.writeText(DEMO_PROMO_CODE).then(
            () => toast.success(`Code ${DEMO_PROMO_CODE} copied`),
            () => toast.info(`Use code ${DEMO_PROMO_CODE} in your cart`),
          );
        }}
        aria-label={`Copy promo code ${DEMO_PROMO_CODE}`}
        className="flex items-center gap-3 rounded-xl bg-canary px-4 py-2.5 text-left text-ink transition hover:brightness-105"
      >
        <span>
          <span className="block font-display text-lg font-extrabold tracking-widest">{DEMO_PROMO_CODE}</span>
          <span className="block text-[0.6875rem] opacity-70">Click to copy</span>
        </span>
        <AppIcon icon={Copy} className="size-5 opacity-70" />
      </button>
    </section>
  );
}

function promotionLine(p: Promotion): string | null {
  switch (p.type) {
    case 'PERCENTAGE_OFF':
      return p.value ? `${p.value}% off` : null;
    case 'FIXED_OFF':
      return p.value ? `${formatCurrency(p.value)} off` : null;
    case 'BUY_X_GET_Y':
      return p.buyQuantity && p.getQuantity ? `Buy ${p.buyQuantity}, get ${p.getQuantity}` : null;
    case 'FREE_SHIPPING':
      return 'Free shipping';
    default:
      return null;
  }
}

/** Live website campaigns managed in the admin portal (banner image, or a styled card). */
function LivePromotions() {
  const promotions = usePromotions();
  const items = promotions.data ?? [];
  if (items.length === 0) return null;
  return (
    <section className="mt-12">
      <SectionHeader eyebrow="Offers" title="Current promotions" />
      <ul className="scrollbar-none -mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {items.map((p, index) => {
          const line = promotionLine(p);
          return (
            <li key={p.id} className="w-[82vw] max-w-sm shrink-0 snap-start sm:w-auto sm:max-w-none">
              {p.bannerUrl ? (
                <figure className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
                  <img src={p.bannerUrl} alt={p.title} className="aspect-[2/1] w-full object-cover" loading="lazy" />
                  <figcaption className="p-4">
                    <p className="font-bold">{p.title}</p>
                    {p.description ? <p className="mt-0.5 line-clamp-2 text-sm text-foreground-muted">{p.description}</p> : null}
                  </figcaption>
                </figure>
              ) : (
                <div className={cn('flex h-full flex-col rounded-2xl p-5', index % 2 === 0 ? 'bg-ink text-white' : 'bg-brand text-ink')}>
                  {line ? <p className="font-display text-2xl font-extrabold">{line}</p> : null}
                  <p className="mt-1 font-bold">{p.title}</p>
                  {p.description ? <p className="mt-1 line-clamp-3 text-sm opacity-80">{p.description}</p> : null}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TrustStrip() {
  const items: [IconComponent, string, string][] = [
    [SealCheck, 'Exact fit', 'Matched to your bike'],
    [Truck, 'Fast delivery', 'Same-day express where available'],
    [LockKey, 'Secure', 'Server-priced checkout'],
  ];
  return (
    <section className="mt-12 grid gap-3 rounded-3xl border border-border bg-surface p-5 shadow-card sm:grid-cols-3">
      {items.map(([icon, title, subtitle]) => (
        <div key={title} className="flex items-center gap-3">
          <IconTile icon={icon} />
          <div>
            <p className="text-sm font-bold">{title}</p>
            <p className="text-xs text-foreground-muted">{subtitle}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
