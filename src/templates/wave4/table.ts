/*
 * Party table: a birthday carousel (cover, 1–8 photo slides, a thank-you slide; 3 to 10 slides, 6 to start with; wave 4, Personal).
 * Concept: one long cut-paper party table and one string of bunting run unbroken across the slides, so a swipe walks along the table.
 * Layout: photos first. The cover photo is full bleed and runs on into slide 2; the other slides are paper prints on one grid (one
 * big, a pair, a big and a small, three). The cover photo, the one big print and the big print of "big and small" run a little over
 * the seam, so there is more to swipe to; every other print stays whole inside its slide, so no face is cut in half. Small things stand on the table: the cake with a candle per year, presents, cups, sweets, hats, the cake cut.
 * Type: Anton (the name, cut out of paper) + Caveat (the lines written on the cloth).
 * Each slide paints its own stretch of the table, clipped to the slide, with its neighbours' things too, so a slide saved alone
 * joins the next one exactly.
 */
import { cover, easeBack, grain, prog } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { isDevanagari, paintText } from '../../engine/text';
import type { Field, Img, Slide, SlideArgs } from '../../engine/types';
import { ANTON, HAND, SANS, f } from '../fonts';
import { byDate } from '../datecopy';
import { SH, SW, TAU, fit, fitLines, paintLines, printAt, rise, seeded } from '../wave0/kit';

/** Where the table's top edge is, the same on every slide: the cloth is the bottom quarter. */
const T = 336;
/**
 * How far a big photo runs over the seam into the next slide. It stays under the 48 units the engine draws past a slide, so a slide
 * saved alone still shows the piece that came from the one before.
 */
const OVER = 36;
/** The margin at a slide's edges and the gap between prints. */
const G = 12;
/** Where a print that runs over the seam ends, and where one that stays inside does. */
const R = SW + OVER;
const IN = SW - G;
const TOP = 46;
const CREAM = '#FFF6E4';
const BUTTER = '#FFEDBF';
const GOLD = '#F4B62F';
const PINK = '#F2A7B5';
const TEAL = '#2C7D74';
const PLUM = '#8C2F45';
const COLS = [PINK, GOLD, TEAL, PLUM];

type Ctx = CanvasRenderingContext2D;

/**
 * The last slide on each canvas that ran a photo over its right seam. The slides are drawn in order in one pass (the one before is
 * always drawn with the one on screen), so a slide can ask whether something is coming in from its left and start clear of it.
 */
const spill = new WeakMap<Ctx, number>();
const runsOver = (a: SlideArgs, on: boolean) => spill.set(a.ctx, on ? a.i : -9);
/** The left edge of this slide's prints. */
const leftOf = (a: SlideArgs) => (spill.get(a.ctx) === a.i - 1 ? OVER : 0) + G;

const scaleOf = (ctx: Ctx) => {
  const m = ctx.getTransform();
  return Math.hypot(m.a, m.b) || 1;
};

/** A shape cut out of paper: a flat fill with a small shadow under it (scaled, so a saved slide matches the preview). */
function cut(ctx: Ctx, col: string, path: () => void, blur = 5, dy = 2.5) {
  ctx.save();
  const s = scaleOf(ctx);
  ctx.shadowColor = 'rgba(50,20,8,0.34)';
  ctx.shadowBlur = blur * s;
  ctx.shadowOffsetX = s;
  ctx.shadowOffsetY = dy * s;
  ctx.fillStyle = col;
  ctx.beginPath();
  path();
  ctx.fill();
  ctx.restore();
}
const box = (ctx: Ctx, col: string, x: number, y: number, w: number, h: number, r = 2) => cut(ctx, col, () => ctx.roundRect(x, y, w, h, r));
const disc = (ctx: Ctx, col: string, x: number, y: number, r: number) => cut(ctx, col, () => ctx.arc(x, y, r, 0, TAU), 3, 1.5);

/** The bunting over one slide: the string passes every seam at the same height, so the slides join into one. */
function bunting(ctx: Ctx, x: number) {
  const y = (t: number) => 6 + Math.sin(Math.PI * t) * 16;
  ctx.strokeStyle = 'rgba(90,40,20,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = -2; i <= 42; i++) ctx.lineTo(x + (i / 40) * SW, y(i < 0 ? -i / 40 : i > 40 ? 2 - i / 40 : i / 40));
  ctx.stroke();
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.14) / 10;
    const b = (i + 0.86) / 10;
    cut(ctx, COLS[i % 4], () => {
      ctx.moveTo(x + a * SW, y(a) - 1);
      ctx.lineTo(x + b * SW, y(b) - 1);
      ctx.lineTo(x + ((a + b) / 2) * SW, (y(a) + y(b)) / 2 + 17);
      ctx.closePath();
    });
  }
}

