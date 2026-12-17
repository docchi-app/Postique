import type { Vibe } from './types';

/** The four vibes (mockup `GLY` / `.cov.v-*`): a glyph (24-box strokes) and the gradient of its cover. Order = the chip order. */
export const VIBES: { id: Vibe; glyph: string; from: string; to: string; en: string; hi: string; words: string }[] = [
  {
    id: 'desi',
    glyph: '<ellipse cx="12" cy="6.5" rx="7" ry="2.8"/><path d="M5 6.5v10c0 1.6 3.1 2.9 7 2.9s7-1.3 7-2.9v-10"/><path d="M5 11.5c2 1.3 12 1.3 14 0"/>',
    from: '#ff9a3c',
    to: '#c2185b',
    en: 'Bollywood & Punjabi',
    hi: 'बॉलीवुड और पंजाबी',
    words: 'bollywood punjabi desi dhol bhangra',
  },
  {
    id: 'lofi',
    glyph: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    from: '#7b8cff',
    to: '#33306e',
    en: 'Lo-fi & chill',
    hi: 'लो-फ़ाई और चिल',
    words: 'lofi lo-fi chill relax',
  },
  {
    id: 'edm',
    glyph: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    from: '#13e2ff',
    to: '#6a3dff',
    en: 'EDM & hype',
    hi: 'ईडीएम और हाइप',
    words: 'edm hype party trap dance',
  },
  {
    id: 'dev',
    glyph: '<path d="M3 13.5c2 4.5 16 4.5 18 0z"/><path d="M12 10.5c-2.2-2-1.2-5.2 0-7.5 1.2 2.3 2.2 5.5 0 7.5z"/>',
    from: '#ffd166',
    to: '#e0612a',
    en: 'Devotional & festive',
    hi: 'भक्ति और त्योहार',
    words: 'devotional festive bhakti kirtan aarti diwali',
  },
];

export const vibeOf = (id: Vibe | undefined) => VIBES.find((v) => v.id === id);
