/*
 * Contact sheet: a black ground, large photos with a thin white border, and rows of small frames that run on across the joins like
 * the strips of a contact sheet, black and white beside colour. Type: a small serif title and typewriter captions.
 */
import { grain } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import type { SlideArgs } from '../../engine/types';
import { CLOSE, DATE, NOTE, SIGN, TITLE, UNIT, bankOf, fill, monthYear, page, wordsOf, type Page, type Skin, type Spot, type Word } from './strip-b';

const LIGHT = '#F4F0E8';
const GREY = '#ABA59B';

/** `b`: the white border. */
type C = Spot & { b?: number };
const skin: Skin<C> = (ctx, img, p) => {
  const b = p.b ?? 0;
  if (b) {
    ctx.fillStyle = '#F7F4ED';
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(-p.w / 2 + b, -p.h / 2 + b, p.w - b * 2, p.h - b * 2);
  ctx.clip();
  fill(ctx, img, { ...p, w: p.w - b * 2, h: p.h - b * 2 });
  ctx.restore();
};
const cap = (x: number, y: number, w: number, o: Partial<Word> = {}): Word => ({ key: 'note', x, y, w, size: 11, min: 11, lines: 2, face: 'mono', col: LIGHT, lead: 1.35, ...o });

/** Viewfinder corners round one frame: the one that was picked. */
const picked = (p: C) => (a: SlideArgs) => {
  const { ctx } = a;
  const [x, y, w, h, n] = [a.x + p.x - 6, p.y - 6, p.w + 12, p.h + 12, 13];
  ctx.save();
  ctx.strokeStyle = a.accent;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x + w, y + h, -1, -1], [x, y + h, 1, -1]]) {
    ctx.moveTo(cx + sx * n, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * n);
  }
  ctx.stroke();
  ctx.restore();
};
const make = (p: Page<C>) => page<C>(skin, p);

const words = wordsOf({
  title: { en: 'Mostly the good ones', hinglish: 'Zyadatar achhi wali', hindi: 'ज़्यादातर अच्छी वाली' },
  date: monthYear,
  close: { en: 'The last frame', hinglish: 'Aakhri photo', hindi: 'आख़िरी तस्वीर' },
  sign: { en: 'More on the next roll', hinglish: 'Baaki agle roll mein', hindi: 'बाक़ी अगले रोल में' },
});

const cover = words.dated(
  make({
    fixed: [0, 1],
    fields: [TITLE, DATE],
    photos: [
      { s: 0, x: 0, y: 0, w: 318, h: 372 },
      { s: 1, x: 326, y: 96, w: 150, h: 188, b: 5, bw: true },
    ],
    words: [
      { key: 'title', x: 22, y: 416, up: true, w: 196, size: 25, min: 14, lines: 2, face: 'serif', col: LIGHT },
      { key: 'date', x: 338, y: 416, w: 110, size: 11, min: 11, lines: 1, face: 'mono', col: GREY, align: 'right' },
    ],
  }),
);

/** A row of small frames under one larger print. */
const pick: C = { s: 2, x: 151, y: 316, w: 100, h: 100 };
const row = make({
  photos: [
    { s: 0, x: 128, y: 34, w: 274, h: 236, b: 6 },
    { s: 1, x: 44, y: 316, w: 100, h: 100, bw: true },
    pick,
    { s: 3, x: 258, y: 316, w: 128, h: 100, bw: true },
  ],
  fields: [],
  words: [],
  over: picked(pick),
});
const tall = make({
  photos: [{ s: 0, x: 52, y: 34, w: 256, h: 344, b: 7 }],
  fields: [NOTE],
  words: [cap(53, 404, 250, { lines: 1 })],
});
/** Two columns of a contact sheet, and a photo that leaves over the edge. */
const sheet = make({
  photos: [
    { s: 0, x: 22, y: 34, w: 92, h: 116, bw: true },
    { s: 1, x: 22, y: 157, w: 92, h: 116 },
    { s: 2, x: 22, y: 280, w: 92, h: 116, bw: true },
    { s: 3, x: 142, y: 34, w: 280, h: 330, b: 6 },
  ],
  fields: [NOTE],
  words: [cap(143, 390, 200, { lines: 1 })],
});
const wide = make({
  photos: [{ s: 0, x: 74, y: 88, w: 346, h: 220, b: 7, bw: true }],
  fields: [NOTE],
  words: [cap(75, 334, 236)],
});
const end = words.dated(
  make({
    fixed: [2],
    fields: [CLOSE, SIGN],
    photos: [{ s: 0, x: 84, y: 50, w: 208, h: 262, b: 6 }],
    words: [
      { key: 'close', x: 85, y: 347, w: 208, size: 22, min: 14, lines: 1, face: 'serif', col: LIGHT },
      { key: 'sign', x: 85, y: 367, w: 208, size: 11, min: 11, lines: 2, face: 'mono', col: GREY },
    ],
  }),
);

export const contactTpl = defineSeq({
  id: 'w5-contact',
  name: 'Contact sheet',
  nameHi: 'कॉन्टैक्ट शीट',
  categories: ['carousel', 'travel', 'friends'],
  light: false,
  duration: 4,
  accents: ['#E0573E', '#E8C15A', '#F4F0E8', '#7FB1A4'],
  seq: {
    own: true,
    head: [cover],
    body: [row, tall, sheet, wide],
    tail: [end],
    min: 1,
    max: 8,
    def: 5,
    fixed: 3,
    fixedSamples: ['concert-crowd', 'friends-roadtrip', 'friends-sunset-backs'],
    samplePool: ['friends-citylights', 'hands-linked', 'friends-dhaba', 'sand-feet', 'friends-two-now', 'silhouette-window', 'mehendi-hands', 'dupatta-turned', 'friends-beach-backs', 'road-trip-feet', 'vintage-then', 'bangles-hands'],
    unit: UNIT,
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank: bankOf([
      ['first roll', 'pehla roll', 'पहला रोल'],
      ['we kept this one', 'yeh wali rakh li', 'यह वाली रख ली'],
      ['between the plans', 'plans ke beech', 'प्लान के बीच'],
      ['a quiet corner', 'ek shaant kona', 'एक शांत कोना'],
      ['the same evening', 'usi shaam', 'उसी शाम'],
      ['nobody was ready', 'koi taiyaar nahi tha', 'कोई तैयार नहीं था'],
      ['walking home', 'ghar jaate hue', 'घर जाते हुए'],
      ['one before the end', 'aakhri se pehle', 'आख़िरी से पहले'],
    ]),
    copy: words.copy,
    before: (ctx, w, h) => {
      ctx.fillStyle = '#100F0E';
      ctx.fillRect(0, 0, w, h);
    },
    after: (ctx, w, h) => grain(ctx, 0.16, w, h),
  },
});
export const contactCopy = { hinglish: contactTpl.copy!.hinglish!, hindi: hindiCopy(contactTpl) };
