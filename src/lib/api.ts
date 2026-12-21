import { MUTATION_HEADER_NAME } from '@/lib/constants';

/**
 * Browser client for the customer API. Every call goes to our own origin
 * (/api/backend/* → API); tokens live in httpOnly cookies and are never
 * visible here. On a 401 the session is refreshed once (shared by all
 * concurrent requests) and the request retried; if that fails, listeners
 * registered with onSessionExpired are told so the UI can sign the user out.
 */

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly messages: string[],
  ) {
    super(messages[0] ?? `Request failed (${status})`);
    this.name = 'ApiError';
  }
}

export type QueryValue = string | number | boolean | null | undefined;
export type QueryParams = Record<string, QueryValue>;

const MUTATION_HEADER = { [MUTATION_HEADER_NAME]: '1' } as const;

let refreshing: Promise<boolean> | null = null;
const expiryListeners = new Set<() => void>();

/** Called when a protected request fails because the session cannot be renewed. */
export function onSessionExpired(listener: () => void): () => void {
  expiryListeners.add(listener);
  return () => expiryListeners.delete(listener);
}

/** Single-flight token refresh. Resolves true when a new session was issued. */
export function refreshSession(): Promise<boolean> {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', headers: MUTATION_HEADER, credentials: 'same-origin' })
    .then((response) => response.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

export function buildQuery(params?: QueryParams): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function errorFrom(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => null)) as { message?: string | string[] } | null;
  const raw = body?.message;
  const messages = Array.isArray(raw) ? raw.map(humanizeValidation) : raw ? [humanizeValidation(raw)] : [defaultMessage(response.status)];
  return new ApiError(response.status, messages);
}

/** class-validator messages start with the field name: "pincode must be…" → "PIN code must be…". */
function humanizeValidation(message: string): string {
  const fields: Record<string, string> = {
    fullName: 'Full name',
    mobileNumber: 'Mobile number',
    workshopName: 'Workshop name',
    line1: 'Address',
    line2: 'Landmark',
    pincode: 'PIN code',
    city: 'City',
    state: 'State',
    password: 'Password',
    nickname: 'Nickname',
  };
  const text = message.replace(/^address\./, '');
  const [first, ...rest] = text.split(' ');
  const label = first ? fields[first] : undefined;
  return label ? [label, ...rest].join(' ') : text.charAt(0).toUpperCase() + text.slice(1);
}

function defaultMessage(status: number): string {
  if (status === 401) return 'Please log in to continue.';
  if (status === 403) return 'You do not have permission to do this.';
  if (status === 404) return 'Not found.';
  if (status === 429) return 'Too many requests. Wait a moment and try again.';
  if (status >= 500) return 'The server could not complete the request. Try again shortly.';
  return `Request failed (${status})`;
}

/** Low-level request to a same-origin URL with refresh-and-retry. */
export async function request<T>(url: string, init: RequestInit = {}, retry = true): Promise<T> {
  const method = (init.method ?? 'GET').toUpperCase();
  const headers = new Headers(init.headers);
  if (method !== 'GET') headers.set(MUTATION_HEADER_NAME, '1');
  if (init.body && typeof init.body === 'string' && !headers.has('content-type')) headers.set('content-type', 'application/json');

  let response: Response;
  try {
    response = await fetch(url, { ...init, method, headers, credentials: 'same-origin', cache: 'no-store' });
  } catch {
    throw new ApiError(0, ['Network error. Check your connection and try again.']);
  }

  if (response.status === 401 && retry) {
    if (await refreshSession()) return request<T>(url, init, false);
    expiryListeners.forEach((listener) => listener());
    throw new ApiError(401, ['Your session has expired. Please log in again.']);
  }
  if (!response.ok) throw await errorFrom(response);
  if (response.status === 204) return undefined as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

const backend = (path: string, params?: QueryParams) => `/api/backend/${path.replace(/^\/+/, '')}${buildQuery(params)}`;

export const api = {
  get: <T>(path: string, params?: QueryParams) => request<T>(backend(path, params)),
  post: <T>(path: string, body?: unknown) => request<T>(backend(path), { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body?: unknown) => request<T>(backend(path), { method: 'PATCH', body: body === undefined ? undefined : JSON.stringify(body) }),
  delete: <T = void>(path: string) => request<T>(backend(path), { method: 'DELETE' }),
};

/** Posts to one of our /api/auth routes without the refresh-and-retry loop. */
export async function authPost<T>(path: 'login' | 'signup' | 'logout', body?: unknown): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api/auth/${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...MUTATION_HEADER },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: 'same-origin',
    });
  } catch {
    throw new ApiError(0, ['Network error. Check your connection and try again.']);
  }
  if (!response.ok) {
    if (response.status === 429) throw new ApiError(429, ['Too many attempts. Wait a minute and try again.']);
    throw await errorFrom(response);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Flattens an error into user-facing sentences. */
export function errorMessages(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  if (error instanceof Error) return [error.message];
  return ['Something went wrong.'];
}

export function errorMessage(error: unknown): string {
  return errorMessages(error).join(' ');
}

export function isStatus(error: unknown, status: number): boolean {
  return error instanceof ApiError && error.status === status;
}
