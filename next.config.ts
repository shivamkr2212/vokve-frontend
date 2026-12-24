import path from 'node:path';
import type { NextConfig } from 'next';

/** Headers every page carries. No CSP yet: the theme script is inline (see layout.tsx). */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
];

const isDev = process.env.NODE_ENV !== 'production';

/**
 * The member area's Content Security Policy (RULES WB1). Scripts only from
 * this site and the three sign-in providers; the page may talk only to this
 * site and those providers, so even an injected script has nowhere to send
 * what it reads (and the session cookie is HttpOnly — there is nothing for
 * it to read). No nonce: Cache Components prerender each page's shell, and
 * a prerendered shell cannot carry a per-request nonce.
 */
const memberCsp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://accounts.google.com/gsi/client https://appleid.cdn-apple.com https://connect.facebook.net`,
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src 'self' https://accounts.google.com/gsi/ https://*.facebook.com https://appleid.apple.com${isDev ? ' ws: wss:' : ''}`,
  'frame-src https://accounts.google.com/gsi/ https://*.facebook.com https://appleid.apple.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self' https://appleid.apple.com https://*.facebook.com",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ['upgrade-insecure-requests']),
].join('; ');

/** Signed-in pages: never cached anywhere but this browser, never indexed. */
const memberHeaders = [
  { key: 'Content-Security-Policy', value: memberCsp },
  { key: 'Cache-Control', value: 'private, no-store' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  // Google's sign-in popup needs to talk back to this page.
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  turbopack: {
    // The app repo above has its own lockfile; this site is its own root.
    root: path.join(__dirname),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/account', headers: memberHeaders },
      { source: '/account/:path*', headers: memberHeaders },
      { source: '/sign-in', headers: memberHeaders },
      // The share landing reads the visitor's session to offer "Buy on the website".
      { source: '/p/:path*', headers: [{ key: 'Content-Security-Policy', value: memberCsp }] },
      // The App Links / Universal Links files are JSON whatever their name says.
      { source: '/.well-known/apple-app-site-association', headers: [{ key: 'Content-Type', value: 'application/json' }] },
    ];
  },
};

export default nextConfig;
