/*
 * White gutters: photos set tight, edge to edge, with one thin white line between them. The sizes change all the time (a full one, a
 * wide one, a column of three) and every slide's last photos run on into the next. Type: small Instrument Serif in a white cell.
 *
 * All slides share two lines so that any order joins up: a slide begins at FROM and its last photos end at FROM − GAP in the next.
 * Wide photos cross the join; beside the small ones the white line falls on the join itself, so no small photo is cut.
 */
import { grain } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { CLOSE, DATE, NOTE, SH, SIGN, SW, TITLE, UNIT, bankOf, fill, footShade, monthYear, page, wordsOf, type Box, type Skin, type Spot, type Word } from './strip-b';

const GAP = 7;
const FROM = 145;
const END = SW + FROM - GAP;
/** The white line on the join: the left photo ends at COL − GAP, the last column (all in the next slide) starts at COL. */
const COL = SW + GAP / 2;
/** The cover's large photo runs on past the join, so its column starts further in. */
const COVER = 391;
const INK = '#26231F';
const SOFT = '#625B52';

/** `alone`: the photo's box when the slide has no words (it takes the white cell too). `shade`: see footShade. */
type T = Spot & { alone?: Box; shade?: string[] };
const tile = (s: number, x: number, y: number, x1: number, y1: number, o: Partial<T> = {}): T => ({ s, x, y, w: x1 - x, h: y1 - y, ...o });
const skin: Skin<T> = (ctx, img, p, a) => {
  const q = p.alone && !['note', 'close', 'sign'].some((k) => a.text[k]?.trim()) ? { ...p, ...p.alone } : p;
  ctx.save();
  ctx.translate(q.x + q.w / 2 - p.x - p.w / 2, q.y + q.h / 2 - p.y - p.h / 2);
  ctx.beginPath();
  ctx.rect(-q.w / 2, -q.h / 2, q.w, q.h);
  ctx.clip();
  fill(ctx, img, q);
  if (p.shade?.some((k) => a.text[k]?.trim())) footShade(ctx, q.w, q.h, 170);
  ctx.restore();
};
const note = (x: number, y: number, w: number, o: Partial<Word> = {}): Word => ({ key: 'note', x, y, w, size: 17, min: 11, lines: 3, face: 'serif', col: INK, lead: 1.08, stay: true, ...o });

const words = wordsOf({
  title: { en: 'Us, this year', hinglish: 'Hum, is saal', hindi: 'हम, इस साल' },
  date: monthYear,
  close: { en: 'And that was that', hinglish: 'Bas, itna hi', hindi: 'बस, इतना ही' },
  sign: { en: 'see you in the next one', hinglish: 'agli baar milte hain', hindi: 'अगली बार मिलते हैं' },
});

const cover = words.dated(
  page<T>(skin, {
    fixed: [0, 1, 2],
    fields: [TITLE, DATE],
    photos: [
      tile(0, 0, 0, COVER - GAP, SH, { shade: ['title', 'date'] }),
      tile(1, COVER, 0, END, 238, { bw: true }),
      tile(2, COVER, 238 + GAP, END, SH),
    ],
    words: [
      { key: 'title', x: 24, y: 404, up: true, w: 270, size: 34, min: 20, lines: 2, face: 'serif', col: '#FFFDF8', stay: true },
      { key: 'date', x: 25, y: 424, w: 260, size: 11, min: 11, lines: 1, face: 'sans', col: '#FFFDF8', stay: true },
    ],
  }),
);

/** One wide photo, and under it a white cell with the words beside a small one. */
const wide = page<T>(skin, {
  photos: [tile(0, FROM, 0, END, 286), tile(1, COL, 286 + GAP, END, SH, { bw: true, alone: { x: FROM, y: 286 + GAP, w: END - FROM, h: SH - 286 - GAP } })],
  fields: [NOTE],
  words: [note(FROM + 8, 330, 190)],
});
/** A tall one and a column of three. */
const col = page<T>(skin, {
  photos: [
    tile(0, FROM, 0, COL - GAP, SH),
    tile(1, COL, 0, END, 145, { bw: true }),
    tile(2, COL, 145 + GAP, END, 298),
    tile(3, COL, 298 + GAP, END, SH, { bw: true }),
  ],
  fields: [],
  words: [],
});
/** A row of small ones over a large one. */
const row = page<T>(skin, {
  photos: [
    tile(0, FROM, 0, 247, 128, { bw: true }),
    tile(1, 247 + GAP, 0, COL - GAP, 128),
    tile(2, COL, 0, END, 128, { bw: true }),
    tile(3, FROM, 128 + GAP, END, SH),
  ],
  fields: [],
  words: [],
});
/** One photo, top to bottom, with a white band under it for the words. */
const full = page<T>(skin, {
  photos: [tile(0, FROM, 0, END, 392, { bw: true, alone: { x: FROM, y: 0, w: END - FROM, h: SH } })],
  fields: [NOTE],
  words: [note(FROM + 2, 425, 196, { lines: 1 })],
});
const end = words.dated(
  page<T>(skin, {
    fixed: [3],
    fields: [CLOSE, SIGN],
    photos: [tile(0, FROM, 0, SW, 330, { alone: { x: FROM, y: 0, w: SW - FROM, h: SH } })],
    words: [
      { key: 'close', x: FROM + 2, y: 366, w: 198, size: 26, min: 14, lines: 1, face: 'serif', col: INK, stay: true },
      { key: 'sign', x: FROM + 3, y: 386, w: 198, size: 11, min: 11, lines: 1, face: 'sans', col: SOFT, stay: true },
    ],
  }),
);

export const gutterTpl = defineSeq({
  id: 'w5-gutter',
  name: 'White lines',
  nameHi: 'सफ़ेद लाइनें',
  categories: ['carousel', 'friends', 'travel'],
  light: true,
  duration: 4,
  accents: ['#FBFAF6', '#F1ECE2', '#E9EBE8'],
  seq: {
    own: true,
    head: [cover],
    body: [wide, col, full, row],
    tail: [end],
    min: 1,
    max: 8,
    def: 4,
    fixed: 4,
    fixedSamples: ['friends-two-now', 'dupatta-turned', 'friends-dhaba', 'friends-roadtrip'],
    samplePool: ['friends-citylights', 'hands-linked', 'friends-sunset-backs', 'sand-feet', 'silhouette-window', 'mehendi-hands', 'friends-beach-backs', 'concert-crowd', 'road-trip-feet', 'vintage-then', 'bangles-hands', 'delhi-lane'],
    unit: UNIT,
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank: bankOf([
      ['where it started', 'jahan se shuru hua', 'जहाँ से शुरू हुआ'],
      ['that whole week', 'woh poora hafta', 'वो पूरा हफ़्ता'],
      ['quiet, for once', 'thodi si shaanti', 'थोड़ी सी शांति'],
      ['all in one day', 'sab ek hi din mein', 'सब एक ही दिन में'],
      ['back to the same place', 'wapas usi jagah', 'वापस उसी जगह'],
      ['more of the same', 'thoda aur', 'थोड़ा और'],
      ['late in the evening', 'der shaam', 'देर शाम'],
      ['the last few', 'aakhri kuch photos', 'आख़िरी कुछ तस्वीरें'],
    ]),
    copy: words.copy,
    before: (ctx, w, h, accent) => {
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, w, h);
    },
    after: (ctx, w, h) => grain(ctx, 0.07, w, h),
  },
});
export const gutterCopy = { hinglish: gutterTpl.copy!.hinglish!, hindi: hindiCopy(gutterTpl) };
