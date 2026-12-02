/** Where the visitor's light/dark choice is kept (read by the inline script in the root layout). */
export const THEME_STORAGE_KEY = 'vokve-theme';

/**
 * Banners the visitor has closed, by key (the banner's name and a
 * fingerprint of its words). The inline script in the root layout copies
 * them onto `<html data-closed>` before the first paint, and each closable
 * banner carries a style rule that hides it while its key is there — so a
 * closed strip never flashes in and out, and changed words bring it back.
 */
export const CLOSED_STORAGE_KEY = 'vokve-closed';

/** How many closed banners are remembered; the oldest are forgotten first. */
export const CLOSED_KEEP = 40;

/** A key as it may appear in a CSS attribute selector and a space-separated list. */
export const safeBannerKey = (key: string) => key.toLowerCase().replace(/[^a-z0-9-]/g, '-').slice(0, 64);