/** The cloth and its lace edge. The scallops are 30 wide, so twelve of them fit a slide exactly. */
function cloth(ctx: Ctx, x: number, col: string) {
  ctx.save();
  const s = scaleOf(ctx);
  ctx.shadowColor = 'rgba(50,20,8,0.34)';
  ctx.shadowBlur = 9 * s;
  ctx.shadowOffsetY = -2 * s;
  ctx.fillStyle = col;
  ctx.fillRect(x - 30, T, SW + 60, SH - T + 30);
  ctx.restore();
  cut(ctx, CREAM, () => {
    ctx.moveTo(x - 30, T - 3);
    ctx.lineTo(x + SW + 30, T - 3);
    ctx.lineTo(x + SW + 30, T + 10);
    for (let i = 13; i >= -1; i--) ctx.arc(x + i * 30 + 15, T + 10, 15, 0, Math.PI);
    ctx.closePath();
  });
  ctx.fillStyle = col;
  for (let i = -1; i <= 12; i++) {
    const c = x + i * 30 + 15;
    for (const [dx, dy, r] of [
      [0, 18, 3.2],
      [-7.5, 11, 1.9],
      [7.5, 11, 1.9],
      [0, 6, 1.5],
      [15, 5, 2.2],
    ]) {
      ctx.beginPath();
      ctx.arc(c + dx, T + dy, r, 0, TAU);
      ctx.fill();
    }
  }
}

