/*
 * Photo on photo: every slide is one photo, edge to edge, some in black and white, with a white-bordered print or a photo-booth strip
 * laid on it. The full photos change over a little past the join and the prints lie across it, so the post reads as one table of
 * pictures. Type: one large line of Caveat on the cover, captions on the white foot of the prints.
 */
import { grain } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { CLOSE, DATE, NOTE, SH, SIGN, SW, TITLE, UNIT, bankOf, fill, footShade, monthYear, onPrint, page, prevPage, print, shadow, wordsOf, type Print, type Skin, type Spot } from './strip-b';

/** Every full photo runs this far into the next slide. A slide's own may start anywhere from 0 to this, so any order of slides joins up. */
const RUN = 100;
const ground = (s: number, from: number, o: Partial<Spot> = {}): Print => ({ s, x: from, y: 0, w: SW + RUN - from, h: SH, still: true, to: SW - 12, ...o });

/** Leaves out the slide before's prints that reach in here: they lie on top of this photo, not under it. */
function around(ctx: CanvasRenderingContext2D, p: Print, reach: Spot[], paint: () => void) {
  ctx.save();
  for (const q of reach) {
    const m = new Path2D();
    m.rect(-q.w / 2, -q.h / 2, q.w, q.h);
    const all = new Path2D();
    all.rect(-SW * 2, -SH, SW * 4, SH * 2);
    all.addPath(m, new DOMMatrix().translate(q.x - SW + q.w / 2 - p.x - p.w / 2, q.y + q.h / 2 - p.y - p.h / 2).rotate(((q.rot ?? 0) * 180) / Math.PI));
    ctx.clip(all, 'evenodd');
  }
  paint();
  ctx.restore();
}
/** `shade`: a quiet darkening at the foot, under these words when there are any. */
type G = Print & { shade?: string[] };
const skin: Skin<G> = (ctx, img, p, a) => {
  if (!p.still) return print(ctx, img, p, '#FCFBF7', 0.42);
  const reach = (prevPage(a)?.photos ?? []).filter((q) => !q.still && q.x + q.w > SW - 12);
  around(ctx, p, reach, () => {
    ctx.beginPath();
    ctx.rect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.clip();
    fill(ctx, img, p);
    if (p.shade?.some((k) => a.text[k]?.trim())) footShade(ctx, p.w, SH);
    for (const q of reach) {
      ctx.save();
      ctx.translate(q.x - SW + q.w / 2 - p.x - p.w / 2, q.y + q.h / 2 - p.y - p.h / 2);
      ctx.rotate(q.rot ?? 0);
      shadow(ctx, 'rect', q.w, q.h, 10, 3.5, 'rgba(50,38,20,0.42)');
      ctx.restore();
    }
  });
};
const WHITE = '#FFFDF8';
const words = wordsOf({
  title: { en: 'all of us', hinglish: 'hum sab', hindi: 'हम सब' },
  date: monthYear,
  close: { en: 'until next time', hinglish: 'phir milenge', hindi: 'फिर मिलेंगे' },
  sign: { en: 'more from this one soon', hinglish: 'baaki photos jaldi', hindi: 'बाक़ी फ़ोटो जल्दी' },
});

const cover = words.dated(
  page<G>(skin, {
    fixed: [0, 1, 2],
    fields: [TITLE, DATE],
    photos: [
      // Starts at the edge: a face at the photo's left stays on the cover, and one in its middle ends before the large print.
      { ...ground(0, 0, { bw: true, dim: 0.1, to: 340 }), shade: ['title', 'date'] },
      { s: 1, x: 262, y: 18, w: 88, h: 100, rot: 0.045, b: 5 },
      { s: 2, x: 344, y: 214, w: 134, h: 172, rot: -0.05, b: 7, bb: 24 },
    ],
    words: [
      { key: 'title', x: 24, y: 402, up: true, w: 286, size: 66, min: 28, lines: 2, face: 'hand', weight: 500, col: WHITE },
      { key: 'date', x: 28, y: 427, w: 220, size: 11, min: 11, lines: 1, face: 'serif', col: WHITE },
    ],
  }),
);

const end = words.dated(
  page<G>(skin, {
    fixed: [3],
    fields: [CLOSE, SIGN],
    // Nothing runs on from the last slide: its photo ends with it, so the middle of the photo and its faces are in view.
    photos: [{ ...ground(0, 0, { w: SW, to: SW }), shade: ['close', 'sign'] }],
    words: [
      { key: 'close', x: 24, y: 392, up: true, w: 270, size: 40, min: 22, lines: 2, face: 'hand', weight: 500, col: WHITE },
      { key: 'sign', x: 26, y: 412, w: 210, size: 11, min: 11, lines: 1, face: 'serif', col: WHITE },
    ],
  }),
);

