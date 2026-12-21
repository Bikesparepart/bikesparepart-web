import { EnvelopeSimple, Phone } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Logo } from '@/components/shell/logo';
import { AppIcon } from '@/components/ui/icon';
import { APP_NAME, SUPPORT_EMAIL, SUPPORT_PHONE_DISPLAY, supportEmailHref, supportPhoneHref, TAGLINE } from '@/lib/constants';

export function SiteFooter() {
  return (
    <footer className="mt-16 bg-inverse text-on-inverse">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1.2fr]">
        <div>
          <Logo onDark />
          <p className="mt-3 max-w-sm text-sm text-on-inverse-muted">{TAGLINE} Genuine OEM and quality aftermarket two-wheeler parts, matched to your bike.</p>
        </div>
        <div>
          <p className="eyebrow text-canary">Shop</p>
          <ul className="mt-3 grid gap-2 text-sm text-on-inverse-muted">
            <li><Link className="hover:text-white" href="/categories">Shop by assembly</Link></li>
            <li><Link className="hover:text-white" href="/catalog?quality=oem&title=Genuine+OEM+parts">Genuine OEM parts</Link></li>
            <li><Link className="hover:text-white" href="/catalog?quality=aftermarket&title=Aftermarket+parts">Aftermarket parts</Link></li>
            <li><Link className="hover:text-white" href="/wishlist">Wishlist</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-canary">Your account</p>
          <ul className="mt-3 grid gap-2 text-sm text-on-inverse-muted">
            <li><Link className="hover:text-white" href="/account">Account</Link></li>
            <li><Link className="hover:text-white" href="/orders">Order history</Link></li>
            <li><Link className="hover:text-white" href="/garage">My garage</Link></li>
            <li><Link className="hover:text-white" href="/settings">Settings</Link></li>
          </ul>
        </div>
        <div>
          <p className="eyebrow text-canary">Help &amp; support</p>
          <ul className="mt-3 grid gap-2.5 text-sm text-on-inverse-muted">
            <li>
              <a className="inline-flex items-center gap-2 hover:text-white" href={supportPhoneHref}>
                <AppIcon icon={Phone} className="size-4 text-canary" />
                {SUPPORT_PHONE_DISPLAY}
              </a>
            </li>
            <li>
              <a className="inline-flex items-center gap-2 break-all hover:text-white" href={supportEmailHref()}>
                <AppIcon icon={EnvelopeSimple} className="size-4 shrink-0 text-canary" />
                {SUPPORT_EMAIL}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-5 text-xs text-on-inverse-muted sm:px-6">
          © {new Date().getFullYear()} {APP_NAME}. Listings marked SAMPLE are illustrative: verify part numbers, fitment and prices against the manufacturer catalogue
          before purchase. Brand badges and diagrams are original placeholders, not manufacturer artwork.
        </p>
      </div>
    </footer>
  );
}
