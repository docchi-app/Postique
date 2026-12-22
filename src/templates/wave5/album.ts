/*
 * Album pages: loose sheets of off-white paper laid edge over edge (the edges never fall on a join), with prints of very different
 * sizes taped down, one photo-booth strip, and pencil captions. Type: Caveat for the hand, Inter Tight for the date.
 */
import { grain } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { seeded } from '../wave0/kit';
import { CLOSE, DATE, NOTE, SIGN, TITLE, UNIT, bankOf, fill, monthYear, page, paperFill, paperTape, shadow, sheet, wordsOf, type Skin, type Spot, type Word } from './strip-b';

const PENCIL = '#35322E';
const SOFT = '#5F594F';
const PAGE = '#F2EDE2';

/** `b` white border, `bb` bottom border; `tapes`: where [x, y, angle, length], from the print's centre in halves of its size. */
type P = Spot & { b?: number; bb?: number; tapes?: [number, number, number, number][]; corners?: boolean };

const skin: Skin<P> = (ctx, img, p, a) => {
  const { w, h } = p;
  const b = p.b ?? 8;
  const bb = p.bb ?? b;
  shadow(ctx, 'rect', w, h, 10, 3.5, 'rgba(50,38,20,0.24)');
  shadow(ctx, 'rect', w, h, 2, 0.8, 'rgba(50,38,20,0.22)');
  ctx.fillStyle = '#FDFCF8';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(-w / 2 + b, -h / 2 + b, w - b * 2, h - b - bb);
  ctx.clip();
  ctx.translate(0, (b - bb) / 2);
  fill(ctx, img, { ...p, w: w - b * 2, h: h - b - bb });
  ctx.restore();
  // The faint edge of the paper, and a sheen across it.
  ctx.strokeStyle = 'rgba(90,75,50,0.16)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(-w / 2 + 0.25, -h / 2 + 0.25, w - 0.5, h - 0.5);
  (p.tapes ?? []).forEach(([x, y, r, len], i) => {
    ctx.save();
    ctx.translate((x * w) / 2, (y * h) / 2);
    ctx.rotate(r);
    paperTape(ctx, len, 17, a.accent + 'C4', p.x + i * 5 + 3);
    ctx.restore();
  });
  if (p.corners)
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.save();
      ctx.translate((sx * w) / 2 + sx * 2, (sy * h) / 2 + sy * 2);
      ctx.scale(-sx, -sy);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(24, 0);
      ctx.lineTo(0, 24);
      ctx.closePath();
      ctx.fillStyle = '#2E2B27';
      ctx.fill();
      ctx.restore();
    }
};

const note = (x: number, y: number, w: number, o: Partial<Word> = {}): Word => ({ key: 'note', x, y, w, size: 21, min: 15, lines: 2, face: 'hand', weight: 500, col: PENCIL, ...o });

const words = wordsOf({
  title: { en: 'A few good days', hinglish: 'Kuch achhe din', hindi: 'कुछ अच्छे दिन' },
  date: monthYear,
  close: { en: 'more pages soon', hinglish: 'aur panne jaldi', hindi: 'और पन्ने जल्दी' },
  sign: { en: 'thank you for being in these', hinglish: 'in sab mein hone ke liye shukriya', hindi: 'इन सब में होने के लिए शुक्रिया' },
});

const cover = words.dated(
  page<P>(skin, {
    fixed: [0, 1],
    fields: [TITLE, DATE],
    photos: [
      { s: 1, x: 322, y: 96, w: 176, h: 226, rot: 0.045, b: 8, bb: 30, bw: true },
      { s: 0, x: 20, y: -26, w: 306, h: 386, rot: -0.02, b: 10, tapes: [[-0.98, 0.93, 0.72, 58], [0.9, -0.62, 1.5, 54]] },
    ],
    words: [
      { key: 'title', x: 26, y: 414, up: true, w: 302, size: 40, min: 20, lines: 2, face: 'hand', weight: 500, col: PENCIL },
      { key: 'date', x: 28, y: 435, w: 220, size: 10, min: 9, lines: 1, face: 'sans', col: SOFT },
    ],
  }),
);
const wide = page<P>(skin, {
  photos: [
    { s: 0, x: 124, y: 138, w: 332, h: 236, rot: 0.02, b: 9, tapes: [[0.4, -1, 0.05, 62]] },
    { s: 1, x: 170, y: 34, w: 104, h: 132, rot: -0.06, b: 6, bw: true, tapes: [[0, -1, 0.06, 38]] },
    { s: 2, x: 86, y: 298, w: 118, h: 134, rot: -0.035, b: 7, bb: 24 },
  ],
  fields: [NOTE],
  words: [note(226, 408, 116)],
});
const lean = page<P>(skin, {
  photos: [
    { s: 0, x: 110, y: 22, w: 296, h: 358, rot: 0.014, b: 11, tapes: [[-0.8, -1, 0.05, 62], [0.96, 0.92, -0.7, 54]] },
  ],
  fields: [NOTE],
  words: [note(126, 415, 206, { lines: 1 })],
});
const strip = { x: 92, w: 118, b: 8, bb: 3, rot: -0.018, bw: true };
const booth = page<P>(skin, {
  photos: [
    { ...strip, s: 0, y: 12, h: 141 },
    { ...strip, x: 94.5, s: 1, y: 153, h: 138 },
    { ...strip, x: 97, s: 2, y: 291, h: 150, bb: 15 },
    { s: 3, x: 224, y: 136, w: 180, h: 236, rot: 0.03, b: 8, bb: 34, tapes: [[-0.2, -1, -0.06, 56]] },
  ],
  fields: [NOTE],
  words: [note(238, 82, 104, { lines: 3 })],
});
const full = page<P>(skin, {
  photos: [{ s: 0, x: 30, y: 28, w: 388, h: 350, rot: -0.012, b: 12, tapes: [[-1, -0.86, -0.76, 60], [0.4, -1, 0.05, 70]] }],
  fields: [NOTE],
  words: [note(42, 418, 280, { lines: 1 })],
});
const two = page<P>(skin, {
  photos: [
    { s: 0, x: 118, y: 22, w: 156, h: 200, rot: 0.03, b: 7, bw: true, tapes: [[0, -1, -0.05, 46]] },
    { s: 1, x: 170, y: 182, w: 246, h: 240, rot: -0.02, b: 9, tapes: [[-0.98, 0.6, 1.4, 48]] },
  ],
  fields: [NOTE],
  words: [note(24, 404, 134)],
});
const end = words.dated(
  page<P>(skin, {
    fixed: [2],
    fields: [CLOSE, SIGN],
    photos: [{ s: 0, x: 104, y: 44, w: 208, h: 264, rot: 0.012, b: 9, corners: true }],
    words: [
      { key: 'close', x: 100, y: 366, up: true, w: 226, size: 32, min: 18, lines: 2, face: 'hand', weight: 500, col: PENCIL },
      { key: 'sign', x: 102, y: 387, w: 220, size: 10, min: 9, lines: 2, face: 'sans', col: SOFT },
    ],
  }),
);

