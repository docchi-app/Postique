/*
 * Torn paper: big photos ripped out and laid over each other, with the white core of the paper showing along every tear. One long
 * tear runs through the whole post under them, and most photos cross a join. Words sit on scraps of their own.
 * Type: Instrument Serif for the title and captions, Inter Tight for the small lines.
 */
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { grain } from '../../engine/draw';
import { CLOSE, DATE, NOTE, SH, SIGN, TITLE, UNIT, bankOf, fill, monthYear, page, paperFill, paperSoon, shadow, sheet, torn, trace, wave, wordsOf, type Skin, type Spot, type Torn, type Word } from './strip-b';

const PAPER = '#F0ECE3';
const SCRAP = '#FBF9F4';
const CORE = '#FDFBF6';
const INK = '#23211D';
const SOFT = '#5E584D';

type T = Spot & { sides: string; amp?: number; core?: number };
const cuts = new Map<string, Torn>();
const cut = (p: { w: number; h: number; seed?: number }, sides: string, amp?: number, core?: number) => {
  const key = [p.w, p.h, sides, p.seed, amp, core].join();
  let c = cuts.get(key);
  if (!c) cuts.set(key, (c = torn(p.w, p.h, sides, p.seed ?? 1, amp, core)));
  return c;
};

const skin: Skin<T> = (ctx, img, p) => {
  const c = cut(p, p.sides, p.amp ?? 8, p.core ?? 9);
  shadow(ctx, c.trace, p.w, p.h, 9, 3, 'rgba(45,34,18,0.34)');
  ctx.fillStyle = CORE;
  ctx.beginPath();
  trace(ctx, c.paper);
  ctx.fill();
  ctx.save();
  ctx.beginPath();
  trace(ctx, c.photo);
  ctx.clip();
  fill(ctx, img, p, 12, (p.amp ?? 8) / 2);
  ctx.restore();
};

/** A scrap of white paper for the words, only when there are words. */
const scrap = (a: SlideArgs, keys: string[], x: number, y: number, w: number, h: number, sides: string, seed: number, rot = 0) => {
  if (!keys.some((k) => (a.text[k] ?? '').trim())) return;
  const { ctx } = a;
  const c = cut({ w, h, seed }, sides, 5, 5);
  ctx.save();
  ctx.translate(a.x + x + w / 2, y + h / 2);
  ctx.rotate(rot);
  shadow(ctx, c.trace, w, h, 7, 2, 'rgba(45,34,18,0.3)');
  ctx.fillStyle = CORE;
  ctx.beginPath();
  trace(ctx, c.paper);
  ctx.fill();
  ctx.fillStyle = paperFill(ctx, SCRAP);
  ctx.beginPath();
  trace(ctx, c.photo);
  ctx.fill();
  ctx.restore();
};

const note = (x: number, y: number, w: number, o: Partial<Word> = {}): Word => ({ key: 'note', x, y, w, size: 21, min: 14, lines: 2, face: 'serif', col: INK, lead: 1.08, stay: true, ...o });

const words = wordsOf({
  title: { en: 'The days we kept', hinglish: 'Jo din yaad rahe', hindi: 'जो दिन याद रहे' },
  date: monthYear,
  close: { en: 'Kept, all of it.', hinglish: 'Sab sambhal ke rakha hai.', hindi: 'सब सँभाल कर रखा है।' },
  sign: { en: 'with love', hinglish: 'pyaar se', hindi: 'प्यार से' },
});

const cover = words.dated(
  page<T>(skin, {
    fixed: [0, 1],
    fields: [TITLE, DATE],
    photos: [
      { s: 1, x: 320, y: 118, w: 202, h: 346, sides: 'tr', seed: 4, amp: 9, bw: true },
      { s: 0, x: -14, y: -14, w: 332, h: 478, sides: 'r', seed: 3, amp: 13 },
    ],
    words: [
      { key: 'title', x: 24, y: 411, up: true, w: 168, size: 29, min: 18, lines: 2, face: 'serif', col: INK, lead: 0.98, stay: true },
      { key: 'date', x: 25, y: 430, w: 168, size: 11, min: 11, lines: 1, face: 'sans', col: SOFT, stay: true },
    ],
    over: (a) => scrap(a, ['title', 'date'], -14, 354, 218, 110, 'tr', 21),
  }),
);

/** Two small pieces in open paper. */
const small = page<T>(skin, {
  photos: [
    { s: 1, x: 252, y: 214, w: 190, h: 250, sides: 'tlr', seed: 6, amp: 9 },
    { s: 0, x: 186, y: 44, w: 130, h: 162, rot: 0.035, sides: 'trbl', seed: 5, amp: 4, core: 7 },
  ],
  fields: [NOTE],
  words: [note(38, 92, 132, { size: 18, lines: 3, min: 12, up: true, stay: false })],
});

/** One photo, floor to ceiling. */
const tall = page<T>(skin, {
  photos: [{ s: 0, x: 62, y: -14, w: 408, h: 478, sides: 'lr', seed: 8, amp: 14, core: 12 }],
  fields: [NOTE],
  over: (a) => scrap(a, ['note'], 92, 396, 158, 36, 'trbl', 23, -0.02),
  words: [note(104, 419, 134, { size: 17, min: 12, lines: 1, rot: -0.02 })],
});

