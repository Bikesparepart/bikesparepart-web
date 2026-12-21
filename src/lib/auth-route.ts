import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';
import { serverEnv } from '@/config/server-env';
import { clearSessionCookies, forwardedHeaders, isTrustedMutation, setSessionCookies, type TokenPair } from '@/lib/session';
import type { UserProfile } from '@/lib/types';

/**
 * Shared by /api/auth/login and /api/auth/signup: forwards the credentials,
 * stores the returned tokens in httpOnly cookies and returns only the user.
 */
export async function exchangeCredentials(request: NextRequest, path: 'auth/login' | 'auth/signup'): Promise<NextResponse> {
  if (!isTrustedMutation(request)) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: 'Invalid request' }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${serverEnv.apiBaseUrl}/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...forwardedHeaders(request) },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ message: 'The server is unreachable. Try again shortly.' }, { status: 502 });
  }

  const data = (await upstream.json().catch(() => ({}))) as Partial<TokenPair> & { user?: UserProfile; message?: string | string[] };
  if (!upstream.ok) {
    const response = NextResponse.json({ message: data.message ?? 'Request failed' }, { status: upstream.status });
    clearSessionCookies(response);
    return response;
  }
  const response = NextResponse.json({ user: data.user });
  setSessionCookies(response, data as TokenPair);
  return response;
}