function balloon(ctx: Ctx, x: number, y: number, r: number, col: string, bend: number) {
  ctx.strokeStyle = 'rgba(255,246,228,0.85)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.moveTo(x, y + r);
  ctx.bezierCurveTo(x + bend, y + r + 40, x - bend, y + r + 80, x + bend * 0.3, T);
  ctx.stroke();
  cut(ctx, col, () => ctx.ellipse(x, y, r * 0.92, r * 1.12, 0, 0, TAU));
  cut(ctx, col, () => {
    ctx.moveTo(x, y + r * 1.05);
    ctx.lineTo(x + 4, y + r * 1.05 + 7);
    ctx.lineTo(x - 4, y + r * 1.05 + 7);
    ctx.closePath();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.35, y - r * 0.45, r * 0.16, r * 0.3, 0.6, 0, TAU);
  ctx.fill();
}

const flame = (ctx: Ctx, x: number, y: number) =>
  cut(
    ctx,
    '#FFB52E',
    () => {
      ctx.moveTo(x, y - 9);
      ctx.quadraticCurveTo(x + 5, y - 3, x, y);
      ctx.quadraticCurveTo(x - 5, y - 3, x, y - 9);
    },
    3,
    1,
  );

/** A tier of cake with icing that drips. */
function tier(ctx: Ctx, cx: number, y: number, w: number, h: number, col: string, ice: string) {
  box(ctx, col, cx - w / 2, y - h, w, h, 3);
  cut(
    ctx,
    ice,
    () => {
      const d = 7;
      const q = (w + 4) / d;
      ctx.moveTo(cx - w / 2 - 2, y - h - 2);
      ctx.lineTo(cx + w / 2 + 2, y - h - 2);
      for (let i = d - 1; i >= 0; i--) {
        const x = cx - w / 2 - 2 + i * q;
        const drop = h * [0.36, 0.18, 0.44, 0.24, 0.4, 0.16, 0.3][i];
        ctx.lineTo(x + q, y - h + drop);
        ctx.arc(x + q / 2, y - h + drop, q / 2, 0, Math.PI);
      }
      ctx.closePath();
    },
    3,
    1.5,
  );
}

/** The cover's cake: a candle for each year up to 9, a number candle from 10, three candles with no age. */
function cake(ctx: Ctx, cx: number, age: number) {
  box(ctx, CREAM, cx - 46, T - 5, 92, 7, 3.5);
  tier(ctx, cx, T - 4, 82, 22, PLUM, CREAM);
  tier(ctx, cx, T - 26, 58, 17, PINK, GOLD);
  const top = T - 44;
  if (age > 9) {
    const s = String(age);
    ctx.save();
    ctx.font = f(400, 24, ANTON);
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = CREAM;
    ctx.strokeText(s, cx, top);
    ctx.fillStyle = TEAL;
    paintText(ctx, s, cx, top);
    ctx.restore();
    flame(ctx, cx, top - 23);
  } else {
    const q = age || 3;
    const gap = Math.min(12, 52 / q);
    for (let i = 0; i < q; i++) {
      const x = cx + (i - (q - 1) / 2) * gap;
      const h = 13 + (i % 2) * 3;
      box(ctx, [TEAL, CREAM, PLUM][i % 3], x - 2, top - h, 4, h + 1, 1);
      flame(ctx, x, top - h - 1);
    }
  }
}

function gift(ctx: Ctx, x: number, w: number, h: number, col: string, rib: string) {
  box(ctx, col, x, T - h, w, h + 1);
  box(ctx, rib, x + w * 0.42, T - h, w * 0.16, h + 1, 0);
  box(ctx, col, x - 2.5, T - h - 3, w + 5, 10);
  box(ctx, rib, x + w * 0.42, T - h - 3, w * 0.16, 10, 0);
  for (const d of [-1, 1])
    cut(ctx, rib, () => {
      const mx = x + w / 2;
      const my = T - h - 2;
      ctx.moveTo(mx, my);
      ctx.bezierCurveTo(mx + d * 6, my - 19, mx + d * 23, my - 17, mx + d * 19, my - 4);
      ctx.closePath();
    });
}

function cup(ctx: Ctx, x: number, w: number, h: number, col: string) {
  cut(ctx, CREAM, () => {
    ctx.moveTo(x - w * 0.04, T - h - 16);
    ctx.lineTo(x + w * 0.14, T - h - 16);
    ctx.lineTo(x + w * 0.04, T - h);
    ctx.lineTo(x - w * 0.14, T - h);
    ctx.closePath();
  });
  cut(ctx, col, () => {
    ctx.moveTo(x - w / 2, T - h);
    ctx.lineTo(x + w / 2, T - h);
    ctx.lineTo(x + w * 0.34, T + 1);
    ctx.lineTo(x - w * 0.34, T + 1);
    ctx.closePath();
  });
  ctx.fillStyle = CREAM;
  for (const d of [-0.2, 0.2]) {
    ctx.beginPath();
    ctx.arc(x + d * w, T - h * 0.45, 2.6, 0, TAU);
    ctx.fill();
  }
  box(ctx, CREAM, x - w / 2 - 2, T - h - 3, w + 4, 5);
}

/** A stand heaped with laddoos. */
function sweets(ctx: Ctx, cx: number) {
  box(ctx, TEAL, cx - 4, T - 12, 8, 12);
  box(ctx, CREAM, cx - 37, T - 17, 74, 7, 3.5);
  for (let row = 0; row < 4; row++)
    for (let i = 0; i < 4 - row; i++) disc(ctx, row % 2 ? '#FFC64A' : '#F59A23', cx + (i - (3 - row) / 2) * 15.5, T - 24 - row * 12.5, 8);
}

function hat(ctx: Ctx, cx: number, w: number, h: number, rot: number, col: string, dot: string) {
  ctx.save();
  ctx.translate(cx, T);
  ctx.rotate(rot);
  cut(ctx, col, () => {
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(0, -h);
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
  });
  for (const [x, y] of [
    [-w * 0.16, -h * 0.2],
    [w * 0.14, -h * 0.34],
    [-w * 0.02, -h * 0.58],
  ])
    disc(ctx, dot, x, y, 3.4);
  box(ctx, CREAM, -w / 2 - 2, -5, w + 4, 6, 3);
  disc(ctx, dot, 0, -h, 6);
  ctx.restore();
}

/** The last slide's cake: one wedge gone (the sponge and the filling show), and that slice on its own plate. */
function cutCake(ctx: Ctx, cx: number) {
  box(ctx, CREAM, cx - 44, T - 6, 80, 7, 3.5);
  const sponge = '#F3CB7A';
  box(ctx, PLUM, cx - 38, T - 46, 68, 41, 3);
  box(ctx, CREAM, cx - 40, T - 50, 72, 10, 4);
  // the cut face
  box(ctx, sponge, cx + 6, T - 46, 24, 41, 0);
  ctx.fillStyle = PINK;
  ctx.fillRect(cx + 6, T - 34, 24, 4);
  ctx.fillRect(cx + 6, T - 20, 24, 4);
  for (const [i, x] of [-30, -16, -2].entries()) {
    box(ctx, [TEAL, GOLD, PINK][i], cx + x - 2, T - 63, 4, 14, 1);
    disc(ctx, '#6B5A52', cx + x, T - 64, 1.2);
  }
  box(ctx, CREAM, cx + 36, T - 5, 40, 6, 3);
  cut(ctx, sponge, () => {
    ctx.moveTo(cx + 40, T - 4);
    ctx.lineTo(cx + 72, T - 4);
    ctx.lineTo(cx + 72, T - 30);
    ctx.closePath();
  });
  cut(ctx, PLUM, () => {
    ctx.moveTo(cx + 39, T - 6);
    ctx.lineTo(cx + 73, T - 34);
    ctx.lineTo(cx + 73, T - 27);
    ctx.lineTo(cx + 44, T - 4);
    ctx.closePath();
  });
}

const ageOf = (v?: string) => {
  const d = (v ?? '').replace(/[०-९]/g, (c) => String('०१२३४५६७८९'.indexOf(c))).match(/\d{1,2}/);
  return d ? Number(d[0]) : 0;
};

/** Draws `paint` shrunk towards (cx, table top), so a thing stays low and leaves the photos alone. */
function small(ctx: Ctx, cx: number, k: number, paint: () => void) {
  ctx.save();
  ctx.translate(cx, T);
  ctx.scale(k, k);
  ctx.translate(-cx, -T);
  paint();
  ctx.restore();
}

/**
 * What stands on the table for slide `j`: the cover's cake, the last slide's cut cake, and for the slides between, one small thing
 * that sits across the seam to the next slide.
 */
function things(ctx: Ctx, j: number, n: number, age: number) {
  if (j < 0 || j >= n) return;
  const x = j * SW;
  if (j === n - 1) return small(ctx, x + 300, 0.72, () => cutCake(ctx, x + 268));
  if (j === 0) {
    balloon(ctx, x + 10, 206, 22, PINK, 7);
    balloon(ctx, x + 33, 240, 17, GOLD, -6);
    return small(ctx, x + 300, 0.82, () => cake(ctx, x + 300, age));
  }
  const s = x + SW;
  const kind = (j - 1) % 4;
  small(ctx, s, 0.64, () => {
    if (kind === 0) {
      gift(ctx, s - 36, 44, 40, TEAL, GOLD);
      gift(ctx, s + 6, 33, 26, PINK, CREAM);
    } else if (kind === 1) {
      cup(ctx, s - 25, 28, 34, GOLD);
      cup(ctx, s + 4, 30, 42, TEAL);
      cup(ctx, s + 32, 26, 30, PINK);
    } else if (kind === 2) sweets(ctx, s);
    else {
      hat(ctx, s - 20, 40, 56, -0.1, TEAL, GOLD);
      hat(ctx, s + 23, 34, 45, 0.14, PINK, PLUM);
    }
  });
}

/** The table, bunting and things over this slide's stretch of the strip. */
function table(a: SlideArgs) {
  const { ctx, x, i, n } = a;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, 0, SW, SH);
  ctx.clip();
  cloth(ctx, x, a.accent);
  const age = ageOf(a.all.age);
  for (let j = i - 1; j <= i + 1; j++) things(ctx, j, n, age);
  bunting(ctx, x);
  ctx.restore();
}

