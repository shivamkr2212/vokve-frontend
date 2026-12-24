import { NextResponse, type NextRequest } from 'next/server';
import { safeNext } from '@/lib/member/paths';
import { refreshMemberSession } from '@/lib/member/refresh';
import { expiredSessionCookie, needsRefresh, SESSION_COOKIE, sealSession, sessionCookieOptions, unsealSession } from '@/lib/member/session';
import { TIMEZONE_COOKIE, visitorFrom } from '@/lib/member/visitor';

/**
 * The member area's front door (RULES WB1).
 *
 * Before any page under `/account` renders: no session → sign in; a session
 * about to run out → refreshed here, where a cookie can still be written,
 * and the fresh one handed to the page in the same request. The API is the
 * judge — a refresh it refuses signs the member out — but a network blip
 * never does: the page is let through on the session it has.
 *
 * The pages check the session again themselves (`lib/member/server.ts`);
 * this is where it is kept fresh, not the only place it is checked.
 */

export async function proxy(request: NextRequest) {
  const { pathname, search, searchParams } = request.nextUrl;
  const session = unsealSession(request.cookies.get(SESSION_COOKIE)?.value);

  if (pathname === '/sign-in') {
    if (searchParams.get('expired') === '1') {
      // Sent here because the API ended the session: drop the cookie, show the form.
      const response = NextResponse.next();
      if (request.cookies.has(SESSION_COOKIE)) response.cookies.set(SESSION_COOKIE, '', expiredSessionCookie);
      return response;
    }
    if (session) return NextResponse.redirect(new URL(safeNext(searchParams.get('next')), request.url));
    return NextResponse.next();
  }

  // Everything else the matcher lets through is the member area.
  if (!session) {
    const signIn = new URL('/sign-in', request.url);
    signIn.searchParams.set('next', `${pathname}${search}`);
    const response = NextResponse.redirect(signIn);
    if (request.cookies.has(SESSION_COOKIE)) response.cookies.set(SESSION_COOKIE, '', expiredSessionCookie);
    return response;
  }

  if (!needsRefresh(session)) return NextResponse.next();

  const visitor = visitorFrom(name => request.headers.get(name), request.cookies.get(TIMEZONE_COOKIE)?.value);
  let next;
  try {
    next = await refreshMemberSession(session, visitor);
  } catch {
    // Could not reach the API: carry on with the session as it is.
    return NextResponse.next();
  }
  if (!next) {
    const response = NextResponse.redirect(new URL('/sign-in?expired=1', request.url));
    response.cookies.set(SESSION_COOKIE, '', expiredSessionCookie);
    return response;
  }

  const sealed = sealSession(next);
  // The page rendering for this request reads the new one...
  request.cookies.set(SESSION_COOKIE, sealed);
  const response = NextResponse.next({ request: { headers: new Headers(request.headers) } });
  // ...and the browser keeps it.
  response.cookies.set(SESSION_COOKIE, sealed, sessionCookieOptions);
  return response;
}

export const config = {
  matcher: ['/account', '/account/:path*', '/sign-in'],
};
