/*
 * Magazine: a quiet photo issue. A tall cover picture under a small masthead, then uneven spreads: one big, one small, a column of white,
 * a short serif line, page numbers at the foot, and one picture that fills the page to the edges.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { lum, soften } from '../wave0/kit';
import { BADGE, UNIT, captions, comesIn, endField, fade, inkOn, mono, note, plain, serif, serifIt, slide, subField, titleField, type Pic, type Words } from './strip-a';

const ink = (a: SlideArgs) => inkOn(a.accent);
const quiet = (a: SlideArgs) => soften(inkOn(a.accent), a.accent, 0.68);
const at = (p: number, x: number, y: number, w: number, h: number, more: Partial<Pic> = {}): Pic => ({ p, x, y, w, h, ...more });
const story = (x: number, y: number, w: number, more: Partial<Words> = {}): Words => ({ k: 'note', x, y, w, font: serifIt, size: 21, min: 14, lines: 4, lead: 1.08, col: ink, hi: 0.76, ...more });

/** The page number, at the outer foot; it steps aside when a picture from the page before lies there. */
function folio(a: SlideArgs, col = quiet(a), y0 = 422) {
  const { ctx } = a;
  ctx.font = mono(9);
  ctx.fillStyle = col;
  ctx.textAlign = 'left';
  const l = comesIn(a, y0, 440);
  ctx.fillText(String(a.i + 1).padStart(2, '0'), a.x + Math.max(24, l ? l + 14 : 0), 434);
}

const coverSlide = slide({
  fixed: [0, 1],
  pics: [at(0, 24, 70, 282, 356), at(1, 324, 70, 172, 226, { bw: true })],
  fields: [titleField('Notes from the good days'), subField('Issue one')],
  words: [
    { k: 'title', x: 24, y: 48, w: 206, font: serif, size: 25, min: 15, lines: 1, col: ink, start: 0.3, hi: 0.8 },
    { k: 'sub', x: 306, y: 47, w: 70, font: mono, size: 11, min: 11, lines: 1, col: quiet, align: 'right' },
  ],
});
/** A line at the top, a middling picture under it, a tall one over the join. */
const a = slide({ pics: [at(0, 168, 214, 146, 182), at(1, 330, 24, 214, 372)], fields: [note], words: [story(168, 60, 148)], top: folio });
/** Two, their right edges in line. */
const b = slide({ pics: [at(0, 212, 24, 124, 124), at(1, 204, 164, 132, 232, { bw: true })], top: folio });
/** To the edges of the page. */
const c = slide({
  pics: [{ p: 0, x: 0, y: 0, w: 360, h: 450, flow: true }],
  fields: [note],
  mid: (s) => {
    const l = comesIn(s, 1, 449);
    fade(s.ctx, s.x + l, 170, 0.66, false, 360 - l);
  },
  words: [story(24, 402, 260, { col: '#FFFFFF', shade: 0.5, up: true, lines: 2, tall: true })],
  top: (s) => folio(s, '#FFFFFF', 0),
});
/** A small one beside a wide one that leaves over the join; when a picture comes in from the left there is no room beside, so it goes above. */
const d = slide({ pics: [at(0, 164, 110, 332, 286), at(1, 24, 24, 122, 162, { bw: true })], tight: [at(0, 164, 174, 332, 222), at(1, 164, 24, 172, 136, { bw: true })], fields: [note], words: [story(164, 422, 172, { size: 17, lines: 1, min: 11, tall: true })], top: folio });
const endSlide = slide({
  open: {
    pics: [at(0, 24, 24, 252, 316)],
    words: [{ k: 'end', x: 24, y: 376, w: 252, font: serifIt, size: 22, min: 14, lines: 2, col: ink, hi: 0.76 }],
  },
  fixed: [2],
  pics: [at(0, 164, 24, 172, 230)],
  fields: [endField('To be continued')],
  words: [{ k: 'end', x: 164, y: 290, w: 172, font: serifIt, size: 22, min: 14, lines: 2, col: ink, hi: 0.76 }],
  top: folio,
});

export const magazineTpl = defineSeq({
  id: 'w5-magazine',
  name: 'Photo issue',
  nameHi: 'फ़ोटो मैगज़ीन',
  categories: ['carousel', 'recap', 'travel'],
  light: (accent) => lum(accent) > 0.35,
  duration: 4,
  accents: ['#FAF8F4', '#ECE7DC', '#E3E5E4', '#191A1B'],
  seq: {
    own: true,
    head: [coverSlide],
    body: [a, b, c, d],
    tail: [endSlide],
    min: 1,
    max: 8,
    def: 4,
    fixed: 3,
    fixedSamples: ['chai-hand', 'silhouette-window', 'road-trip-feet'],
    samplePool: ['bangles-hands', 'friends-sunset-backs', 'hands-linked', 'friends-roadtrip', 'friends-beach-backs', 'mehendi-hands', 'vintage-then', 'sand-feet', 'friends-dhaba', 'monsoon-rain'],
    unit: UNIT,
    badge: BADGE(1, 8),
    bank: captions(5),
    before: (ctx, w, h, accent) => plain(ctx, w, h, accent),
    copy: {
      hinglish: { title: 'Un dinon ki baatein', sub: 'Pehla ank', end: 'Aage aur bhi hai' },
      hindi: { title: 'उन दिनों की बातें', sub: 'पहला अंक', end: 'आगे और भी है' },
    },
  },
});
export const magazineCopy = { hinglish: magazineTpl.copy!.hinglish!, hindi: hindiCopy(magazineTpl) };
