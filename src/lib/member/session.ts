import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from 'node:crypto';

/**
 * The member's website session, kept in one sealed cookie (RULES WB1).
 *
 * The browser holds the cookie and nothing else: the API's access and
 * refresh tokens live inside it, encrypted and authenticated with AES-256-GCM
 * under a key only this server has, and the cookie is `HttpOnly` — no script
 * on any page can read it, so an injected script cannot lift a session. Every
 * call to the API is made by this server, which opens the cookie, adds the
 * token and the site key, and asks.
 *
 * Imported by `proxy.ts` as well as by server code, so it reads no request
 * state of its own: callers hand it the cookie value and take the sealed
 * value back.
 */

export interface MemberSession {
  /** The API's access token (15 minutes). */
  a: string;
  /** The API's refresh token, rotated on every refresh. */
  r: string;
  /** When the access token runs out, in ms. */
  e: number;
  /** The web session id (`web_…`), sent where a phone sends its device id. */
  s: string;
  /** The member, for keys and logs; never trusted for access — the API reads the token. */
  u: string;
}

const isProduction = process.env.NODE_ENV === 'production';

/** `__Host-` in production: Secure, no Domain, Path=/ — the cookie cannot be set or read by a subdomain. */
export const SESSION_COOKIE = isProduction ? '__Host-vokve-session' : 'vokve-session';

/** Matches the API's longest web session (⚙ `web.sessionDays`); the API ends it sooner if it must. */
export const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: SESSION_MAX_AGE_SECONDS,
  priority: 'high' as const,
};

/**
 * Ending the cookie. A `__Host-` cookie is only replaced by one set with
 * the same Secure and Path, so a plain delete would leave it standing.
 */
export const expiredSessionCookie = { ...sessionCookieOptions, maxAge: 0, expires: new Date(0) };

const DEV_SECRET = 'vokve-dev-only-web-session-secret-change-me';

let key: Buffer | null = null;

/**
 * Whether a session can be sealed here. In production that needs
 * WEB_SESSION_SECRET; checked before any sign-in reaches the API, so a
 * server set up without it says so instead of opening a session on the
 * server it then cannot keep.
 */
export function sessionSecretReady(): boolean {
  return !isProduction || (process.env.WEB_SESSION_SECRET?.trim().length ?? 0) >= 32;
}

function sessionKey(): Buffer {
  if (key) return key;
  const secret = process.env.WEB_SESSION_SECRET?.trim();
  if (!secret || secret.length < 32) {
    if (isProduction) {
      throw new Error('WEB_SESSION_SECRET must be set to a random value of at least 32 characters (openssl rand -base64 48).');
    }
    console.warn('WEB_SESSION_SECRET is not set: using a development key. Never run production like this.');
  }
  key = Buffer.from(hkdfSync('sha256', secret && secret.length >= 32 ? secret : DEV_SECRET, 'vokve', 'vokve-web-session-v1', 32));
  return key;
}

/** `v1.<iv>.<ciphertext>.<tag>`, base64url. The version lets a future format sit beside this one. */
export function sealSession(session: MemberSession): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', sessionKey(), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify(session), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), body.toString('base64url'), cipher.getAuthTag().toString('base64url')].join('.');
}

/** The session, or null for anything this server did not seal, or sealed under another key. */
export function unsealSession(value: string | undefined | null): MemberSession | null {
  if (!value || value.length > 4096) return null;
  const parts = value.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return null;
  try {
    const decipher = createDecipheriv('aes-256-gcm', sessionKey(), Buffer.from(parts[1], 'base64url'));
    decipher.setAuthTag(Buffer.from(parts[3], 'base64url'));
    const json = Buffer.concat([decipher.update(Buffer.from(parts[2], 'base64url')), decipher.final()]).toString('utf8');
    const parsed = JSON.parse(json) as Partial<MemberSession>;
    if (typeof parsed.a !== 'string' || typeof parsed.r !== 'string' || typeof parsed.e !== 'number'
      || typeof parsed.s !== 'string' || !parsed.s.startsWith('web_') || typeof parsed.u !== 'string') {
      return null;
    }
    return parsed as MemberSession;
  } catch {
    return null;
  }
}

/** Refresh this long before the access token runs out, so a page never renders on a token about to die. */
export const REFRESH_AHEAD_MS = 60_000;

export const needsRefresh = (session: MemberSession, now = Date.now()) => session.e - now < REFRESH_AHEAD_MS;
