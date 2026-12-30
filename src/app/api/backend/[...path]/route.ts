import { NextResponse, type NextRequest } from 'next/server';
import { serverEnv } from '@/config/server-env';
import { ACCESS_COOKIE, forwardedHeaders, isTrustedMutation } from '@/lib/session';

/**
 * Same-origin proxy to the customer API: /api/backend/<path> → {API}/<path>.
 * Only the storefront's own resources are reachable (never /admin or /auth),
 * the access token is attached from the httpOnly cookie when present, and the
 * API stays the sole authority on what each request may do.
 */
const ALLOWED_ROOTS = new Set(['brands', 'models', 'assemblies', 'parts', 'fitment', 'promotions', 'garage', 'cart', 'orders', 'users', 'payments', 'locations']);
/** Under /payments only the public checkout config belongs to the storefront; the webhook is Razorpay's. */
const isAllowedPaymentsPath = (path: string[]) => path[0] !== 'payments' || (path.length === 2 && path[1] === 'config');
/** Under /locations only the PIN code lookup used to prefill addresses. */
const isAllowedLocationsPath = (path: string[]) => path[0] !== 'locations' || (path.length === 3 && path[1] === 'pincodes');
const SAFE_SEGMENT = /^[A-Za-z0-9._~-]+$/;

async function forward(request: NextRequest, ctx: RouteContext<'/api/backend/[...path]'>) {
  const { path } = await ctx.params;
  if (!path.length || !ALLOWED_ROOTS.has(path[0]!) || !isAllowedPaymentsPath(path) || !isAllowedLocationsPath(path) || path.some((segment) => !SAFE_SEGMENT.test(segment) || segment === '..' || segment === '.')) {
    return NextResponse.json({ message: 'Not found' }, { status: 404 });
  }
  if (request.method !== 'GET' && !isTrustedMutation(request)) {
    return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  }

  const url = `${serverEnv.apiBaseUrl}/${path.join('/')}${request.nextUrl.search}`;
  const headers: Record<string, string> = forwardedHeaders(request);
  const token = request.cookies.get(ACCESS_COOKIE)?.value;
  if (token) headers.authorization = `Bearer ${token}`;
  const contentType = request.headers.get('content-type');
  if (contentType) headers['content-type'] = contentType;

  let upstream: Response;
  try {
    upstream = await fetch(url, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer(),
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json({ message: 'The server is unreachable. Check your connection and try again.' }, { status: 502 });
  }

  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get('content-type');
  if (upstreamType) responseHeaders.set('content-type', upstreamType);
  responseHeaders.set('cache-control', 'no-store');
  return new NextResponse(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: responseHeaders });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const DELETE = forward;
