import type { Visitor } from './api';

/** The cookie a member page writes with the browser's time zone, so "today" is the member's today. */
export const TIMEZONE_COOKIE = 'vokve-tz';
export const DEFAULT_TIMEZONE = 'Asia/Kolkata';

export function validTimeZone(value: string | null | undefined): string {
  if (!value || value.length > 64) return DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return value;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

/**
 * Who is asking, from the request this server received.
 *
 * The address is the one the proxy in front of this server saw: Cloudflare's
 * `cf-connecting-ip`, else nginx's `x-real-ip`, else the last hop of
 * `x-forwarded-for` (the first can be written by the visitor themselves).
 * It is only ever a rate-limit key and a line on the member's session list.
 */
export function visitorFrom(get: (name: string) => string | null | undefined, timezone: string | null | undefined): Visitor {
  const forwarded = get('x-forwarded-for')?.split(',').map(part => part.trim()).filter(Boolean);
  const ip = get('cf-connecting-ip')?.trim() || get('x-real-ip')?.trim() || forwarded?.[forwarded.length - 1] || null;
  return {
    ip: ip && /^[0-9a-fA-F:.]{3,45}$/.test(ip) ? ip : null,
    userAgent: get('user-agent')?.slice(0, 300) ?? null,
    timezone: validTimeZone(timezone),
  };
}
