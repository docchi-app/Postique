/*
 * By hand: one big photo with a large handwritten word across its foot, then loose prints on warm paper: tilted, overlapping, held with
 * a little tape, lying over the joins. The handwriting is the only loud thing.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { lum, soften } from '../wave0/kit';
import { BADGE, UNIT, captions, endField, hand, inkOn, note, plain, slide, subField, titleField, type Pic, type Words } from './strip-a';

const TAPE = 'rgba(226,214,184,0.82)';
const print = (p: number, x: number, y: number, w: number, h: number, rot: number, more: Partial<Pic> = {}): Pic => ({ p, x, y, w, h, rot, edge: 7, sh: 1, over: true, ...more });
const quiet = (a: SlideArgs) => soften(inkOn(a.accent), a.accent, 0.82);
const line = (x: number, y: number, w: number, more: Partial<Words> = {}): Words => ({ k: 'note', x, y, w, font: hand, size: 19, min: 14, lines: 3, lead: 1.05, col: quiet, hi: 0.72, ...more });

const coverSlide = slide({
  fixed: [0, 1],
  pics: [
    { p: 0, x: 0, y: 0, w: 318, h: 450, low: 0.84 },
    print(1, 296, 66, 150, 194, 4, { bw: true, tape: TAPE }),
  ],
  fields: [titleField('These days'), subField('a few I wanted to keep')],
  words: [
    { k: 'title', x: 20, y: 391, w: 284, font: hand, size: 62, min: 24, lines: 2, lead: 0.74, col: '#FFFFFF', up: true, shade: 0.5, over: true, start: 0.3, hi: 0.62 },
    { k: 'sub', x: 24, y: 424, w: 276, font: hand, size: 18, min: 14, lines: 1, col: '#FFFFFF', shade: 0.5, over: true, hi: 0.72 },
  ],
});
/** A small pile: one large, one tucked over its corner, the caption in the space above. */
const a = slide({ pics: [print(0, 128, 118, 196, 252, -3), print(1, 292, 268, 118, 118, 5, { foot: 18 })], fields: [note], words: [line(136, 62, 196)] });
/** Mostly paper, and a big one leaving over the join. */
const b = slide({ pics: [print(0, 92, 74, 84, 108, -5, { bw: true }), print(1, 236, 52, 256, 326, 2, { tape: TAPE })], fields: [note], words: [line(70, 318, 130)] });
/** Three, overlapping. */
const c = slide({
  pics: [print(0, 166, 214, 132, 170, 4, { bw: true }), print(1, 168, 34, 150, 150, -4, { foot: 20 }), print(2, 294, 124, 176, 226, -2)],
});
const d = slide({ pics: [print(0, 132, 58, 208, 280, 3, { tape: TAPE })], fields: [note], words: [line(136, 398, 200, { lines: 2 })] });
const endSlide = slide({
  fixed: [2],
  pics: [print(0, 162, 96, 152, 152, -3, { foot: 26 })],
  fields: [endField('more soon')],
  words: [{ k: 'end', x: 238, y: 354, w: 220, font: hand, size: 38, min: 20, lines: 2, lead: 0.95, col: quiet, align: 'center', over: true, hi: 0.66 }],
});

export const byHandTpl = defineSeq({
  id: 'w5-by-hand',
  name: 'By hand',
  nameHi: 'हाथ से लिखा',
  categories: ['carousel', 'friends', 'birthday'],
  light: (accent) => lum(accent) > 0.35,
  duration: 4,
  accents: ['#EFEAE0', '#E4E2DD', '#D9D3C4', '#1C1B1A'],
  seq: {
    own: true,
    head: [coverSlide],
    body: [a, b, c, d],
    tail: [endSlide],
    min: 1,
    max: 8,
    def: 4,
    fixed: 3,
    fixedSamples: ['friends-beach-backs', 'dupatta-turned', 'hands-linked'],
    samplePool: ['friends-sunset-backs', 'mehendi-hands', 'sand-feet', 'friends-roadtrip', 'vintage-then', 'friends-dhaba', 'silhouette-window', 'bangles-hands', 'road-trip-feet', 'monsoon-rain', 'concert-crowd'],
    unit: UNIT,
    badge: BADGE(1, 8),
    bank: captions(2),
    before: (ctx, w, h, accent) => plain(ctx, w, h, accent),
    copy: {
      hinglish: { title: 'Ye din', sub: 'jo sambhal ke rakhne hain', end: 'aur bhi aayenge' },
      hindi: { title: 'ये दिन', sub: 'जो सँभाल कर रखने हैं', end: 'और भी आएँगे' },
    },
  },
});
export const byHandCopy = { hinglish: byHandTpl.copy!.hinglish!, hindi: hindiCopy(byHandTpl) };
