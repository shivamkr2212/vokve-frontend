import type { Festival } from '@/lib/content/schemas';

/**
 * Each festival's colours, the one place they live. The garland, the
 * floating pieces, the greeting and a banner in the "festive" style all
 * draw from here, so a look is one palette everywhere it shows.
 *
 *   colours  the pieces and the garland, in turn
 *   accent   one colour that reads on the paper and on the dark page: the
 *            greeting's glyph and a festive banner's background
 *   onAccent the text on that background
 */
export type Palette = { colours: string[]; accent: string; onAccent: string; label: string };

export const PALETTES: Record<Festival, Palette> = {
  newyear: { colours: ['#d4a017', '#f1d48a', '#e50000', '#a8a8b3', '#1f1b16'], accent: '#b8860b', onAccent: '#ffffff', label: 'New Year' },
  republic: { colours: ['#ff9933', '#ffffff', '#138808', '#000080'], accent: '#e67e00', onAccent: '#ffffff', label: 'Republic Day' },
  independence: { colours: ['#ff9933', '#ffffff', '#138808', '#000080'], accent: '#138808', onAccent: '#ffffff', label: 'Independence Day' },
  holi: { colours: ['#ff3d8b', '#ffc21a', '#2fbf71', '#2f80ff', '#8b5cf6', '#ff7a1a'], accent: '#d6246e', onAccent: '#ffffff', label: 'Holi' },
  eid: { colours: ['#0f7a5c', '#c99a2e', '#0b4f6c', '#e9d8a6'], accent: '#0f7a5c', onAccent: '#ffffff', label: 'Eid' },
  diwali: { colours: ['#f59e0b', '#ea580c', '#fbbf24', '#9f1239', '#3f7d2c'], accent: '#c2410c', onAccent: '#ffffff', label: 'Diwali' },
  christmas: { colours: ['#c8102e', '#146b3a', '#d4a017', '#dfe8f1'], accent: '#b3122d', onAccent: '#ffffff', label: 'Christmas' },
  celebration: { colours: ['#e50000', '#b58a2b', '#1f1b16', '#efe9df'], accent: '#c40000', onAccent: '#ffffff', label: 'Celebration' },
};

/** A CSS gradient across a festival's colours, for a festive banner or a highlighted word. */
export function festiveGradient(festival: Festival): string {
  const colours = PALETTES[festival].colours.filter(colour => colour !== '#ffffff' && colour !== '#1f1b16');
  return `linear-gradient(90deg, ${colours.join(', ')})`;
}