/* ── words ── */

const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = '. . twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const inWords = (a: number) => (a < 20 ? ONES[a] : TENS[Math.floor(a / 10)] + (a % 10 ? '-' + ONES[a % 10] : ''));
const HI_NTH = ['', 'पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा', 'सातवाँ', 'आठवाँ', 'नौवाँ', 'दसवाँ'];

/** The line under the name when the person has not written one: it follows the age. */
function underName(a: SlideArgs, hi: boolean) {
  const own = (a.text.sub ?? '').trim();
  if (own) return own;
  const age = ageOf(a.text.age);
  if (hi) return age ? `${HI_NTH[age] ?? `${age}वाँ`} जन्मदिन मुबारक` : 'जन्मदिन मुबारक';
  return age ? `is ${inWords(age)} today` : 'has a birthday today';
}

/** Lines written on the cloth, centred on `mid` in the room under the lace; two lines at most. */
function onCloth(a: SlideArgs, str: string, size: number, col: string, tag: string, mid = 400) {
  const s = str.trim();
  if (!s) return;
  const { ctx, x } = a;
  const hi = isDevanagari(s);
  const l = fitLines(ctx, (z) => f(700, z, hi ? SANS : HAND), s, SW - 56, 2, hi ? size - 7 : size, 15, hi ? 1.02 : 1.0, tag);
  ctx.textAlign = 'center';
  ctx.fillStyle = col;
  paintLines(ctx, l, x + SW / 2, mid - ((l.lines.length - 1) * l.lead) / 2 + l.size * 0.3);
  ctx.textAlign = 'left';
}

