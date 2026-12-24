'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { ApiFailure, callApi, sessionIdOf, type AuthAnswer } from '@/lib/member/api';
import { safeNext } from '@/lib/member/paths';
import { currentVisitor, startMemberSession } from '@/lib/member/server';

/**
 * Signing in on the website — the app's own ways in (RULES WB1), every one
 * through the website's server so the browser never holds an API token:
 * what comes back is sealed into an HttpOnly cookie and nothing else.
 * There is no sign-up here: an account is made in the app, where its
 * steps are. A provider that matches no account says so instead of
 * quietly making one (`ifNew: 'ask'`).
 */

export type SignInState = {
  ok: boolean;
  message: string | null;
  code?: string | null;
  /** After a code is sent: what to verify it against, and where it went. */
  challenge?: { verificationId: string; target: string; codeLength: number; resendInSeconds: number } | null;
  /** In development only, the API hands the code back — shown so a tester can sign in. */
  devCode?: string | null;
  done?: boolean;
};

const FRIENDLY: Record<string, string> = {
  INVALID_CREDENTIALS: 'That email or phone and password do not match.',
  CONTACT_NOT_VERIFIED: 'Verify your email or phone number in the VOKVE app first, then sign in here.',
  WEB_SIGN_IN_CLOSED: 'Signing in on the website is paused for a moment. The app works as always.',
  RATE_LIMITED: 'Too many tries. Please wait a few minutes and try again.',
  OTP_INVALID: 'That code is not right. Check it and try again.',
  OTP_EXPIRED: 'That code has expired. Ask for a new one.',
  OTP_WRONG_PURPOSE: 'This code cannot be used here. Ask for a new one.',
  GOOGLE_TOKEN_INVALID: 'That Google sign-in could not be verified. Please try again.',
  APPLE_TOKEN_INVALID: 'That Apple sign-in could not be verified. Please try again.',
  FACEBOOK_TOKEN_INVALID: 'That Facebook sign-in could not be verified. Please try again.',
  NETWORK: 'We could not reach VOKVE just now. Please try again.',
  WEBSITE_NOT_CONFIGURED: 'Signing in is not set up on this website yet.',
  MAINTENANCE: 'VOKVE is down for a short update. Please try again in a little while.',
  UPGRADE_REQUIRED: 'Please try again in a moment.',
};

function failure(error: unknown): SignInState {
  if (error instanceof ApiFailure) {
    if (error.code === 'IDENTITY_NOT_LINKED') {
      const d = (error.details ?? {}) as { existingAccount?: string | null; existingMethods?: string[] };
      const methods = (d.existingMethods ?? []).filter(m => m !== 'otp');
      const how = methods.length ? ` It signs in with ${methods.map(m => (m === 'password' ? 'a password' : m[0].toUpperCase() + m.slice(1))).join(' or ')}.` : '';
      return {
        ok: false,
        code: error.code,
        message: d.existingAccount
          ? `${error.message}${how}`
          : `${error.message} Create your account in the VOKVE app — then this button signs you in here too.`,
      };
    }
    return { ok: false, code: error.code, message: FRIENDLY[error.code] ?? error.message };
  }
  throw error;
}

async function finish(answer: AuthAnswer, next: unknown): Promise<never> {
  const sid = sessionIdOf(answer.tokens.accessToken);
  // A website sign-in always opens a web session; anything else is not ours to keep.
  if (!sid) throw new ApiFailure(502, 'BAD_ANSWER', 'The sign-in answer was not a website session.');
  await startMemberSession(answer, sid);
  redirect(safeNext(typeof next === 'string' ? next : null));
}

const identifier = z.string().trim().min(3, 'Enter your email or phone number').max(254);

/** A phone typed as 10 digits is an Indian number, as the app reads it. */
function normaliseIdentifier(value: string): string {
  const compact = value.replace(/[\s()-]/g, '');
  if (/^[6-9]\d{9}$/.test(compact)) return `+91${compact}`;
  if (/^\+?\d{8,15}$/.test(compact)) return compact.startsWith('+') ? compact : `+${compact}`;
  return value.trim();
}

// ─── Password ──────────────────────────────────────────────────────────────