/** The loose sheets: their edges sit at uneven places along the strip, some ruled, some squared, one plain. */
function before(ctx: CanvasRenderingContext2D, w: number, h: number) {
  sheet(ctx, 0, 0, w, h, PAGE);
  const r = seeded(19);
  const kinds = ['plain', 'squares', 'plain', 'ruled'];
  const cols = ['#FAF7F0', '#EFEAE0', '#F6F1E6', '#FBF8F2'];
  let x = 286;
  for (let i = 0; x < w; i++) {
    const wide = 300 + r() * 170;
    const tilt = (r() - 0.5) * 0.03;
    ctx.save();
    ctx.translate(x, 0);
    ctx.rotate(tilt);
    for (let k = 7; k > 0; k--) {
      ctx.fillStyle = 'rgba(70,52,25,0.022)';
      ctx.fillRect(-k * 1.3, -30, 40, h + 60);
    }
    ctx.fillStyle = paperFill(ctx, cols[i % 4]);
    ctx.fillRect(0, -30, w, h + 60);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(0, -30, 0.8, h + 60);
    ctx.strokeStyle = 'rgba(70,95,125,0.13)';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    const kind = kinds[i % 4];
    if (kind !== 'plain') for (let y = 8; y < h + 20; y += kind === 'ruled' ? 21 : 13) (ctx.moveTo(0, y), ctx.lineTo(w, y));
    if (kind === 'squares') for (let q = 13; q < 560; q += 13) (ctx.moveTo(q, -30), ctx.lineTo(q, h + 30));
    ctx.stroke();
    ctx.restore();
    x += wide;
  }
}

export const albumTpl = defineSeq({
  id: 'w5-album',
  name: 'Album pages',
  nameHi: 'एल्बम के पन्ने',
  categories: ['carousel', 'friends', 'birthday'],
  light: true,
  duration: 4,
  accents: ['#E3D3A6', '#C7D2C4', '#E0B9A6', '#BFCBD8'],
  seq: {
    head: [cover],
    body: [wide, lean, booth, full, two],
    tail: [end],
    min: 1,
    max: 8,
    def: 5,
    fixed: 3,
    fixedSamples: ['friends-roadtrip', 'friends-dhaba', 'dupatta-turned'],
    samplePool: ['friends-citylights', 'hands-linked', 'silhouette-window', 'sand-feet', 'concert-crowd', 'friends-two-now', 'friends-beach-backs', 'friends-sunset-backs', 'road-trip-feet', 'vintage-then'],
    unit: UNIT,
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank: bankOf([
      ['everyone, for once', 'pehli baar sab saath', 'पहली बार सब साथ'],
      ['this one goes on the wall', 'yeh wali deewar par lagegi', 'यह वाली दीवार पर लगेगी'],
      ['hold still, then not', 'pehle chup, phir hansi', 'पहले चुप, फिर हँसी'],
      ['the evening it got quiet', 'woh shaam jab sab shaant tha', 'वो शाम जब सब शांत था'],
      ['found this on my phone later', 'yeh baad mein phone mein mili', 'यह बाद में फ़ोन में मिली'],
      ['the drive home', 'ghar wapsi', 'घर वापसी'],
      ['tea, again', 'phir se chai', 'फिर से चाय'],
      ['last one before we left', 'nikalne se pehle ki aakhri', 'निकलने से पहले की आख़िरी'],
    ]),
    copy: words.copy,
    before,
    after: (ctx, w, h) => grain(ctx, 0.1, w, h),
  },
});
export const albumCopy = { hinglish: albumTpl.copy!.hinglish!, hindi: hindiCopy(albumTpl) };
