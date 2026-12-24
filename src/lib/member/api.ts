/**
 * Calls to the VOKVE API on a member's behalf (RULES WB1).
 *
 * Server-side only — the API's address, the site key and the tokens never
 * reach a browser. Every call says it is the website (`x-vokve-site-key`,
 * the backend's `SITE_REVALIDATE_SECRET`) and who the visitor is, so the
 * API limits each visitor rather than this server as one, and records the
 * browser a session was opened from.
 *
 * Plain `fetch` with no Next.js caching: everything here is one member's
 * own data, read fresh on every request and never shared.
 */

import { sessionSecretReady } from './session';

export interface Visitor {
  ip: string | null;
  userAgent: string | null;
  timezone: string;
}

export class ApiFailure extends Error {
  override name = 'ApiFailure';
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: unknown = null,
  ) {
    super(message);
  }
  /** The API ended the session: sign the member out of the website. */
  get signedOut(): boolean {
    return this.status === 401;
  }
}

const TIMEOUT_MS = 12_000;

export function apiBase(): string | null {
  const base = (process.env.VOKVE_API_URL || process.env.VOKVE_CONTENT_API_URL || '').trim().replace(/\/+$/, '');
  return base || null;
}

function siteKey(): string | null {
  return process.env.CONTENT_REVALIDATE_SECRET?.trim() || null;
}

export interface CallOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | boolean | null | undefined>;
  token?: string | null;
  sid?: string | null;
  visitor: Visitor;
  idempotencyKey?: string;
}

export async function callApi<T>(path: string, options: CallOptions): Promise<T> {
  const base = apiBase();
  const key = siteKey();
  if (!base || !key || !sessionSecretReady()) {
    throw new ApiFailure(503, 'WEBSITE_NOT_CONFIGURED', 'The member area is not set up on this server yet.');
  }
  const url = new URL(`${base}${path}`);
  for (const [name, value] of Object.entries(options.query ?? {})) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(name, String(value));
  }
  const headers: Record<string, string> = {
    accept: 'application/json',
    'x-vokve-site-key': key,
    'x-vokve-timezone': options.visitor.timezone,
    'x-vokve-locale': 'en-IN',
  };
  if (options.visitor.ip) headers['x-vokve-visitor-ip'] = options.visitor.ip;
  if (options.visitor.userAgent) headers['x-vokve-visitor-ua'] = options.visitor.userAgent.slice(0, 300);
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  if (options.sid) headers['x-vokve-device-id'] = options.sid;
  if (options.idempotencyKey) headers['idempotency-key'] = options.idempotencyKey;
  if (options.body !== undefined) headers['content-type'] = 'application/json';

  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    throw new ApiFailure(0, 'NETWORK', 'We could not reach VOKVE just now. Please try again.', String(error));
  }

  const text = await res.text();
  let json: unknown = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }
  }
  if (!res.ok) {
    const error = (json as { error?: { code?: string; message?: string; details?: unknown } } | null)?.error;
    throw new ApiFailure(
      res.status,
      error?.code ?? `HTTP_${res.status}`,
      error?.message ?? 'Something went wrong. Please try again.',
      error?.details ?? null,
    );
  }
  return json as T;
}

/** What the API answers a sign-in with (`authResponseSchema`), narrowed to what the website keeps. */
export interface AuthAnswer {
  user: { id: string; name: string; email: string };
  tokens: { accessToken: string; refreshToken: string; expiresAt: number };
}

export interface RefreshAnswer {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

/** The web session id inside an access token, read without trusting it — the API checks the token itself. */
export function sessionIdOf(accessToken: string): string | null {
  const payload = accessToken.split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { sid?: unknown; ch?: unknown };
    return claims.ch === 'web' && typeof claims.sid === 'string' && claims.sid.startsWith('web_') ? claims.sid : null;
  } catch {
    return null;
  }
}
