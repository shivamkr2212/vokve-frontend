'use client';

import { LoaderCircle } from 'lucide-react';
import Script from 'next/script';
import { useCallback, useEffect, useRef, useState, useTransition } from 'react';
import { signInWithProvider, type SignInState } from '@/app/sign-in/actions';
import type { WebConfig } from '@/lib/member/public';

/**
 * Google, Apple and Facebook, as the app offers them. Each provider's own
 * script draws or opens its sign-in and hands back a proof (an ID token or
 * an access token); the proof goes to the website's server, which gives it
 * to the API to verify — so a forged one gets nowhere. Nothing from the
 * provider is kept in the browser.
 */

interface GoogleId {
  initialize(options: {
    client_id: string;
    callback: (answer: { credential?: string }) => void;
    ux_mode?: 'popup';
    auto_select?: boolean;
    itp_support?: boolean;
    use_fedcm_for_button?: boolean;
    context?: 'signin';
  }): void;
  renderButton(element: HTMLElement, options: Record<string, string | number>): void;
}

interface AppleAuth {
  init(options: { clientId: string; scope: string; redirectURI: string; state: string; nonce: string; usePopup: boolean }): void;
  signIn(): Promise<{
    authorization: { id_token: string; code: string; state?: string };
    user?: { name?: { firstName?: string; lastName?: string }; email?: string };
  }>;
}

interface FacebookSdk {
  init(options: { appId: string; cookie: boolean; xfbml: boolean; version: string }): void;
  login(callback: (answer: { authResponse?: { accessToken?: string } | null; status?: string }) => void, options: { scope: string }): void;
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
    AppleID?: { auth: AppleAuth };
    FB?: FacebookSdk;
  }
}

const FACEBOOK_GRAPH_VERSION = 'v21.0';

function randomHex(bytes: number): string {
  const values = crypto.getRandomValues(new Uint8Array(bytes));
  return Array.from(values, v => v.toString(16).padStart(2, '0')).join('');
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), v => v.toString(16).padStart(2, '0')).join('');
}

