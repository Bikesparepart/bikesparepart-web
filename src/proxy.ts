import { NextResponse, type NextRequest } from 'next/server';
import { isProtectedPath, SESSION_MARKER_COOKIE } from '@/lib/constants';

/**
 * Optimistic route guard. Account pages (cart, checkout, garage, orders,
 * account) need the session marker cookie, otherwise the customer is sent to
 * /login and returned afterwards; signed-in customers skip the login and
 * sign-up pages. This is only a UX shortcut: the API authorises every call.
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSession = request.cookies.has(SESSION_MARKER_COOKIE);

  if (pathname === '/login' || pathname === '/signup') {
    if (!hasSession) return NextResponse.next();
    const next = request.nextUrl.searchParams.get('next');
    const target = next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/login') && !next.startsWith('/signup') ? next : '/';
    return NextResponse.redirect(new URL(target, request.url));
  }
  if (isProtectedPath(pathname) && !hasSession) {
    const url = new URL('/login', request.url);
    url.searchParams.set('next', pathname + search);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  // Everything except API routes, Next internals and static files.
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|icon.svg|logos|parts|images|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt)$).*)'],
};