/**
 * The cover's words: the name and the line under it, centred together in the red band below the lace. The name is cut out letter by
 * letter and set down a little askew; Hindi stays joined.
 */
function coverWords(a: SlideArgs, name: string, under: string) {
  const { ctx, x, t } = a;
  /** The middle of the band between the lace (T + 25) and the foot of the slide. */
  const mid = (T + 25 + SH) / 2;
  if (!name) return rise(ctx, prog(t, 0.6, 0.5), 6, () => onCloth(a, under, 38, BUTTER, 'table sub', mid));
  const hi = isDevanagari(name);
  const s = hi ? name : name.toUpperCase();
  const size = fit(ctx, (z) => f(hi ? 700 : 400, z, ANTON), s, SW - 48, hi ? 36 : 44, 18, 'table name');
  ctx.textAlign = 'left';
  const m = ctx.measureText(s);
  const up = m.actualBoundingBoxAscent;
  const down = m.actualBoundingBoxDescent;
  const parts = hi ? [s] : [...s];
  const sp = hi ? 0 : size * 0.035;
  const widths = parts.map((c) => ctx.measureText(c).width);
  const hiSub = isDevanagari(under);
  const l = fitLines(ctx, (z) => f(700, z, hiSub ? SANS : HAND), under, SW - 56, 1, hiSub ? 18 : 24, 14, 1, 'table sub');
  const gap = hiSub || hi ? 8 : 7;
  const subH = l.size * (hiSub ? 1.15 : 0.9);
  const top = mid - (up + down + gap + subH) / 2;
  const base = top + up;
  rise(ctx, prog(t, 0.6, 0.5), 6, () => {
    ctx.font = f(700, l.size, hiSub ? SANS : HAND);
    ctx.textAlign = 'center';
    ctx.fillStyle = BUTTER;
    paintLines(ctx, l, x + SW / 2, base + down + gap + l.size * (hiSub ? 0.85 : 0.65));
    ctx.textAlign = 'left';
  });
  ctx.font = f(hi ? 700 : 400, size, ANTON);
  let cx = x + SW / 2 - (widths.reduce((p, q) => p + q, 0) + sp * (parts.length - 1)) / 2;
  const r = seeded(31);
  ctx.textAlign = 'left';
  parts.forEach((c, i) => {
    const w = widths[i];
    const rot = hi ? 0 : (r() - 0.5) * 0.09;
    const dy = hi ? 0 : (r() - 0.5) * 3;
    const p = prog(t, 0.2 + i * 0.03, 0.4, easeBack);
    if (p > 0) {
      ctx.save();
      ctx.font = f(hi ? 700 : 400, size, ANTON);
      ctx.translate(cx + w / 2, base - size * 0.4 + dy + (1 - p) * 10);
      ctx.rotate(rot);
      ctx.globalAlpha *= Math.min(1, p);
      const k = scaleOf(ctx);
      ctx.shadowColor = 'rgba(40,10,0,0.45)';
      ctx.shadowBlur = 2.5 * k;
      ctx.shadowOffsetX = k;
      ctx.shadowOffsetY = 2 * k;
      ctx.fillStyle = CREAM;
      paintText(ctx, c, -w / 2, size * 0.4);
      ctx.restore();
    }
    cx += w + sp;
  });
}

/* ── slides ── */

