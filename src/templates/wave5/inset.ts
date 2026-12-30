/*
 * Prints on photos: every slide is a photo to its edges, always darkened and mostly black and white,
 * and a white-bordered print lies over every join. The
 * print belongs to the slide on its right and reaches back over the one before, so any order of slides works.
 * Only its edge reaches over: the join stays out of the middle of the print, where a face would be.
 * Prints keep to the sides and the lower half: the upper middle of a ground is where its face usually is.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import { BADGE, UNIT, captions, endField, note, serif, serifIt, slide, titleField, type Pic, type Words } from './strip-a';

const WHITE = '#FFFFFF';
const ground = (p: number, dim: number, bw = false): Pic => ({ p, x: 0, y: 0, w: 360, h: 450, over: true, dim, bw, low: 0.6 });
const print = (p: number, x: number, y: number, w: number, h: number, rot: number, more: Partial<Pic> = {}): Pic => ({ p, x, y, w, h, rot, edge: 7, sh: 1.3, over: true, ...more });
const cap = (x: number, y: number, w: number, more: Partial<Words> = {}): Words => ({ k: 'note', x, y, w, font: serifIt, size: 16, min: 12, lines: 2, lead: 1.1, col: WHITE, up: true, shade: 0.5, over: true, hi: 0.76, ...more });

type Box = [number, number, number, number];

/** `safe`: the copy in which the prints are smaller and lower, so faces show. The two differ in these numbers only. */
function make(safe: boolean) {
  const at = (was: Box, now: Box): Box => (safe ? now : was);
  const coverSlide = slide({
    fixed: [0, 1],
    pics: [ground(0, 0.34, true), print(1, ...at([44, 62, 214, 274], [22, 206, 124, 158]), -2, { edge: 10 })],
    fields: [titleField('Little things, big days')],
    words: [{ k: 'title', x: 34, y: 398, w: 236, font: serif, size: 23, min: 15, lines: 2, lead: 1.02, col: WHITE, shade: 0.5, over: true, start: 0.3, hi: 0.78 }],
  });
  const a = slide({ pics: [ground(0, 0.4, true), print(1, ...at([-18, 188, 150, 194], [-18, 272, 126, 126]), 3)], fields: [note], words: [cap(24, 424, 300)] });
  const b = slide({ pics: [ground(0, 0.44, true), print(1, ...at([-117, 42, 134, 134], [-96, 262, 108, 108]), -4, { foot: safe ? 20 : 22 }), print(2, ...at([126, 202, 196, 200], [204, 286, 126, 126]), 2, { edge: safe ? 8 : 9 })] });
  const c = slide({ pics: [ground(0, 0.4, true), print(1, ...at([-16, 56, 128, 166], [-16, 272, 126, 126]), -3)], fields: [note], words: [cap(24, 424, 300)] });
  const d = slide({ pics: [ground(0, 0.52), print(1, ...at([-138, 190, 156, 196], [-104, 270, 122, 122]), 4), print(2, ...at([60, 262, 118, 118], [48, 308, 92, 92]), -3, { foot: safe ? 18 : 20, bw: true }), print(3, ...at([172, 214, 132, 164], [210, 288, 122, 122]), 3)] });
  const endSlide = slide({
    fixed: [2, 3],
    pics: [ground(0, 0.3, true), print(1, ...at([-18, 176, 146, 190], [-18, 256, 126, 126]), -3)],
    fields: [endField('Till the next one')],
    words: [{ ...cap(336, 420, 210), k: 'end', font: serif, size: 21, min: 14, align: 'right' }],
  });

  return defineSeq({
    id: safe ? 'w5-inset-b' : 'w5-inset',
    name: 'Prints on photos',
    nameHi: 'फ़ोटो पर प्रिंट',
    categories: ['carousel', 'friends', 'travel'],
    light: false,
    duration: 4,
    accents: ['#FFFFFF'],
    seq: {
      own: true,
      head: [coverSlide],
      body: [a, b, c, d],
      tail: [endSlide],
      min: 1,
      max: 8,
      def: 4,
      fixed: 4,
      fixedSamples: ['friends-citylights', 'kulhad-chai', 'silhouette-window', 'hands-linked'],
      samplePool: ['friends-beach-backs', 'bangles-hands', 'delhi-lane', 'dupatta-turned', 'vintage-then', 'friends-roadtrip', 'mehendi-hands', 'monsoon-rain', 'sand-feet', 'friends-dhaba', 'road-trip-feet', 'concert-crowd'],
      unit: UNIT,
      badge: BADGE(1, 8),
      bank: captions(0),
      copy: {
        hinglish: { title: 'Chhoti baatein, bade din', end: 'Agli baar tak' },
        hindi: { title: 'छोटी बातें, बड़े दिन', end: 'अगली बार तक' },
      },
    },
  });
}
export const insetTpl = make(false);
export const insetSafeTpl = make(true);
export const insetCopy = { hinglish: insetTpl.copy!.hinglish!, hindi: hindiCopy(insetTpl) };