export function SocialButtons({ config, next, onResult }: { config: WebConfig; next: string; onResult: (state: SignInState) => void }) {
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<'google' | 'apple' | 'facebook' | null>(null);
  const googleSlot = useRef<HTMLDivElement>(null);
  const [googleReady, setGoogleReady] = useState(false);
  const [appleReady, setAppleReady] = useState(false);
  const [facebookReady, setFacebookReady] = useState(false);

  const send = useCallback(
    (provider: 'google' | 'apple' | 'facebook', proof: Record<string, string | undefined>) => {
      setBusy(provider);
      start(async () => {
        // On success the action redirects; only a refusal comes back.
        const result = await signInWithProvider({ provider, ...proof }, next);
        setBusy(null);
        onResult(result);
      });
    },
    [next, onResult],
  );

  // Google draws its own button (its rules), into our slot, once its script is in.
  useEffect(() => {
    const google = window.google;
    if (!googleReady || !google || !config.google || !googleSlot.current) return;
    google.accounts.id.initialize({
      client_id: config.google.clientId,
      callback: answer => {
        if (answer.credential) send('google', { idToken: answer.credential });
      },
      ux_mode: 'popup',
      auto_select: false,
      itp_support: true,
      use_fedcm_for_button: true,
      context: 'signin',
    });
    const chosen = document.documentElement.dataset.theme;
    const dark = chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    google.accounts.id.renderButton(googleSlot.current, {
      type: 'standard',
      theme: dark ? 'filled_black' : 'outline',
      size: 'large',
      text: 'continue_with',
      shape: 'rectangular',
      logo_alignment: 'center',
      width: Math.min(400, googleSlot.current.offsetWidth || 320),
    });
  }, [googleReady, config.google, send]);

  const facebookLoaded = () => {
    if (!config.facebook || !window.FB) return;
    window.FB.init({ appId: config.facebook.appId, cookie: false, xfbml: false, version: FACEBOOK_GRAPH_VERSION });
    setFacebookReady(true);
  };

  const apple = async () => {
    if (!config.apple || !window.AppleID) return;
    // Apple puts the SHA-256 of the nonce in its token; the API is given the
    // raw nonce and checks the two match, as it does for the iPhone.
    const raw = randomHex(32);
    try {
      window.AppleID.auth.init({
        clientId: config.apple.servicesId,
        scope: 'name email',
        redirectURI: config.apple.redirectUri,
        state: randomHex(16),
        nonce: await sha256Hex(raw),
        usePopup: true,
      });
      setBusy('apple');
      const answer = await window.AppleID.auth.signIn();
      send('apple', {
        idToken: answer.authorization.id_token,
        nonce: raw,
        givenName: answer.user?.name?.firstName,
        familyName: answer.user?.name?.lastName,
      });
    } catch (error) {
      setBusy(null);
      const reason = (error as { error?: string })?.error;
      if (reason !== 'popup_closed_by_user' && reason !== 'user_cancelled_authorize') {
        onResult({ ok: false, message: 'Apple sign-in did not finish. Please try again.' });
      }
    }
  };

  const facebook = () => {
    if (!window.FB) return;
    setBusy('facebook');
    window.FB.login(
      answer => {
        const token = answer.authResponse?.accessToken;
        if (token) send('facebook', { accessToken: token });
        else setBusy(null);
      },
      { scope: 'public_profile,email' },
    );
  };

  if (!config.google && !config.apple && !config.facebook) return null;

  const spinner = <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />;

  return (
    <div className="space-y-3">
      {config.google ? (
        <>
          <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setGoogleReady(true)} />
          <div className="relative flex min-h-11 justify-center">
            {/*
              Google draws its button in a light iframe. On a dark page Chrome
              backs a cross-origin iframe whose color scheme differs with
              solid white, a box round the button; a light scheme here keeps
              it transparent. The button's own theme still follows the page.
            */}
            <div ref={googleSlot} className="w-full [color-scheme:light] [&>div]:mx-auto" aria-label="Continue with Google" />
            {!googleReady ? <span className="btn btn-secondary absolute inset-0 w-full">Continue with Google</span> : null}
            {busy === 'google' && pending ? (
              <span className="absolute inset-0 grid place-items-center rounded-control bg-surface/80">{spinner}</span>
            ) : null}
          </div>
        </>
      ) : null}
      {config.apple ? (
        <>
          <Script
            src="https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js"
            strategy="afterInteractive"
            onReady={() => setAppleReady(true)}
          />
          <button type="button" className="btn btn-lg w-full bg-ink text-bg hover:opacity-90 disabled:opacity-50" onClick={apple} disabled={!appleReady || busy !== null}>
            {busy === 'apple' ? spinner : <AppleMark />}
            Continue with Apple
          </button>
        </>
      ) : null}
      {config.facebook ? (
        <>
          <Script src="https://connect.facebook.net/en_US/sdk.js" strategy="afterInteractive" crossOrigin="anonymous" onReady={facebookLoaded} />
          <button
            type="button"
            className="btn btn-lg w-full bg-[#1877f2] text-white hover:opacity-90 disabled:opacity-50"
            onClick={facebook}
            disabled={!facebookReady || busy !== null}
          >
            {busy === 'facebook' ? spinner : <FacebookMark />}
            Continue with Facebook
          </button>
        </>
      ) : null}
    </div>
  );
}

function AppleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden="true">
      <path d="M16.37 12.62c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.27-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66zM14.1 5.86c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.66 1.37-.58.67-1.09 1.75-.96 2.79 1.02.08 2.05-.52 2.68-1.27z" />
    </svg>
  );
}

function FacebookMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4.5" fill="currentColor" aria-hidden="true">
      <path d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.25h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
    </svg>
  );
}
