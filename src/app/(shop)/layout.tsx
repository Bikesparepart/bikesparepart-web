import { PrimaryBikeSync } from '@/components/catalog/primary-bike-sync';
import { MobileNav } from '@/components/shell/mobile-nav';
import { SiteFooter } from '@/components/shell/site-footer';
import { SiteHeader } from '@/components/shell/site-header';

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:font-bold focus:text-on-brand">
        Skip to content
      </a>
      <SiteHeader />
      <PrimaryBikeSync />
      <main id="main" className="min-h-[60vh] pb-24 sm:pb-0">
        {children}
      </main>
      <div className="pb-[4.5rem] sm:pb-0">
        <SiteFooter />
      </div>
      <MobileNav />
    </>
  );
}
