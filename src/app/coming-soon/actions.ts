'use server';

import { headers } from 'next/headers';
import { backendBase } from '@/lib/content/source';

/**
 * Puts a visitor on the launch waitlist (`POST /site/waitlist`, RULES P22);
 * they land on the panel's Website › Waitlist page. Sent from this server,
 * like the contact form, so the API's address stays off the page, with the
 * visitor's address vouched for by the shared secret so the backend limits
 * each visitor rather than this server as one.
 */

export type WaitlistState =
  | { status: 'idle' }
  | { status: 'joined' }
  | { status: 'invalid'; field: 'email' | 'name'; message: string }
  | { status: 'limited' }
  | { status: 'error' };

/** Faster than a person can type an address: a script. Answered like a join, and dropped. */
const MIN_FILL_MS = 1_500;
const TIMEOUT_MS = 10_000;

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

async function visitorIp(): Promise<string | null> {
  const list = await headers();
  const forwarded = list.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || list.get('x-real-ip')?.trim() || null;
}

export async function joinWaitlist(_previous: WaitlistState, form: FormData): Promise<WaitlistState> {
  const email = text(form, 'email');
  const name = text(form, 'name');
  const platform = text(form, 'platform');
  const page = text(form, 'page');

  const startedAt = Number(text(form, 'startedAt'));
  if (text(form, 'website') || (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < MIN_FILL_MS)) {
    return { status: 'joined' };
  }

  if (!backendBase) {
    console.error('waitlist: neither VOKVE_CONTENT_API_URL nor VOKVE_API_URL is set — nobody was added');
    return { status: 'error' };
  }

  const ip = await visitorIp();
  const secret = process.env.CONTENT_REVALIDATE_SECRET;
  let res: Response;
  try {
    res = await fetch(`${backendBase}/site/waitlist`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        ...(secret && ip ? { 'x-vokve-site-key': secret, 'x-vokve-visitor-ip': ip } : {}),
      },
      body: JSON.stringify({
        email,
        name: name || null,
        platform: platform === 'android' || platform === 'ios' ? platform : null,
        page: page.startsWith('/') ? page.slice(0, 200) : null,
      }),
      cache: 'no-store',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error('waitlist: the backend could not be reached', error);
    return { status: 'error' };
  }

  if (res.ok) return { status: 'joined' };
  if (res.status === 429) return { status: 'limited' };
  if (res.status === 422) {
    const body = (await res.json().catch(() => null)) as { error?: { details?: Record<string, string> } } | null;
    const details = body?.error?.details ?? {};
    if (details.email) return { status: 'invalid', field: 'email', message: details.email };
    if (details.name) return { status: 'invalid', field: 'name', message: details.name };
  }
  console.error(`waitlist: the backend answered ${res.status}`);
  return { status: 'error' };
}
