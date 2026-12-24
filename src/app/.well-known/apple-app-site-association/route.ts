import { APP_LINK_PATHS, IOS_APP_ID } from '@/lib/appLinks';

/** iOS Universal Links: lets VOKVE open https://vokve.com/p/… itself (RULES WB4). */
export function GET() {
  return Response.json(
    {
      applinks: {
        details: [{ appIDs: [IOS_APP_ID], components: APP_LINK_PATHS.map(path => ({ '/': path, comment: 'A product shared from the app' })) }],
      },
      webcredentials: { apps: [IOS_APP_ID] },
    },
    { headers: { 'Cache-Control': 'public, max-age=3600' } },
  );
}
