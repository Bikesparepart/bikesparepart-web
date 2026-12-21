import { NextResponse, type NextRequest } from 'next/server';
import { clearSessionCookies, isTrustedMutation, REFRESH_COOKIE, rotateTokens, setSessionCookies } from '@/lib/session';

/** Rotates the token pair. The browser client calls this once (single-flight) after a 401. */
export async function POST(request: NextRequest) {
  if (!isTrustedMutation(request)) return NextResponse.json({ message: 'Forbidden' }, { status: 403 });
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    const response = NextResponse.json({ message: 'Session expired' }, { status: 401 });
    clearSessionCookies(response);
    return response;
  }

  const tokens = await rotateTokens(request, refreshToken);
  // Keep the session: the API being down is not a sign-out.
  if (tokens === 'unreachable') return NextResponse.json({ message: 'The server is unreachable' }, { status: 502 });
  if (!tokens) {
    const response = NextResponse.json({ message: 'Your session has expired. Please log in again.' }, { status: 401 });
    clearSessionCookies(response);
    return response;
  }
  const response = new NextResponse(null, { status: 204 });
  setSessionCookies(response, tokens);
  return response;
}
