import 'server-only';
import type { NextRequest, NextResponse } from 'next/server';
import { serverEnv } from '@/config/server-env';
import { MUTATION_HEADER_NAME, SESSION_MARKER_COOKIE } from '@/lib/constants';

/**
 * Session cookies. All are httpOnly + SameSite=Lax so page scripts cannot
 * read the tokens; mutations are additionally guarded by isTrustedMutation.
 * - ACCESS: short-lived customer access token, sent to our own routes.
 * - REFRESH: only sent to /api/auth/* (path-scoped), used to rotate tokens.
 * - MARKER: no secret; lets proxy.ts know a session may exist when the
 *   access token has expired, so the page can refresh instead of redirecting.
 *
 * Lax (not Strict) so a customer following a link to the shop from another
 * site (an email, a search result) arrives signed in.
 */
export const ACCESS_COOKIE = 'msp_at';
export const REFRESH_COOKIE = 'msp_rt';
export const MARKER_COOKIE = SESSION_MARKER_COOKIE;

/** Fallback when the refresh token's expiry cannot be read (API default is 30 days). */
const DEFAULT_REFRESH_SECONDS = 30 * 24 * 60 * 60;

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  tokenType: 'Bearer';
  /** Access token lifetime in seconds. */
  expiresIn: number;
}

const base = () => ({ httpOnly: true, sameSite: 'lax' as const, secure: serverEnv.isProduction });

/** Seconds until the JWT expires, read from its payload (not verified: only used for cookie lifetime). */
export function secondsUntilExpiry(jwt: string, now = Date.now()): number | null {
  const payload = jwt.split('.')[1];
  if (!payload) return null;
  try {
    const json = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')) as { exp?: unknown };
    if (typeof json.exp !== 'number') return null;
    return Math.max(0, Math.floor(json.exp - now / 1000));
  } catch {
    return null;
  }
}

export function setSessionCookies(response: NextResponse, tokens: TokenPair): void {
  const refreshSeconds = secondsUntilExpiry(tokens.refreshToken) ?? DEFAULT_REFRESH_SECONDS;
  response.cookies.set(ACCESS_COOKIE, tokens.accessToken, { ...base(), path: '/', maxAge: Math.max(60, tokens.expiresIn - 30) });
  response.cookies.set(REFRESH_COOKIE, tokens.refreshToken, { ...base(), path: '/api/auth', maxAge: refreshSeconds });
  response.cookies.set(MARKER_COOKIE, '1', { ...base(), path: '/', maxAge: refreshSeconds });
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set(ACCESS_COOKIE, '', { ...base(), path: '/', maxAge: 0 });
  response.cookies.set(REFRESH_COOKIE, '', { ...base(), path: '/api/auth', maxAge: 0 });
  response.cookies.set(MARKER_COOKIE, '', { ...base(), path: '/', maxAge: 0 });
}

/** Headers forwarded to the API so rate limiting and logs see the real client. */
export function forwardedHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = {};
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) headers['x-forwarded-for'] = forwarded;
  const ua = request.headers.get('user-agent');
  if (ua) headers['user-agent'] = ua.slice(0, 200);
  return headers;
}

/**
 * Mutating requests must come from our own pages: same Origin (when the
 * browser sends one) and the custom header our fetch client always adds.
 * A cross-site form cannot set custom headers, which blocks CSRF.
 */
export function isTrustedMutation(request: Request): boolean {
  if (request.headers.get(MUTATION_HEADER_NAME) !== '1') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get('host');
  } catch {
    return false;
  }
}

type RotateResult = TokenPair | null | 'unreachable';

/**
 * Refreshes in flight or just finished, keyed by the presented refresh token.
 * The API revokes the whole session when a refresh token is used twice, so
 * two tabs (or two parallel requests) refreshing at the same moment must
 * share one upstream call instead of racing each other.
 */
const recentRotations = new Map<string, { result: Promise<RotateResult>; at: number }>();
const ROTATION_REUSE_MS = 15_000;

/** Rotates the refresh token with the API. Returns null when the API rejected it. */
export function rotateTokens(request: NextRequest, refreshToken: string): Promise<RotateResult> {
  const now = Date.now();
  for (const [key, entry] of recentRotations) if (now - entry.at > ROTATION_REUSE_MS) recentRotations.delete(key);
  const existing = recentRotations.get(refreshToken);
  if (existing) return existing.result;
  const result = rotateOnce(request, refreshToken);
  recentRotations.set(refreshToken, { result, at: now });
  // A failed attempt (API down) may be retried straight away.
  void result.then((value) => {
    if (value === 'unreachable') recentRotations.delete(refreshToken);
  });
  return result;
}

async function rotateOnce(request: NextRequest, refreshToken: string): Promise<RotateResult> {
  let upstream: Response;
  try {
    upstream = await fetch(`${serverEnv.apiBaseUrl}/auth/refresh`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...forwardedHeaders(request) },
      body: JSON.stringify({ refreshToken }),
      cache: 'no-store',
    });
  } catch {
    return 'unreachable';
  }
  if (upstream.status >= 500) return 'unreachable';
  if (!upstream.ok) return null;
  return (await upstream.json()) as TokenPair;
}
