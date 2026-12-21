'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from 'react';
import { toast } from 'sonner';
import { authPost, onSessionExpired, request } from '@/lib/api';
import { isProtectedPath } from '@/lib/constants';
import { clearPersonalStores } from '@/lib/stores';
import type { UserProfile } from '@/lib/types';

export const SESSION_KEY = ['session'] as const;
/** Query keys that hold the signed-in customer's data. */
export const USER_DATA_KEYS = [['cart'], ['garage'], ['orders']] as const;

type SessionStatus = 'loading' | 'authenticated' | 'guest';

interface SessionValue {
  user: UserProfile | null;
  status: SessionStatus;
  /** Stores the user returned by login or sign-up. */
  signedIn: (user: UserProfile) => void;
  signOut: () => Promise<void>;
  /** Sends a guest to the login page, returning to `next` (default: the current page). */
  requireLogin: (message?: string, next?: string) => void;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();

  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: () => request<{ user: UserProfile | null }>('/api/auth/session', {}, false),
    staleTime: 5 * 60_000,
    retry: 1,
  });

  const clearUserData = useCallback(() => {
    for (const key of USER_DATA_KEYS) queryClient.removeQueries({ queryKey: key });
  }, [queryClient]);

  // A protected request could not renew the session: sign out locally.
  useEffect(
    () =>
      onSessionExpired(() => {
        queryClient.setQueryData(SESSION_KEY, { user: null });
        clearUserData();
        toast.error('Your session has expired. Please log in again.');
        const current = window.location.pathname + window.location.search;
        if (isProtectedPath(window.location.pathname)) router.replace(`/login?next=${encodeURIComponent(current)}`);
      }),
    [clearUserData, queryClient, router],
  );

  const signedIn = useCallback(
    (user: UserProfile) => {
      clearUserData();
      queryClient.setQueryData(SESSION_KEY, { user });
    },
    [clearUserData, queryClient],
  );

  const signOut = useCallback(async () => {
    await authPost('logout').catch(() => undefined);
    clearPersonalStores();
    queryClient.setQueryData(SESSION_KEY, { user: null });
    clearUserData();
    toast.success('You have been logged out');
    // Full navigation so proxy.ts sees the cleared cookies and no signed-in page stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign('/');
  }, [clearUserData, queryClient]);

  const requireLogin = useCallback(
    (message?: string, next?: string) => {
      if (message) toast.info(message);
      const target = next ?? (typeof window === 'undefined' ? pathname : window.location.pathname + window.location.search);
      router.push(`/login?next=${encodeURIComponent(target)}`);
    },
    [pathname, router],
  );

  const user = query.data?.user ?? null;
  const status: SessionStatus = query.isPending ? 'loading' : user ? 'authenticated' : 'guest';
  const value = useMemo(() => ({ user, status, signedIn, signOut, requireLogin }), [user, status, signedIn, signOut, requireLogin]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
