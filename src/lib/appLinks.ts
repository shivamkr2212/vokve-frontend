/**
 * What lets a shared VOKVE link open the app (RULES WB4): Android's Digital
 * Asset Links and Apple's app-site association, both served from this
 * domain. Each names the app and, for Android, the certificates it is
 * signed with — Play App Signing's key and the upload key from the Play
 * Console (App integrity), set in `ANDROID_APP_CERT_SHA256`, comma-separated.
 */

export const ANDROID_PACKAGE = process.env.ANDROID_PACKAGE?.trim() || 'com.vokve.fitness';
export const IOS_APP_ID = process.env.IOS_APP_ID?.trim() || 'ZL38K343UT.com.vokve.fitness';

/** The debug keystore's, so a development build opens links too. */
const DEBUG_CERT = 'FA:C6:17:45:DC:09:03:78:6F:B9:ED:E6:2A:96:2B:39:9F:73:48:F0:BB:6F:89:9B:83:32:66:75:91:03:3B:9C';

export function androidCertFingerprints(): string[] {
  const given = (process.env.ANDROID_APP_CERT_SHA256 ?? '')
    .split(',')
    .map(v => v.trim().toUpperCase())
    .filter(Boolean);
  const listed = given.filter(v => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(v));
  // Said at build time: a fingerprint left out means shared links quietly open the browser instead.
  for (const bad of given.filter(v => !listed.includes(v))) {
    console.warn(`ANDROID_APP_CERT_SHA256: "${bad.slice(0, 20)}…" is not a SHA-256 fingerprint (AA:BB:… , 32 pairs) and is left out of assetlinks.json.`);
  }
  return [...new Set([...listed, DEBUG_CERT])];
}

/** The paths that open the app: shared products. */
export const APP_LINK_PATHS = ['/p/*'];
