/*
 * One tone: soft-cornered tiles of uneven size, close together on one deep colour. The large tiles run on
 * across a join; beside the small ones the join falls in the gap, so no small photo is cut. The colour shows as a few quiet blocks where a tile is missing.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { lum, soften } from '../wave0/kit';
import { BADGE, UNIT, captions, endField, inkOn, mono, note, plain, serif, slide, subField, titleField, type Pic, type Words } from './strip-a';

const G = 6;
const tile = (p: number, x: number, y: number, w: number, y1: number, bw = false): Pic => ({ p, x, y, w, h: y1 - y, r: 9, bw });
const ink = (a: SlideArgs) => inkOn(a.accent, '#1D1C1A', '#F6F0E6');
const quiet = (a: SlideArgs) => soften(ink(a), a.accent, 0.78);
const cap = (x: number, y: number, w: number, more: Partial<Words> = {}): Words => ({ k: 'note', x, y, w, font: serif, size: 17, min: 12, lines: 3, lead: 1.08, col: ink, hi: 0.76, ...more });

const coverSlide = slide({
  gap: G,
  fixed: [0, 1, 2],
  pics: [tile(0, 20, 20, 372, 372), tile(1, 398, 20, 112, 214, true), tile(2, 398, 220, 112, 430)],
  fields: [titleField('One of those weeks'), subField('kept in order')],
  words: [
    { k: 'title', x: 22, y: 406, w: 284, font: serif, size: 24, min: 15, lines: 1, col: ink, start: 0.3, hi: 0.78 },
    { k: 'sub', x: 22, y: 425, w: 284, font: mono, size: 11, min: 11, lines: 1, col: quiet },
  ],
});
const a = slide({ gap: G, pics: [tile(0, 124, 96, 233, 430), tile(1, 363, 20, 177, 250), tile(2, 363, 256, 177, 430, true)], fields: [note], words: [cap(130, 44, 200, { lines: 2 })] });
const b = slide({ gap: G, pics: [tile(0, 186, 20, 126, 160, true), tile(1, 186, 166, 126, 430), tile(2, 318, 20, 276, 352)] });
const c = slide({ gap: G, pics: [tile(0, 240, 20, 117, 118), tile(1, 240, 124, 117, 248, true), tile(2, 240, 254, 117, 352), tile(3, 363, 20, 201, 430)], fields: [note], words: [cap(24, 388, 300, { lines: 2 })] });
const d = slide({ gap: G, pics: [tile(0, 210, 20, 147, 190), tile(1, 210, 196, 147, 430, true), tile(2, 363, 20, 131, 300)] });
const endSlide = slide({
  gap: G,
  fixed: [3],
  pics: [tile(0, 140, 20, 200, 300)],
  fields: [endField('Same again next week')],
  words: [{ k: 'end', x: 142, y: 334, w: 196, font: serif, size: 22, min: 15, lines: 2, lead: 1.05, col: ink, hi: 0.78 }],
});

export const toneTpl = defineSeq({
  id: 'w5-tone',
  name: 'One tone',
  nameHi: 'एक रंग',
  categories: ['carousel', 'grids', 'recap'],
  light: (accent) => lum(accent) > 0.35,
  duration: 4,
  accents: ['#3E141B', '#1F2D27', '#1C2632', '#E9E1D4'],
  seq: {
    own: true,
    head: [coverSlide],
    body: [a, b, c, d],
    tail: [endSlide],
    min: 1,
    max: 8,
    def: 4,
    fixed: 4,
    fixedSamples: ['mehendi-hands', 'dupatta-turned', 'friends-sunset-backs', 'friends-citylights'],
    samplePool: ['friends-roadtrip', 'bangles-hands', 'silhouette-window', 'sand-feet', 'friends-beach-backs', 'friends-dhaba', 'vintage-then', 'hands-linked', 'road-trip-feet', 'monsoon-rain', 'concert-crowd'],
    unit: UNIT,
    badge: BADGE(1, 8),
    bank: captions(6),
    before: (ctx, w, h, accent) => plain(ctx, w, h, accent),
    copy: {
      hinglish: { title: 'Aisa bhi tha ek hafta', sub: 'sab ek saath', end: 'Agle hafte phir' },
      hindi: { title: 'ऐसा भी था एक हफ़्ता', sub: 'सब एक साथ', end: 'अगले हफ़्ते फिर' },
    },
  },
});
export const toneCopy = { hinglish: toneTpl.copy!.hinglish!, hindi: hindiCopy(toneTpl) };
