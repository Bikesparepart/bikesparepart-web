/** Shared by server and browser code. No secrets here. */
export const APP_NAME = 'bikesparepart';
export const TAGLINE = 'Genuine Parts. Perfect Fit.';

/** Customer support, shown in the footer, on Account and on order details. */
export const SUPPORT_PHONE = '+916304446544';
export const SUPPORT_PHONE_DISPLAY = '+91 63044 46544';
export const SUPPORT_EMAIL = 'support@bikesparepart.com';

export const supportPhoneHref = `tel:${SUPPORT_PHONE}`;

/** `mailto:` link to support, optionally with a subject (spaces stay `%20`, not `+`). */
export function supportEmailHref(subject?: string): string {
  return `mailto:${SUPPORT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`;
}

/** Promo configured on the backend seed; shown as a hint only (the server validates it). */
export const DEMO_PROMO_CODE = 'KBS10';

/** Our fetch client adds this header to every mutation (CSRF guard). */
export const MUTATION_HEADER_NAME = 'x-msp-web';

/** Non-secret cookie that tells proxy.ts a session may exist. */
export const SESSION_MARKER_COOKIE = 'msp_s';

export const PAGE_SIZE = 20;
export const MAX_LINE_QUANTITY = 50;
export const MAX_RECENTLY_VIEWED = 10;
export const MAX_WISHLIST = 100;
export const SEARCH_DEBOUNCE_MS = 350;

/** Pages that need a signed-in customer. */
export const PROTECTED_PREFIXES = ['/cart', '/checkout', '/garage', '/orders', '/account'] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Only same-site relative paths are accepted as post-login destinations. */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/';
  if (next.startsWith('/login') || next.startsWith('/signup') || next.startsWith('/api/')) return '/';
  return next;
}
