import { ANDROID_PACKAGE, androidCertFingerprints } from '@/lib/appLinks';

/** Android App Links: lets VOKVE open https://vokve.com/p/… itself (RULES WB4). */
export function GET() {
  return Response.json(
    [
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: { namespace: 'android_app', package_name: ANDROID_PACKAGE, sha256_cert_fingerprints: androidCertFingerprints() },
      },
    ],
    { headers: { 'Cache-Control': 'public, max-age=3600' } },
  );
}