const coverSlide: Slide = {
  fixed: [0],
  fields: [
    { key: 'name', label: 'Name', labelHi: 'नाम', value: 'Aarav', group: ['Cover', 'कवर'] },
    { key: 'age', label: 'Age (can be empty)', labelHi: 'उम्र (खाली भी चलेगी)', value: '5' },
    { key: 'sub', label: 'Line under the name (empty: from the age)', labelHi: 'नाम के नीचे (खाली: उम्र से)', value: '' },
  ],
  draw(a) {
    const { ctx, t, x, text } = a;
    runsOver(a, true);
    // Full bleed, and on over the seam: the swipe starts on the cover.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, 0, SW + OVER, T + 2);
    ctx.clip();
    cover(ctx, a.photos[0], x, 0, SW + OVER, T + 2, 1 + 0.04 * (1 - prog(t, 0, 1.2)));
    ctx.restore();
    table(a);
    const name = (text.name ?? '').trim();
    coverWords(a, name, underName(a, isDevanagari(name + (text.sub ?? ''))));
  },
};

/**
 * A paper print standing behind the table, from (l, top) to (r, bottom) in slide units, with a strip of paper tape in a party colour.
 */
function print(a: SlideArgs, img: Img | undefined, l: number, top: number, r: number, bottom: number, rot: number, tapeCol: string, start = 0.1) {
  printAt(a.ctx, img, { cx: a.x + (l + r) / 2, cy: (top + bottom) / 2, w: r - l, h: bottom - top, rot, border: 6, paper: '#FFFDF8' }, prog(a.t, start, 0.55, easeBack), (_, h) => {
    a.ctx.save();
    a.ctx.translate(0, -h / 2);
    a.ctx.rotate(-rot * 2 - 0.04);
    a.ctx.globalAlpha *= 0.93;
    a.ctx.fillStyle = tapeCol;
    a.ctx.fillRect(-24, -6, 48, 12);
    a.ctx.restore();
  });
}

const lineField: Field = { key: 'line', label: 'Line on the cloth', labelHi: 'कपड़े पर लाइन', value: '' };
const body = (slots: number, photos: (a: SlideArgs) => void): Slide => ({
  slots,
  fields: [lineField],
  draw(a) {
    photos(a);
    table(a);
    rise(a.ctx, prog(a.t, 0.5, 0.5), 6, () => onCloth(a, a.text.line ?? '', 31, CREAM, 'table line'));
  },
});

/** Bottom of a print that stands behind the table. */
const B = T + 12;

/** One big print, running over the seam. */
const single = body(1, (a) => {
  print(a, a.photos[0], leftOf(a), TOP, R, B, -0.012, GOLD);
  runsOver(a, true);
});
/** Two tall prints side by side. */
const pair = body(2, (a) => {
  const l = leftOf(a);
  const w = (IN - l - G) / 2;
  print(a, a.photos[0], l, TOP, l + w, B, -0.01, PINK);
  print(a, a.photos[1], IN - w, TOP, IN, B, 0.01, TEAL, 0.25);
  runsOver(a, false);
});
/** A big print running over the seam and a small one over its lower left edge (a tenth of the big one's width). */
const bigSmall = body(2, (a) => {
  const l = leftOf(a);
  const w = l > G ? 112 : 126;
  print(a, a.photos[0], R - (R - l - w) / 0.9, TOP, R, B, 0.01, TEAL);
  print(a, a.photos[1], l, 150, l + w, 310, -0.035, PINK, 0.3);
  runsOver(a, true);
});
/** Three: a tall one and two stacked beside it. */
const three = body(3, (a) => {
  const l = leftOf(a);
  const m = l + (IN - l - G) * 0.56;
  print(a, a.photos[0], l, TOP, m, B, -0.008, GOLD);
  print(a, a.photos[1], m + G, TOP, IN, 188, 0.014, PINK, 0.22);
  print(a, a.photos[2], m + G, 200, IN, B, -0.012, TEAL, 0.34);
  runsOver(a, false);
});

const todayDate = byDate((c) => ({
  en: `${c.day} ${c.monthName[0]}${c.monthName.slice(1).toLowerCase()}`,
  hi: `${c.day} ${c.monthHi}`,
}));

