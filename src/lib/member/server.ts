import 'server-only';
import { cookies, headers } from 'next/headers';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { ApiFailure, callApi, type CallOptions, type Visitor } from './api';
import { refreshMemberSession } from './refresh';
import { expiredSessionCookie, needsRefresh, SESSION_COOKIE, sealSession, sessionCookieOptions, unsealSession, type MemberSession } from './session';
import { TIMEZONE_COOKIE, visitorFrom } from './visitor';

/**
 * The member area's data access layer (RULES WB1): the one place a page or a
 * server action gets at the member's session and the API. Each read checks
 * the session itself — a page is never trusted to have been reached only
 * through the proxy — and nothing here returns a token to its caller.
 */

export async function currentVisitor(): Promise<Visitor> {
  const [list, jar] = await Promise.all([headers(), cookies()]);
  return visitorFrom(name => list.get(name), jar.get(TIMEZONE_COOKIE)?.value);
}

async function readSession(): Promise<MemberSession | null> {
  const jar = await cookies();
  return unsealSession(jar.get(SESSION_COOKIE)?.value);
}

/** Whether somebody is signed in, for the site header. Never redirects. */
export async function isSignedIn(): Promise<boolean> {
  return (await readSession()) !== null;
}

const SIGN_IN_EXPIRED = '/sign-in?expired=1';

/**
 * A GET for a page. The proxy refreshed the session before the page began,
 * so a 401 here means the API has ended it: the member is sent to sign in,
 * where the proxy clears the stale cookie.
 */
export async function memberGet<T>(path: string, query?: CallOptions['query']): Promise<T> {
  const session = await readSession();
  if (!session) redirect(SIGN_IN_EXPIRED);
  try {
    return await callApi<T>(path, { query, token: session.a, sid: session.s, visitor: await currentVisitor() });
  } catch (error) {
    if (error instanceof ApiFailure && error.signedOut) redirect(SIGN_IN_EXPIRED);
    throw error;
  }
}

/** A GET whose failure the page shows in place, rather than failing the page. */
export async function memberTry<T>(path: string, query?: CallOptions['query']): Promise<{ data: T; error: null } | { data: null; error: ApiFailure }> {
  try {
    return { data: await memberGet<T>(path, query), error: null };
  } catch (error) {
    if (error instanceof ApiFailure) return { data: null, error };
    throw error;
  }
}

async function saveSession(session: MemberSession): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, sealSession(session), sessionCookieOptions);
}

export async function clearMemberSession(): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, '', expiredSessionCookie);
}

/**
 * A call from a server action. An action can write cookies, so it keeps the
 * session fresh itself: refreshed first if it is about to run out, and once
 * more if the API answers 401 anyway (the proxy may not have run for this
 * request). A session the API has really ended is cleared, and the member
 * is sent to sign in.
 */
export async function memberCall<T>(path: string, options: Omit<CallOptions, 'token' | 'sid' | 'visitor'> = {}): Promise<T> {
  let session = await readSession();
  if (!session) redirect(SIGN_IN_EXPIRED);
  const visitor = await currentVisitor();
  if (needsRefresh(session)) {
    const next = await refreshMemberSession(session, visitor);
    if (!next) {
      await clearMemberSession();
      redirect(SIGN_IN_EXPIRED);
    }
    session = next;
    await saveSession(session);
  }
  try {
    return await callApi<T>(path, { ...options, token: session.a, sid: session.s, visitor });
  } catch (error) {
    if (!(error instanceof ApiFailure) || !error.signedOut) throw error;
    const next = await refreshMemberSession(session, visitor);
    if (!next) {
      await clearMemberSession();
      redirect(SIGN_IN_EXPIRED);
    }
    await saveSession(next);
    return callApi<T>(path, { ...options, token: next.a, sid: next.s, visitor });
  }
}

/** Opens the website session a sign-in answered with. */
export async function startMemberSession(answer: { user: { id: string }; tokens: { accessToken: string; refreshToken: string; expiresAt: number } }, sid: string): Promise<void> {
  await saveSession({ a: answer.tokens.accessToken, r: answer.tokens.refreshToken, e: answer.tokens.expiresAt, s: sid, u: answer.user.id });
}

/** Ends it at the API, then here. The cookie goes even if the API cannot be reached. */
export async function endMemberSession(): Promise<void> {
  const session = await readSession();
  if (session) {
    try {
      await callApi('/web/auth/sign-out', { method: 'POST', token: session.a, sid: session.s, visitor: await currentVisitor() });
    } catch {
      // Already over at the API, or unreachable: either way this browser is signed out.
    }
  }
  await clearMemberSession();
}

/**
 * One read per request however many components ask — the layout and the
 * page both want `/me`, the counts, the wallet. Paths only, no query.
 */
export const memberRead = cache(<T,>(path: string): Promise<T> => memberGet<T>(path));
