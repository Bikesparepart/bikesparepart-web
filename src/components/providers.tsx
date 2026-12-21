'use client';

import { MutationCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ThemeProvider } from 'next-themes';
import { useState, type ReactNode } from 'react';
import { toast, Toaster } from 'sonner';
import { SessionProvider } from '@/hooks/use-session';
import { ApiError, errorMessage } from '@/lib/api';

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (count, error) => !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 2,
          },
        },
        mutationCache: new MutationCache({
          // Mutations without their own onError still tell the customer what failed.
          onError: (error, _vars, _ctx, mutation) => {
            if (!mutation.options.onError) toast.error(errorMessage(error));
          },
        }),
      }),
  );
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={client}>
        <SessionProvider>{children}</SessionProvider>
        <Toaster position="top-center" richColors closeButton theme="system" />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
