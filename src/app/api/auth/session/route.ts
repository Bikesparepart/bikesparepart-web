import { NextResponse, type NextRequest } from 'next/server';
import { serverEnv } from '@/config/server-env';
import { ACCESS_COOKIE, clearSessionCookies, REFRESH_COOKIE, rotateTokens, setSessionCookies, type TokenPair } from '@/lib/session';
import type { UserProfile } from '@/lib/types';

const NO_STORE = { 'cache-control': 'no-store' };

async function fetchMe(accessToken: string): Promise<Response> {
  return fetch(`${serverEnv.apiBaseUrl}/auth/me`, { headers: { authorization: `Bearer ${accessToken}` }, cache: 'no-store' });
}

/**
 * The signed-in customer, or `{ user: null }` for guests. When the access
 * token has expired but the refresh cookie (scoped to /api/auth, so it is
 * sent here) is still valid, the session is rotated transparently.
 */
export async function GET(request: NextRequest) {
  const access = request.cookies.get(ACCESS_COOKIE)?.value;
  try {
    if (access) {
      const me = await fetchMe(access);
      if (me.ok) return NextResponse.json({ user: (await me.json()) as UserProfile }, { headers: NO_STORE });
      if (me.status !== 401) return NextResponse.json({ message: 'The server could not load your account' }, { status: 502, headers: NO_STORE });
    }

    const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
    if (!refreshToken) {
      const response = NextResponse.json({ user: null }, { headers: NO_STORE });
      if (access) clearSessionCookies(response);
      return response;
    }

    const tokens = await rotateTokens(request, refreshToken);
    if (tokens === 'unreachable') return NextResponse.json({ message: 'The server is unreachable' }, { status: 502, headers: NO_STORE });
    if (!tokens) {
      const response = NextResponse.json({ user: null, expired: true }, { headers: NO_STORE });
      clearSessionCookies(response);
      return response;
    }
    const me = await fetchMe((tokens as TokenPair).accessToken);
    if (!me.ok) return NextResponse.json({ message: 'The server could not load your account' }, { status: 502, headers: NO_STORE });
    const response = NextResponse.json({ user: (await me.json()) as UserProfile }, { headers: NO_STORE });
    setSessionCookies(response, tokens);
    return response;
  } catch {
    return NextResponse.json({ message: 'The server is unreachable' }, { status: 502, headers: NO_STORE });
  }
}
