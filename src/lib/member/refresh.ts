import { ApiFailure, callApi, type RefreshAnswer, type Visitor } from './api';
import type { MemberSession } from './session';

/**
 * Trades the refresh token for a new pair (`POST /web/auth/refresh`). The
 * API rotates the token every time and binds it to the web session, so the
 * new cookie must be written wherever this is called — the proxy before a
 * page renders, a server action before it answers.
 *
 * `null` means the API ended the session (sign the member out); a network
 * failure is thrown, so a flaky connection never signs anybody out.
 */
export async function refreshMemberSession(session: MemberSession, visitor: Visitor): Promise<MemberSession | null> {
  try {
    const next = await callApi<RefreshAnswer>('/web/auth/refresh', {
      method: 'POST',
      body: { refreshToken: session.r },
      sid: session.s,
      visitor,
    });
    return { ...session, a: next.accessToken, r: next.refreshToken, e: next.expiresAt };
  } catch (error) {
    if (error instanceof ApiFailure && (error.status === 401 || error.status === 403)) return null;
    throw error;
  }
}
