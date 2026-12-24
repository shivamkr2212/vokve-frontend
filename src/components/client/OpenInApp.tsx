'use client';

import { Smartphone } from 'lucide-react';
import { useEffect, useState } from 'react';

const ANDROID_PACKAGE = 'com.vokve.fitness';

/**
 * "Open in the app", for when the link did not open it by itself — a
 * messaging app's own browser often keeps links in. Android gets an intent
 * link, which opens VOKVE if it is there and the Play Store if not; an
 * iPhone gets the app's own scheme, and the App Store if nothing answers.
 */
export function OpenInApp({ path, playUrl, appStoreUrl }: { path: string; playUrl: string | null; appStoreUrl: string | null }) {
  const [platform, setPlatform] = useState<'android' | 'ios' | 'other'>('other');

  useEffect(() => {
    const ua = navigator.userAgent;
    // Read once on mount: the server cannot know, and the button's target depends on it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(/android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : 'other');
  }, []);

  if (platform === 'other') return null;

  const clean = path.replace(/^\/+/, '');
  if (platform === 'android') {
    const fallback = playUrl ? `;S.browser_fallback_url=${encodeURIComponent(playUrl)}` : '';
    return (
      <a href={`intent://${clean}#Intent;scheme=vokve;package=${ANDROID_PACKAGE}${fallback};end`} className="btn btn-primary btn-lg w-full sm:w-auto">
        <Smartphone className="size-4" aria-hidden="true" />
        Open in the VOKVE app
      </a>
    );
  }

  const open = () => {
    const started = Date.now();
    const timer = setTimeout(() => {
      // Still here and still visible: the app is not installed.
      if (document.visibilityState === 'visible' && Date.now() - started < 2500 && appStoreUrl) window.location.href = appStoreUrl;
    }, 1600);
    document.addEventListener('visibilitychange', () => clearTimeout(timer), { once: true });
    window.location.href = `vokve://${clean}`;
  };
  return (
    <button type="button" onClick={open} className="btn btn-primary btn-lg w-full sm:w-auto">
      <Smartphone className="size-4" aria-hidden="true" />
      Open in the VOKVE app
    </button>
  );
}