type Box = { x: number; y: number; w: number; h: number };

/** `safe`: the copy in which the prints are smaller and lower, so faces show. The two differ in these numbers only. */
function make(safe: boolean) {
  const at = (was: Box, now: Box) => (safe ? now : was);
  /** A caption on a print's white foot. The smaller prints take it nearly edge to edge and let it shrink further, so 4 or 5 words stay whole. */
  const caption = (p: Print, size: number) => onPrint(p, safe ? { size: 15, min: 9, w: p.w - 6 } : { size });
  const inst: Print = { s: 1, ...at({ x: 224, y: 254, w: 124, h: 158 }, { x: 250, y: 300, w: 98, h: 124 }), rot: 0.04, b: 7, bb: 30, bw: true };
  const one = page<G>(skin, {
    photos: [ground(0, 72, {}), inst],
    fields: [NOTE],
    words: [caption(inst, 16)],
  });

  const cut = { x: 66, w: 104, b: 7, bb: 2, rot: 0.03 };
  const strip = page<G>(skin, {
    photos: [
      ground(0, 90, { bw: true, dim: 0.14 }),
      { ...cut, x: 74, s: 1, y: 34, h: 122 },
      { ...cut, x: 70.5, s: 2, y: 156, h: 118 },
      { ...cut, x: 66.5, s: 3, y: 274, h: 142, bb: 26 },
    ],
    fields: [NOTE],
    words: [caption({ ...cut, x: 66.5, y: 274, h: 142, bb: 26, s: 3 }, 15)],
  });

  const wideP: Print = { s: 1, ...at({ x: 166, y: 262, w: 206, h: 158 }, { x: 222, y: 318, w: 150, h: 108 }), rot: -0.03, b: 9 };
  const wide = page<G>(skin, {
    photos: [ground(0, 96), wideP],
    fields: [],
    words: [],
  });

  /** At the side: the middle of the ground is where its faces are. */
  const tallP: Print = { s: 1, ...at({ x: 242, y: 236, w: 108, h: 156 }, { x: 252, y: 304, w: 96, h: 124 }), rot: -0.02, b: 7, bb: 30 };
  const tall = page<G>(skin, {
    photos: [ground(0, 36, { bw: true, dim: 0.2 }), tallP],
    fields: [NOTE],
    words: [caption(tallP, 15)],
  });

  return defineSeq({
    id: safe ? 'w5-over-b' : 'w5-over',
    name: 'Photo on photo',
    nameHi: 'फ़ोटो पर फ़ोटो',
    categories: ['carousel', 'friends', 'travel'],
    light: false,
    duration: 4,
    accents: ['#14110E'],
    seq: {
      own: true,
      head: [cover],
      body: [one, strip, wide, tall],
      tail: [end],
      min: 1,
      max: 8,
      def: 4,
      fixed: 4,
      fixedSamples: ['friends-sunset-backs', 'friends-dhaba', 'friends-two-now', 'friends-beach-backs'],
      samplePool: ['friends-roadtrip', 'hands-linked', 'friends-citylights', 'sand-feet', 'silhouette-window', 'dupatta-turned', 'concert-crowd', 'mehendi-hands', 'road-trip-feet', 'vintage-then'],
      unit: UNIT,
      badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
      bank: bankOf([
        ['the long way', 'lamba raasta', 'लंबा रास्ता'],
        ['one minute', 'ek minute', 'एक मिनट'],
        ['the view', 'nazara', 'नज़ारा'],
        ['kept this one', 'yeh wali rakh li', 'यह वाली रख ली'],
        ['before dinner', 'khaane se pehle', 'खाने से पहले'],
        ['again', 'phir se', 'फिर से'],
        ['the drive', 'raaste mein', 'रास्ते में'],
        ['last evening', 'aakhri shaam', 'आख़िरी शाम'],
      ]),
      copy: words.copy,
      before: (ctx, w, h, accent) => {
        ctx.fillStyle = accent;
        ctx.fillRect(0, 0, w, h);
      },
      after: (ctx, w, h) => grain(ctx, 0.12, w, h),
    },
  });
}
export const overTpl = make(false);
export const overSafeTpl = make(true);
export const overCopy = { hinglish: overTpl.copy!.hinglish!, hindi: hindiCopy(overTpl) };
