import { cacheLife, cacheTag } from 'next/cache';
import { ApiFailure, apiBase } from './api';

/**
 * The two reads the website makes without a member: how signing in is set
 * up (`/web/config`) and a shared product (`/site/products/:id`). Neither
 * is personal, so both are cached like the rest of the site's content.
 */

export interface WebConfig {
  enabled: boolean;
  google: { clientId: string } | null;
  apple: { servicesId: string; redirectUri: string } | null;
  facebook: { appId: string } | null;
  productUrlBase: string;
  sessionDays: number;
}

const OFF: WebConfig = { enabled: false, google: null, apple: null, facebook: null, productUrlBase: 'https://vokve.com/p', sessionDays: 30 };

async function publicGet<T>(path: string): Promise<T | null> {
  const base = apiBase();
  if (!base) return null;
  const res = await fetch(`${base}${path}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (res.status === 404) return null;
  if (!res.ok) throw new ApiFailure(res.status, 'PUBLIC_READ_FAILED', `${path} answered ${res.status}.`);
  return (await res.json()) as T;
}

export async function getWebConfig(): Promise<WebConfig> {
  'use cache';
  cacheLife('minutes');
  cacheTag('site', 'web:config');
  try {
    return (await publicGet<WebConfig>('/web/config')) ?? OFF;
  } catch {
    return OFF;
  }
}

export interface SharedProduct {
  id: string;
  title: string;
  description: string;
  images: string[];
  emoji: string;
  category: string;
  coinPrice: number;
  mrpCoins: number | null;
  price: number;
  mrp: number | null;
  currency: string;
  paymentMode: 'coins' | 'mixed' | 'cash';
  inStock: boolean;
  rating: { average: number; count: number } | null;
  highlights: { label: string; value: string }[];
  badge: string | null;
  ribbon: string | null;
  shareUrl: string;
}

/** A product as anybody may see it, for the share page; `null` when there is no such product. */
export async function getSharedProduct(id: string): Promise<SharedProduct | null> {
  'use cache';
  cacheLife('minutes');
  cacheTag('site', 'shop', `product:${id}`);
  return publicGet<SharedProduct>(`/site/products/${encodeURIComponent(id)}`);
}

export interface AppRelease {
  latestVersion: string | null;
  minVersion: string;
  storeUrl: string | null;
  releaseNotes: { version: string; releasedAt: string; notes: string | null }[];
  supportEmail: string | null;
}

/** The newest app version for a platform — to say whether a member's phone is up to date. */
export async function getAppRelease(platform: 'android' | 'ios'): Promise<AppRelease | null> {
  'use cache';
  cacheLife('hours');
  cacheTag('site', 'app:about');
  const base = apiBase();
  if (!base) return null;
  try {
    const res = await fetch(`${base}/app/about`, { headers: { accept: 'application/json', 'x-vokve-platform': platform }, signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as AppRelease) : null;
  } catch {
    return null;
  }
}