const endSlide: Slide = {
  fixed: [1],
  get fields() {
    return [
      { key: 'thanks', label: 'Thank-you line', labelHi: 'धन्यवाद की लाइन', value: 'Thank you for all the love (and the cake)', group: ['Last slide', 'आख़िरी स्लाइड'] as [string, string] },
      { key: 'date', label: 'Date (can be empty)', labelHi: 'तारीख़ (खाली भी चलेगी)', value: todayDate().en },
    ];
  },
  draw(a) {
    const { ctx, t, x, text } = a;
    print(a, a.photos[0], leftOf(a), TOP, IN, B, -0.012, GOLD);
    runsOver(a, false);
    table(a);
    const date = (text.date ?? '').trim();
    rise(ctx, prog(t, 0.5, 0.5), 6, () => onCloth(a, text.thanks ?? '', 27, CREAM, 'table thanks', date ? 397 : 405));
    if (date) {
      const face = isDevanagari(date) ? SANS : HAND;
      const s = fit(ctx, (z) => f(700, z, face), date, SW - 80, face === SANS ? 14 : 19, 12, 'table date');
      ctx.font = f(700, s, face);
      ctx.fillStyle = BUTTER;
      ctx.textAlign = 'center';
      paintText(ctx, date, x + SW / 2, 439);
      ctx.textAlign = 'left';
    }
  },
};

const lines = (l: string[]) => l.map((line) => ({ line }));
const bank = {
  en: lines([
    'Practising the birthday face',
    'Two moods, one outfit',
    'Officially bigger. Ask anyone',
    'Cake inspector on duty',
    'Still not sharing the balloons',
    'Smiled for this one. Just this one',
    'Our favourite noise in the house',
    'Growing up fast. Slow down, please',
  ]),
  hinglish: lines([
    'Birthday wali smile ki practice',
    'Do mood, ek hi outfit',
    'Ab bade ho gaye, sabko bata do',
    'Cake inspector duty pe',
    'Balloons abhi bhi share nahi honge',
    'Bas isi photo ke liye smile kiya',
    'Ghar ka sabse pyaara shor',
    'Itni jaldi bade mat ho',
  ]),
  hindi: lines([
    'बर्थडे वाली मुस्कान की प्रैक्टिस',
    'दो मूड, एक ही कपड़े',
    'अब बड़े हो गए, सबको बता दो',
    'केक इंस्पेक्टर ड्यूटी पर',
    'गुब्बारे अब भी किसी को नहीं मिलेंगे',
    'बस इसी फ़ोटो के लिए मुस्कुराए',
    'घर का सबसे प्यारा शोर',
    'इतनी जल्दी बड़े मत हो',
  ]),
};

export const partyTableTpl = defineSeq({
  id: 'w4-party-table',
  name: 'Party table',
  nameHi: 'पार्टी टेबल',
  categories: ['birthday', 'carousel'],
  light: false,
  endLight: false,
  duration: 4,
  accents: ['#BC321F', '#1F6B5C', '#2B4F8F'],
  seq: {
    head: [coverSlide],
    body: [single, pair, bigSmall, three],
    tail: [endSlide],
    min: 1,
    max: 8,
    def: 4,
    fixed: 2,
    fixedSamples: ['cake-candles', 'friends-two-now'],
    samplePool: ['friends-sunset-backs', 'friends-beach-backs', 'silhouette-window', 'party-balloons', 'holi-colour', 'friends-roadtrip', 'hands-linked', 'cake-after', 'vintage-then', 'friends-citylights', 'dupatta-turned', 'bangles-hands', 'road-trip-feet'],
    unit: { en: ['Photo slide', 'Photo slides'], hi: ['फ़ोटो स्लाइड', 'फ़ोटो स्लाइड'] },
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    bank,
    get copy() {
      return {
        hinglish: { name: 'Aarav', sub: '', thanks: 'Itne pyaar aur cake ke liye thank you', date: todayDate().en },
        hindi: { name: 'आरव', sub: '', thanks: 'इतने प्यार और केक के लिए शुक्रिया', date: todayDate().hi },
      };
    },
    // The party wall behind the prints: warm paper with soft stripes and a little confetti, one piece across the strip.
    before(ctx, w, h) {
      ctx.fillStyle = '#F8E6C4';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.34)';
      for (let x = 0; x < w; x += 40) ctx.fillRect(x, 0, 20, h);
      const r = seeded(9);
      for (let i = 0; i < (w / SW) * 14; i++) {
        ctx.save();
        ctx.translate(r() * w, 30 + r() * (T - 40));
        ctx.rotate(r() * 3);
        ctx.fillStyle = COLS[i % 4];
        ctx.fillRect(-4, -1.8, 8, 3.6);
        ctx.restore();
      }
    },
    after: (ctx, w, h) => grain(ctx, 0.07, w, h),
  },
});

/** Example copy of the default post: Hinglish and Hindi. */
export const partyTableCopy = { hinglish: partyTableTpl.copy!.hinglish!, hindi: hindiCopy(partyTableTpl) };
