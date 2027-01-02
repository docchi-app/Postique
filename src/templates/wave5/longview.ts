/*
 * Long view: full-height photos side by side with a thin white line between them, cut where the swipe is not, colour next to black and
 * white. The next photo always shows at the edge, and one fills nearly two slides, so the post scrolls like one long picture. The words are small and few, low on the photos.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { BADGE, UNIT, captions, endField, fade, note, plain, sans, serif, slide, subField, titleField, type Words } from './strip-a';

const WHITE = '#FFFFFF';
const H = 450;
/** The same fade along the whole strip, on every slide, so it never shows an edge at a join. */
const low = (a: SlideArgs) => fade(a.ctx, a.x, 150, 0.62);
const cap: Words = { k: 'note', x: 24, y: 424, w: 250, font: sans, size: 11, min: 11, col: WHITE, up: true, shade: 0.5, over: true };

/** The white line between photos. */
const gut = 5;
const run = (p: number, x: number, w: number, bw = false, y = 0, h = H) => ({ p, x, y, w, h, flow: true, gut, bw });

/** `safe`: the copy in which the long photos stop where faces stay whole. The two differ in these numbers only. */
function make(safe: boolean) {
  const coverSlide = slide({
    fixed: [0, 1],
    pics: [run(0, 0, 306), { p: 1, x: 306 + gut, y: 0, w: 250, h: H, bw: true }],
    fields: [titleField('The long view'), subField('A few days, start to finish')],
    mid: low,
    words: [
      { k: 'title', x: 22, y: 408, w: 262, font: serif, size: 27, min: 18, lead: 1, col: WHITE, up: true, shade: 0.55, over: true, start: 0.3, hi: 0.8 },
      { ...cap, k: 'sub', x: 22, y: 427, w: 262, lines: 1 },
    ],
  });
  const a = slide({ pics: [run(0, 201, 300)], fields: [note], mid: low, words: [{ ...cap, x: 226, w: 112, over: false }] });
  /** Two, one over the other, up to the join. */
  const b = slide({ pics: [run(0, 146, 209, false, 0, 262), run(1, 146, 209, true, 262 + gut, 183)], mid: low });
  /** The long one: a slide and most of the next. */
  const c = slide({ pics: [run(0, 0, safe ? 500 : 575)], fields: [note], mid: low, words: [cap] });
  /** Ends with its white line at the join, as `b` does. */
  const d = slide({ pics: [run(0, safe ? 145 : 220, safe ? 210 : 135, true)], mid: low });
  const e = slide({ pics: [run(0, 145, 140), { p: 1, x: 285 + gut, y: 0, w: safe ? 220 : 270, h: H }], mid: low });
  const endSlide = slide({
    fixed: [2],
    pics: [run(0, 40, 320)],
    fields: [endField('That was all of it')],
    mid: low,
    words: [{ k: 'end', x: 338, y: 424, w: 170, font: serif, size: 20, min: 13, lead: 1.05, col: WHITE, up: true, align: 'right', shade: 0.55, hi: 0.8 }],
  });

  return defineSeq({
    id: safe ? 'w5-long-view-b' : 'w5-long-view',
    name: 'Long view',
    nameHi: 'लंबा नज़ारा',
    categories: ['carousel', 'travel', 'friends'],
    light: false,
    duration: 4,
    accents: ['#FFFFFF', '#F1ECE2', '#111213'],
    seq: {
      own: true,
      head: [coverSlide],
      body: [a, b, c, d, e],
      tail: [endSlide],
      min: 1,
      max: 8,
      def: 5,
      fixed: 3,
      before: (ctx, w, h, accent) => plain(ctx, w, h, accent),
      fixedSamples: ['goa-beach-wide', 'dupatta-turned', 'friends-roadtrip'],
      samplePool: ['bangles-hands', 'vintage-then', 'friends-citylights', 'silhouette-window', 'friends-beach-backs', 'sand-feet', 'friends-dhaba', 'monsoon-rain', 'concert-crowd', 'hands-linked', 'road-trip-feet'],
      unit: UNIT,
      badge: BADGE(1, 8),
      bank: captions(3),
      copy: {
        hinglish: { title: 'Lamba safar', sub: 'Kuch din, shuru se ant tak', end: 'Bas itna hi tha' },
        hindi: { title: 'लंबा नज़ारा', sub: 'कुछ दिन, शुरू से आख़िर तक', end: 'बस इतना ही था' },
      },
    },
  });
}
export const longViewTpl = make(false);
export const longViewSafeTpl = make(true);
export const longViewCopy = { hinglish: longViewTpl.copy!.hinglish!, hindi: hindiCopy(longViewTpl) };
