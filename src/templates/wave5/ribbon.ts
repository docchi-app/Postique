/*
 * Ribbon: instant photos falling across soft paper, and one thin ribbon that curls its way through the whole post, slipped under
 * the prints. Type: Instrument Serif, small, with a typewriter date.
 */
import { grain } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { seeded } from '../wave0/kit';
import { CLOSE, DATE, NOTE, SIGN, SW, TITLE, UNIT, bankOf, monthYear, onPrint, page, paperSoon, print, sheet, wave, wordsOf, type Print, type Skin, type Word } from './strip-b';

const INK = '#2B2724';
const SOFT = '#625A50';

/* The ribbon: a line that walks from left to right, wanders up and down, and now and then makes one full curl. */
type Knot = { x: number; y: number; a: number; w: number };
const walk: Knot[] = (() => {
  const out: Knot[] = [];
  const r = seeded(29);
  const mid = wave(17);
  const flat = wave(23);
  const curls: number[] = [];
  for (let s = 250; s < 9000; s += 560 + r() * 260) curls.push(s);
  const len = 330;
  let [x, y] = [-60, 120];
  for (let s = 0; x < SW * 10 + 60 && s < 9000; s += 1.5) {
    let turn = 0;
    for (const [i, c] of curls.entries()) {
      const u = Math.min(1, Math.max(0, (s - c) / len));
      turn += (i % 2 ? -1 : 1) * Math.PI * 2 * u * u * (3 - 2 * u);
    }
    // Above the foot of the slides, where the words are.
    const want = 165 + 105 * mid(x / 210);
    const a = Math.max(-0.95, Math.min(0.95, (want - y) * 0.011)) + turn;
    x += Math.cos(a) * 1.5;
    y += Math.sin(a) * 1.5;
    // It turns about its own length, so it shows wide, then nearly on edge, then its other side.
    out.push({ x, y, a, w: Math.cos(s / 74 + flat(s / 160) * 1.7) });
  }
  return out;
})();
function ribbon(ctx: CanvasRenderingContext2D, from: number, to: number, accent: string) {
  const half = 3.7;
  const at = (k: Knot, side: number): [number, number] => {
    const h = half * Math.max(0.2, Math.abs(k.w)) * side;
    return [k.x - Math.sin(k.a) * h, k.y + Math.cos(k.a) * h];
  };
  const pts = walk.filter((k) => k.x > from - 40 && k.x < to + 40);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // A soft shadow, a little below.
  for (const [w, c, dy] of [[8, 0.05, 3.4], [5, 0.08, 2.6]] as const) {
    ctx.strokeStyle = `rgba(50,30,20,${c})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach((k, i) => (i ? ctx.lineTo(k.x + 1.4, k.y + dy) : ctx.moveTo(k.x + 1.4, k.y + dy)));
    ctx.stroke();
  }
  // Long overlapping pieces, so no hairline shows between them.
  for (let i = 0; i < pts.length - 1; i += 4) {
    const piece = pts.slice(i, i + 6);
    if (piece.length < 2) break;
    ctx.beginPath();
    piece.forEach((k, j) => (j ? ctx.lineTo(...at(k, -1)) : ctx.moveTo(...at(k, -1))));
    [...piece].reverse().forEach((k) => ctx.lineTo(...at(k, 1)));
    ctx.closePath();
    ctx.fillStyle = accent;
    ctx.fill();
    const k = piece[0].w;
    ctx.fillStyle = k < 0 ? `rgba(25,0,0,${0.14 + 0.16 * (1 + k)})` : `rgba(255,235,225,${0.2 * k * k})`;
    ctx.fill();
  }
  ctx.restore();
}
const skin: Skin<Print> = (ctx, img, p) => print(ctx, img, p, '#FEFDFA', 0.3);
const inst = (p: Print): Print => ({ b: Math.round(p.w * 0.055), bb: Math.round(p.w * 0.19), ...p });
const cap = (p: Print, o: Partial<Word> = {}) => onPrint(p, { face: 'serif', size: 15, min: 10, col: INK, ...o });

const words = wordsOf({
  title: { en: 'the year, loosely', hinglish: 'saal, thoda thoda', hindi: 'साल, थोड़ा थोड़ा' },
  date: monthYear,
  close: { en: 'to be continued', hinglish: 'abhi baaki hai', hindi: 'अभी बाक़ी है' },
  sign: { en: 'thank you, all of you', hinglish: 'aap sab ka shukriya', hindi: 'आप सब का शुक्रिया' },
});

const cover = words.dated(
  page<Print>(skin, {
    fixed: [0, 1],
    fields: [TITLE, DATE],
    photos: [inst({ s: 1, x: 318, y: 12, w: 158, h: 196, rot: 0.1, bw: true }), inst({ s: 0, x: 34, y: 26, w: 274, h: 334, rot: -0.045 })],
    words: [
      { key: 'title', x: 180, y: 406, up: true, w: 300, size: 28, min: 17, lines: 1, face: 'serif', col: INK, align: 'center' },
      { key: 'date', x: 180, y: 427, w: 280, size: 11, min: 11, lines: 1, face: 'mono', col: SOFT, align: 'center' },
    ],
  }),
);

/** Three, falling from the top left to the bottom right. */
const f3 = inst({ s: 0, x: 60, y: 196, w: 146, h: 180, rot: -0.13 });
const fall = page<Print>(skin, {
  photos: [f3, inst({ s: 1, x: 176, y: 34, w: 156, h: 192, rot: 0.09 }), inst({ s: 2, x: 224, y: 236, w: 176, h: 216, rot: -0.05, bw: true })],
  fields: [NOTE],
  words: [cap(f3)],
});
const b1 = inst({ s: 0, x: 74, y: 40, w: 266, h: 330, rot: 0.035 });
const big = page<Print>(skin, { photos: [b1], fields: [NOTE], words: [cap(b1, { size: 20, min: 12 })] });

const p2 = inst({ s: 1, x: 158, y: 150, w: 232, h: 284, rot: -0.05 });
const pair = page<Print>(skin, {
  photos: [inst({ s: 0, x: 70, y: 22, w: 138, h: 170, rot: -0.12, bw: true }), p2],
  fields: [NOTE],
  words: [{ key: 'note', x: 34, y: 392, w: 112, size: 18, min: 12, lines: 3, face: 'serif', col: INK, up: true }],
});
const t1 = inst({ s: 0, x: 52, y: 26, w: 150, h: 184, rot: 0.07 });
const trio = page<Print>(skin, {
  photos: [t1, inst({ s: 1, x: 196, y: 118, w: 200, h: 244, rot: -0.08 }), inst({ s: 2, x: 86, y: 262, w: 136, h: 168, rot: 0.14, bw: true })],
  fields: [NOTE],
  words: [cap(t1)],
});
const end = words.dated(
  page<Print>(skin, {
    fixed: [2],
    fields: [CLOSE, SIGN],
    photos: [inst({ s: 0, x: 84, y: 36, w: 210, h: 260, rot: 0.05 })],
    words: [
      { key: 'close', x: 189, y: 364, up: true, w: 262, size: 28, min: 17, lines: 2, face: 'serif', col: INK, align: 'center' },
      { key: 'sign', x: 189, y: 385, w: 262, size: 11, min: 11, lines: 1, face: 'mono', col: SOFT, align: 'center' },
    ],
  }),
);

const PAPER = '#ECE8E1';
paperSoon(PAPER, undefined, 0.6);

export const ribbonTpl = defineSeq({
  id: 'w5-ribbon',
  name: 'Ribbon',
  nameHi: 'रिबन',
  categories: ['carousel', 'birthday', 'friends'],
  light: true,
  duration: 4,
  accents: ['#7E1F24', '#2F4A3C', '#2C3E5C', '#8A6A34'],
  seq: {
    own: true,
    head: [cover],
    body: [fall, big, pair, trio],
    tail: [end],
    min: 1,
    max: 8,
    def: 5,
    fixed: 3,
    fixedSamples: ['holi-colour', 'friends-roadtrip', 'friends-beach-backs'],
    samplePool: ['friends-dhaba', 'dupatta-turned', 'friends-sunset-backs', 'friends-citylights', 'hands-linked', 'silhouette-window', 'sand-feet', 'vintage-then', 'concert-crowd', 'road-trip-feet', 'mehendi-hands', 'bangles-hands'],
    unit: UNIT,
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank: bankOf([
      ['early on', 'shuruaat', 'शुरुआत'],
      ['my favourite one', 'meri pasandeeda', 'मेरी पसंदीदा'],
      ['no reason, just happy', 'bas yun hi khush', 'बस यूँ ही ख़ुश'],
      ['that week', 'woh hafta', 'वो हफ़्ता'],
      ['later', 'baad mein', 'बाद में'],
      ['everyone made it', 'sab aa gaye', 'सब आ गए'],
      ['one more', 'ek aur', 'एक और'],
      ['almost home', 'ghar ke paas', 'घर के पास'],
    ]),
    copy: words.copy,
    before: (ctx, w, h, accent) => {
      sheet(ctx, 0, 0, w, h, PAPER, undefined, 0.6);
      ribbon(ctx, 0, w, accent);
    },
    after: (ctx, w, h) => grain(ctx, 0.1, w, h),
  },
});
export const ribbonCopy = { hinglish: ribbonTpl.copy!.hinglish!, hindi: hindiCopy(ribbonTpl) };
