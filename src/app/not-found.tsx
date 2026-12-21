import Link from 'next/link';
import { Logo } from '@/components/shell/logo';
import { buttonClass } from '@/components/ui/button';

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
      <Logo />
      <p className="mt-10 font-display text-7xl font-extrabold text-brand-text">404</p>
      <h1 className="mt-2 font-display text-2xl font-extrabold">This page took a wrong turn</h1>
      <p className="mt-2 max-w-sm text-sm text-foreground-muted">The page you are looking for does not exist or has moved.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/" className={buttonClass()}>
          Go home
        </Link>
        <Link href="/catalog" className={buttonClass('outline')}>
          Browse parts
        </Link>
      </div>
    </main>
  );
}