/** Hanging from the top, and a small one below it. */
const hang = page<T>(skin, {
  photos: [
    { s: 0, x: 138, y: -14, w: 280, h: 274, sides: 'lbr', seed: 9, amp: 10, bw: true },
    { s: 1, x: 184, y: 224, w: 146, h: 172, rot: -0.04, sides: 'trbl', seed: 10, amp: 4, core: 7 },
  ],
  fields: [NOTE],
  words: [note(140, 424, 190, { size: 17, min: 12, lines: 1 })],
});

/** Paper on top with the words, the picture torn below. */
const low = page<T>(skin, {
  photos: [{ s: 0, x: 26, y: 112, w: 432, h: 352, sides: 'tlr', seed: 12, amp: 13, core: 12 }],
  fields: [NOTE],
  words: [note(92, 74, 220, { size: 22, min: 14, up: true, stay: false, lead: 1.02 })],
});

const pair = page<T>(skin, {
  photos: [
    { s: 0, x: 116, y: -14, w: 200, h: 316, sides: 'lbr', seed: 14, amp: 8 },
    { s: 1, x: 252, y: 186, w: 160, h: 206, rot: 0.025, sides: 'trbl', seed: 15, amp: 5, core: 7, bw: true },
  ],
  fields: [NOTE],
  words: [note(118, 338, 122, { size: 18, min: 12, lines: 3 })],
});

const end = words.dated(
  page<T>(skin, {
    fixed: [2],
    fields: [CLOSE, SIGN],
    photos: [{ s: 0, x: 92, y: 36, w: 226, h: 290, rot: -0.015, sides: 'trbl', seed: 17, amp: 6, core: 8 }],
    words: [
      { key: 'close', x: 94, y: 380, up: true, w: 230, size: 24, min: 16, lines: 2, face: 'serif', col: INK, lead: 1 },
      { key: 'sign', x: 95, y: 400, w: 150, size: 11, min: 11, lines: 1, face: 'sans', col: SOFT },
    ],
  }),
);

const line = wave(41);
const jag = wave(43);
const fine = wave(47);
const ACCENT = '#DDD2BF';
paperSoon(PAPER);
paperSoon(SCRAP);
paperSoon(ACCENT, '60,45,25', 0.8);

/** The long tear: a second sheet under everything, its edge wandering through the whole post. */
function before(ctx: CanvasRenderingContext2D, w: number, h: number, accent: string) {
  sheet(ctx, 0, 0, w, h, PAPER);
  const y = (x: number) => 236 + line(x / 310) * 78 + line(x / 90 + 50) * 14 + jag(x / 15) * 2.6 + fine(x / 2.6) * 0.7;
  const edge = (off: (x: number) => number) => {
    ctx.beginPath();
    ctx.moveTo(-10, SH + 10);
    for (let x = -10; x <= w + 10; x += 1.5) ctx.lineTo(x, y(x) - off(x));
    ctx.lineTo(w + 10, SH + 10);
    ctx.closePath();
  };
  const core = (x: number) => 4 + 3.4 * Math.abs(jag(x / 24 + 70)) + fine(x / 2 + 30) * 0.5;
  for (let i = 5; i > 0; i--) {
    ctx.fillStyle = 'rgba(60,45,25,0.035)';
    edge((x) => core(x) + i * 1.5 - 1);
    ctx.fill();
  }
  ctx.fillStyle = CORE;
  edge(core);
  ctx.fill();
  ctx.fillStyle = paperFill(ctx, accent, '60,45,25', 0.8);
  edge(() => 0);
  ctx.fill();
}

export const tornTpl = defineSeq({
  id: 'w5-torn',
  name: 'Torn paper',
  nameHi: 'फटा काग़ज़',
  categories: ['carousel', 'friends', 'travel'],
  light: true,
  duration: 4,
  accents: [ACCENT, '#C9CFC8', '#D9C0B0', '#C5CCD4'],
  seq: {
    own: true,
    head: [cover],
    body: [small, tall, hang, low, pair],
    tail: [end],
    min: 1,
    max: 8,
    def: 5,
    fixed: 3,
    fixedSamples: ['dupatta-turned', 'friends-roadtrip', 'friends-two-now'],
    samplePool: ['hands-linked', 'friends-beach-backs', 'friends-citylights', 'sand-feet', 'friends-sunset-backs', 'friends-dhaba', 'vintage-then', 'road-trip-feet', 'silhouette-window', 'concert-crowd'],
    unit: UNIT,
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank: bankOf([
      ['Out by nine', 'Subah nau baje nikle', 'सुबह नौ बजे निकले'],
      ['Nobody in a hurry', 'Kisi ko jaldi nahi thi', 'किसी को जल्दी नहीं थी'],
      ['The part I remember', 'Jo mujhe yaad hai', 'जो मुझे याद है'],
      ['We stayed till it got dark', 'Andhera hone tak ruke rahe', 'अँधेरा होने तक रुके रहे'],
      ['And the walk back', 'Aur wapsi ka raasta', 'और वापसी का रास्ता'],
      ['One more from here', 'Yahan se ek aur', 'यहाँ से एक और'],
      ['Same place, next day', 'Wahi jagah, agle din', 'वही जगह, अगले दिन'],
      ['The last morning', 'Aakhri subah', 'आख़िरी सुबह'],
    ]),
    copy: words.copy,
    before,
    after: (ctx, w, h) => grain(ctx, 0.12, w, h),
  },
});
export const tornCopy = { hinglish: tornTpl.copy!.hinglish!, hindi: hindiCopy(tornTpl) };
