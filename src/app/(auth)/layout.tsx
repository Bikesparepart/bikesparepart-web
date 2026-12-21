import { CheckCircle } from '@phosphor-icons/react/ssr';
import Link from 'next/link';
import { Logo } from '@/components/shell/logo';
import { AppIcon } from '@/components/ui/icon';
import { TAGLINE } from '@/lib/constants';

const POINTS = ['Parts matched to your bike, variant by variant', 'Save your bikes and check out faster', 'Track every order from placed to delivered'];

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="brand-glow relative hidden overflow-hidden bg-header p-10 text-on-header lg:flex lg:flex-col">
        <Logo onDark />
        <div className="my-auto max-w-md">
          <h1 className="font-display text-4xl leading-tight font-extrabold">
            Genuine parts.
            <br />
            <span className="text-canary">Perfect fit.</span>
          </h1>
          <ul className="mt-8 grid gap-3">
            {POINTS.map((point) => (
              <li key={point} className="flex items-center gap-3 text-on-header-muted">
                <AppIcon icon={CheckCircle} weight="fill" className="size-5 text-canary" /> {point}
              </li>
            ))}
          </ul>
        </div>
        <img src="/logos/bikesparepart_mark_dark.svg" alt="" className="pointer-events-none absolute -right-24 -bottom-16 w-[28rem] opacity-[0.07]" />
        <p className="text-sm text-on-header-muted">{TAGLINE}</p>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between lg:hidden">
          <Logo />
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">{children}</div>
        <p className="text-center text-xs text-foreground-muted">
          <Link href="/" className="font-semibold hover:text-foreground">
            ← Continue browsing without an account
          </Link>
        </p>
      </main>
    </div>
  );
}
