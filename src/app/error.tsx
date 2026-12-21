'use client';

import Link from 'next/link';
import { Button, buttonClass } from '@/components/ui/button';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-[70dvh] flex-col items-center justify-center px-6 text-center">
      <h1 className="font-display text-2xl font-extrabold">Something went wrong</h1>
      <p className="mt-2 max-w-sm text-sm text-foreground-muted">An unexpected error occurred while showing this page. Try again, or go back to the home page.</p>
      <div className="mt-6 flex gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className={buttonClass('outline')}>
          Go home
        </Link>
      </div>
    </main>
  );
}