export async function signInWithPassword(_previous: SignInState, form: FormData): Promise<SignInState> {
  const parsed = z.object({ identifier, password: z.string().min(1, 'Enter your password').max(256) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Check the details and try again.' };
  let answer: AuthAnswer;
  try {
    answer = await callApi<AuthAnswer>('/web/auth/sign-in', {
      method: 'POST',
      body: { email: normaliseIdentifier(parsed.data.identifier), password: parsed.data.password },
      visitor: await currentVisitor(),
    });
  } catch (error) {
    return failure(error);
  }
  return finish(answer, form.get('next'));
}

// ─── A one-time code ───────────────────────────────────────────────────────

interface Challenge {
  verificationId: string;
  target: string;
  codeLength: number;
  resendInSeconds: number;
  devCode?: string;
}

/** Sends a code to the email or phone, for signing in or for setting a new password. */
export async function sendCode(_previous: SignInState, form: FormData): Promise<SignInState> {
  const parsed = z.object({ identifier, purpose: z.enum(['login', 'reset_password']) }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? 'Enter your email or phone number.' };
  try {
    const id = normaliseIdentifier(parsed.data.identifier);
    const challenge =
      parsed.data.purpose === 'login'
        ? await callApi<Challenge>('/auth/otp/request', { method: 'POST', body: { identifier: id, purpose: 'login' }, visitor: await currentVisitor() })
        : await callApi<Challenge>('/auth/forgot-password', { method: 'POST', body: { identifier: id }, visitor: await currentVisitor() });
    return {
      ok: true,
      message: `We sent a ${challenge.codeLength}-digit code to ${challenge.target}.`,
      challenge: { verificationId: challenge.verificationId, target: challenge.target, codeLength: challenge.codeLength, resendInSeconds: challenge.resendInSeconds },
      devCode: process.env.NODE_ENV === 'production' ? null : (challenge.devCode ?? null),
    };
  } catch (error) {
    return failure(error);
  }
}

const verificationId = z.string().trim().min(1).max(128);
const code = z.string().trim().regex(/^\d{4,8}$/, 'Enter the code we sent');

export async function signInWithCode(previous: SignInState, form: FormData): Promise<SignInState> {
  const parsed = z.object({ verificationId, code }).safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ...previous, ok: false, message: parsed.error.issues[0]?.message ?? 'Enter the code we sent.' };
  let answer: AuthAnswer;
  try {
    answer = await callApi<AuthAnswer>('/web/auth/otp/verify', { method: 'POST', body: parsed.data, visitor: await currentVisitor() });
  } catch (error) {
    return { ...failure(error), challenge: previous.challenge };
  }
  return finish(answer, form.get('next'));
}

/**
 * Sets a new password with the code. It signs every phone and browser out
 * (RULES Z1), so it does not sign this one in either: the member signs in
 * with the new password, which also proves they typed it right.
 */
export async function resetPassword(previous: SignInState, form: FormData): Promise<SignInState> {
  const parsed = z
    .object({ verificationId, code, password: z.string().min(8, 'Use at least 8 characters').max(128) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ...previous, ok: false, message: parsed.error.issues[0]?.message ?? 'Check the details and try again.' };
  try {
    await callApi('/auth/reset-password', { method: 'POST', body: parsed.data, visitor: await currentVisitor() });
  } catch (error) {
    return { ...failure(error), challenge: previous.challenge };
  }
  return { ok: true, done: true, message: 'Your password is changed. Sign in with it now — you were signed out everywhere else.' };
}

// ─── Google, Apple, Facebook ───────────────────────────────────────────────

const socialSchema = z.discriminatedUnion('provider', [
  z.object({ provider: z.literal('google'), idToken: z.string().min(20).max(4000) }),
  z.object({
    provider: z.literal('apple'),
    idToken: z.string().min(20).max(4000),
    nonce: z.string().min(16).max(128),
    givenName: z.string().trim().max(60).optional(),
    familyName: z.string().trim().max(60).optional(),
  }),
  z.object({ provider: z.literal('facebook'), accessToken: z.string().min(20).max(4000) }),
]);

/**
 * The provider's proof, handed over by its button. The API verifies it
 * itself (signature, audience, nonce) — nothing here trusts it.
 */
export async function signInWithProvider(input: unknown, next: string | null): Promise<SignInState> {
  const parsed = socialSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'That sign-in could not be read. Please try again.' };
  const p = parsed.data;
  let answer: AuthAnswer;
  try {
    const visitor = await currentVisitor();
    if (p.provider === 'google') {
      answer = await callApi<AuthAnswer>('/web/auth/google', { method: 'POST', body: { idToken: p.idToken }, visitor });
    } else if (p.provider === 'apple') {
      const fullName = p.givenName || p.familyName ? { givenName: p.givenName ?? null, familyName: p.familyName ?? null } : undefined;
      answer = await callApi<AuthAnswer>('/web/auth/apple', { method: 'POST', body: { idToken: p.idToken, nonce: p.nonce, fullName }, visitor });
    } else {
      answer = await callApi<AuthAnswer>('/web/auth/facebook', { method: 'POST', body: { accessToken: p.accessToken }, visitor });
    }
  } catch (error) {
    return failure(error);
  }
  return finish(answer, next);
}
