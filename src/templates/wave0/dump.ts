/*
 * Photo dump: a cover, 1–8 scrapbook pages, an end slide (3 to 10 slides; 4 to start with; wave 0 draft).
 * Concept: a scrapbook page per slide. Prints taped onto dotted journal paper, numbered across the post, so the
 * last slide can ask "which one's your fav?" and people answer with a number. Look: handmade scrapbook (tape, prints,
 * doodles, a sticker) in Moss + cream. Type: Caveat (hand) + Inter Tight (labels): two faces.
 * Type scale: 11 / 14 sans · 28–32 hand notes · 56 hand title.
 * Text sits on paper, never on a photo; prints crop any shape and their white border frames dark photos.
 */
import { doodleArrow, easeBack, grain, photoIn, prog, scribble, star, tape } from '../../engine/draw';
import { defineSeq, hindiCopy } from '../../engine/seq';
import { hprog, paintText } from '../../engine/text';
import type { Field, Img, Slide } from '../../engine/types';
import { byDate, type DateCopy } from '../datecopy';
import { HAND, SANS, f } from '../fonts';
import { M, SH, SW, TAU, accentOn, contrast, counter, fitLines, paintLines, rise, seeded, shade, softShadow } from './kit';

const PAPER = '#F1EADB';
const MOSS = '#3C4B25';
const INK = '#23261A';
const CREAM = '#F6F0E2';
const KRAFT = 'rgba(226,206,160,0.88)';

/** Dotted journal paper with a few fibres, for one slide. */
function paper(ctx: CanvasRenderingContext2D, x: number, col: string, dot: string, seed: number) {
  ctx.fillStyle = col;
  ctx.fillRect(x, 0, SW, SH);
  ctx.fillStyle = dot;
  for (let yy = 16; yy < SH; yy += 16) for (let xx = 16; xx < SW; xx += 16) ctx.fillRect(x + xx - 0.6, yy - 0.6, 1.2, 1.2);
  const r = seeded(seed);
  ctx.strokeStyle = 'rgba(90,70,40,0.06)';
  ctx.lineWidth = 0.6;
  for (let k = 0; k < 40; k++) {
    const px = x + r() * SW;
    const py = r() * SH;
    const a = r() * TAU;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6);
    ctx.stroke();
  }
}

/** Header: a label left, the counter right (Inter Tight 11), at the 40 baseline. */
function header(ctx: CanvasRenderingContext2D, x: number, label: string, i: number, n: number, col: string) {
  ctx.fillStyle = col;
  ctx.font = f(700, 11, SANS);
  ctx.textAlign = 'left';
  ctx.fillText(label, x + M, 40);
  ctx.textAlign = 'right';
  ctx.fillText(counter(i, n), x + SW - M, 40);
  ctx.textAlign = 'left';
}

/**
 * The accent as a round chip (number stickers, the big sticker): the accent itself, unless it is too pale to show on a
 * white print border or the paper (white, pale yellow), when it is taken down to a dark tone of the same hue.
 */
/** White on the chip while that reads (3:1), dark ink on a light one. */
const chipInk = (chip: string) => (contrast(chip, '#FFFFFF') >= 3 ? '#FFFFFF' : INK);
const chipOf = (accent: string) => (contrast(accent, '#FFFFFF') >= 2 ? accent : shade(accent, -0.55));

type P = { cx: number; cy: number; w: number; h: number; rot: number; n: number; tape?: string };

/**
 * A white-bordered print, dropped in with a little bounce, taped at the top, with its number (1–8) on a round
 * sticker at the bottom-right corner. The border is the same on every side, so any photo shape reads as a print.
 */
function printN(ctx: CanvasRenderingContext2D, img: Img | undefined, p: P, accent: string, t: number, start: number) {
  const k = prog(t, start, 0.6, easeBack);
  if (k <= 0) return;
  ctx.save();
  ctx.translate(p.cx, p.cy - (1 - k) * 24);
  ctx.rotate(p.rot);
  ctx.globalAlpha = Math.min(1, k * 1.6);
  const b = 8;
  softShadow(ctx, 'rect', -p.w / 2, -p.h / 2, p.w, p.h, 0, 14, 6, 'rgba(40,30,10,0.26)');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.rect(-p.w / 2 + b, -p.h / 2 + b, p.w - b * 2, p.h - b * 2)), -p.w / 2 + b, -p.h / 2 + b, p.w - b * 2, p.h - b * 2);
  tape(ctx, 0, -p.h / 2, Math.min(64, p.w * 0.38), -0.06 + (p.n % 3) * 0.05, p.tape ?? KRAFT);
  // Number sticker
  ctx.translate(p.w / 2 - 10, p.h / 2 - 10);
  const chip = chipOf(accent);
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, TAU);
  ctx.fillStyle = chip;
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = chipInk(chip);
  ctx.font = f(800, 12, SANS);
  ctx.textAlign = 'center';
  ctx.fillText(String(p.n), 0, 4.5);
  ctx.restore();
  ctx.textAlign = 'left';
}

/** The cover's date is the current month and year (see datecopy.ts): the cover's words and the copy sets are read through the date. */
const dated = byDate((c) => ({
  hinglish: { date: stamp(c), title: 'pura mahina, bas yahi', ask: 'fav kaunsi hai?' },
  hindi: { date: `${c.recap.monthHi} ${c.recap.yy}`, ask: 'तुम्हारी फ़ेवरेट कौन-सी?' },
}));
const copy = {
  get hinglish() {
    return dated().hinglish;
  },
  get hindi() {
    return dated().hindi;
  },
};

/** Words for a new page, one entry per page number (the first two are the template's own). Page A uses the note; page B the note and the sticker. */
const bank = {
  en: [
    { note: 'too much chai', sticker: '10/10' },
    { note: 'the gang ♡', sticker: '10/10' },
    { note: 'no sleep, no regrets', sticker: 'A+' },
    { note: 'unplanned, the best kind', sticker: '100%' },
    { note: 'snacks first, plans later', sticker: 'so good' },
    { note: 'this one, always', sticker: 'mood' },
    { note: 'a very normal day', sticker: '10/10' },
    { note: 'we ate well', sticker: 'yum' },
  ],
  hinglish: [
    { note: 'chai zyada, neend kam', sticker: '10/10' },
    { note: 'pagal dost, pakki yaadein', sticker: '10/10' },
    { note: 'neend nahi, pachtava nahi', sticker: 'A+' },
    { note: 'bina plan, sabse mast', sticker: '100%' },
    { note: 'pehle snacks, plan baad mein', sticker: 'mast' },
    { note: 'yahi wali, hamesha', sticker: 'mood' },
    { note: 'ek normal din', sticker: '10/10' },
    { note: 'khaana mast tha', sticker: 'yum' },
  ],
  hindi: [
    { note: 'चाय ज़्यादा, नींद कम', sticker: '10/10' },
    { note: 'पागल दोस्त, पक्की यादें', sticker: '10/10' },
    { note: 'न नींद, न पछतावा', sticker: 'A+' },
    { note: 'बिना प्लान, सबसे मज़ेदार', sticker: '100%' },
    { note: 'पहले स्नैक्स, प्लान बाद में', sticker: 'मस्त' },
    { note: 'यही वाली, हमेशा', sticker: 'मूड' },
    { note: 'एक आम दिन', sticker: '10/10' },
    { note: 'खाना मज़ेदार था', sticker: 'यम्म' },
  ],
};

/** "DEC '26" */
const stamp = (c: DateCopy) => `${c.recap.monthShort} '${c.recap.yy}`;
const coverFields = byDate((c): Field[] => [
  { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'the month, mostly', group: ['Cover', 'कवर'] },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: stamp(c) },
]);

/** ── Cover: one hero print and the title. Works alone in the feed. */
const cover: Slide = {
  fixed: [0],
  get fields() {
    return coverFields();
  },
  draw(a) {
    const { ctx, t, photos, text, accent, x, n } = a;
    const washi = accent + '8C';
    // Doodles (star, arrow, scribble) sit on the paper: the accent, nudged only if it would fade into it.
    const doodle = accentOn(accent, PAPER);
    paper(ctx, x, PAPER, 'rgba(70,60,30,0.16)', a.i + 1);
    header(ctx, x, text.date || '', a.i + 1, n, 'rgba(35,38,26,0.6)');
    printN(ctx, photos[0], { cx: x + 172, cy: 188, w: 232, h: 248, rot: -0.035, n: a.num0 + 1, tape: washi }, accent, t, 0.1);
    // A doodled star off the hero's corner.
    const sp = prog(t, 0.7, 0.5, easeBack);
    if (sp > 0) {
      ctx.save();
      ctx.translate(x + 304, 96);
      ctx.rotate(0.2);
      ctx.scale(sp, sp);
      ctx.fillStyle = doodle;
      star(ctx, 0, 0, 20);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = INK;
    const tl = fitLines(ctx, (s) => f(700, s, HAND), text.title || '', SW - M * 2, 2, 56, 36, 0.86, 'dump title');
    const tBase = 416 - (tl.lines.length - 1) * tl.lead;
    rise(ctx, hprog(prog(t, 0.3, 0.6)), 8, () => paintLines(ctx, tl, x + M, tBase, { t, start: 0.3 }));
    // Tape over the seam: a hint to swipe, and the pages feel stuck into one book.
    tape(ctx, x + SW, 120, 48, 0.12, KRAFT);
  },
};

/** ── Body A: three prints and a note. */
const pageA: Slide = {
  slots: 3,
  fields: [{ key: 'note', label: 'Note', labelHi: 'नोट', value: '' }],
  draw(a) {
    const { ctx, t, photos, text, accent, x, n } = a;
    const washi = accent + '8C';
    const doodle = accentOn(accent, PAPER);
    paper(ctx, x, PAPER, 'rgba(70,60,30,0.16)', a.i + 1);
    header(ctx, x, '', a.i + 1, n, 'rgba(35,38,26,0.6)');
    // The first page after the cover carries the other end of the cover's tape across the seam.
    if (a.k === 0) tape(ctx, x, 120, 48, 0.12, KRAFT);
    const n0 = a.num0;
    printN(ctx, photos[0], { cx: x + 128, cy: 176, w: 184, h: 216, rot: -0.05, n: n0 + 1 }, accent, t, 0.1);
    printN(ctx, photos[1], { cx: x + 264, cy: 232, w: 136, h: 168, rot: 0.07, n: n0 + 2, tape: washi }, accent, t, 0.3);
    printN(ctx, photos[2], { cx: x + 184, cy: 360, w: 256, h: 128, rot: -0.025, n: n0 + 3 }, accent, t, 0.5);
    ctx.fillStyle = INK;
    const n1 = fitLines(ctx, (s) => f(700, s, HAND), text.note || '', 104, 2, 28, 20, 0.9, 'dump n1');
    rise(ctx, hprog(prog(t, 0.8, 0.5)), 6, () => paintLines(ctx, n1, x + 232, 80, { t, start: 0.8 }));
    doodleArrow(ctx, x + 304, 80 + (n1.lines.length - 1) * n1.lead + 10, x + 280, 144, doodle, prog(t, 1, 0.6));
  },
};

/** ── Body B: two prints, a note and a sticker. */
const pageB: Slide = {
  slots: 2,
  fields: [
    { key: 'note', label: 'Note', labelHi: 'नोट', value: '' },
    { key: 'sticker', label: 'Sticker', labelHi: 'स्टिकर', value: '' },
  ],
  draw(a) {
    const { ctx, t, photos, text, accent, x, n } = a;
    const washi = accent + '8C';
    const doodle = accentOn(accent, PAPER);
    const chip = chipOf(accent);
    paper(ctx, x, PAPER, 'rgba(70,60,30,0.16)', a.i + 1);
    header(ctx, x, '', a.i + 1, n, 'rgba(35,38,26,0.6)');
    if (a.k === 0) tape(ctx, x, 120, 48, 0.12, KRAFT);
    const n0 = a.num0;
    printN(ctx, photos[0], { cx: x + 180, cy: 160, w: 296, h: 192, rot: 0.03, n: n0 + 1, tape: washi }, accent, t, 0.1);
    printN(ctx, photos[1], { cx: x + 104, cy: 344, w: 128, h: 152, rot: -0.06, n: n0 + 2 }, accent, t, 0.35);
    ctx.fillStyle = INK;
    const n2 = fitLines(ctx, (s) => f(700, s, HAND), text.note || '', SW - M - 192, 2, 32, 22, 0.9, 'dump n2');
    rise(ctx, hprog(prog(t, 0.7, 0.5)), 6, () => paintLines(ctx, n2, x + 192, 304, { t, start: 0.7 }));
    ctx.font = f(700, n2.size, HAND);
    const n2w = Math.min(SW - M - 192, Math.max(...n2.lines.map((l) => ctx.measureText(l).width)));
    scribble(ctx, x + 192, 304 + (n2.lines.length - 1) * n2.lead + 10, n2w, doodle, prog(t, 0.9, 0.5));
    const stp = prog(t, 1.1, 0.5, easeBack);
    if (stp > 0 && text.sticker) {
      ctx.save();
      ctx.translate(x + 288, 392);
      ctx.rotate(-0.18);
      ctx.scale(stp, stp);
      ctx.fillStyle = chip;
      star(ctx, 0, 0, 44);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, TAU);
      ctx.fill();
      ctx.fillStyle = chipInk(chip);
      const sl = fitLines(ctx, (s) => f(700, s, HAND), text.sticker, 52, 1, 24, 16, 1, 'dump sticker');
      ctx.textAlign = 'center';
      paintText(ctx, sl.lines[0] ?? '', 0, 8, { keep: true });
      ctx.textAlign = 'left';
      ctx.restore();
    }
  },
};

/** ── End: two last prints on moss, and the ask that the numbers set up. */
const end: Slide = {
  fixed: [1, 2],
  fields: [
    { key: 'ask', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: "which one's your fav?", group: ['Last slide', 'आख़िरी स्लाइड'] },
    { key: 'askSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: 'comment the number, 1 to {photos}' },
  ],
  draw(a) {
    const { ctx, t, photos, text, accent, x: x4, n } = a;
    const washi = accent + '8C';
    paper(ctx, x4, MOSS, 'rgba(246,240,226,0.12)', a.i + 1);
    header(ctx, x4, '', a.i + 1, n, 'rgba(246,240,226,0.7)');
    // The last print goes down first so the one before it overlaps it and keeps its number sticker in view.
    printN(ctx, photos[1], { cx: x4 + 256, cy: 168, w: 144, h: 168, rot: 0.06, n: a.num0 + 2, tape: washi }, accent, t, 0.3);
    printN(ctx, photos[0], { cx: x4 + 112, cy: 152, w: 152, h: 176, rot: -0.06, n: a.num0 + 1 }, accent, t, 0.1);
    ctx.fillStyle = CREAM;
    const al = fitLines(ctx, (s) => f(700, s, HAND), text.ask || '', SW - M * 2, 2, 48, 32, 0.9, 'dump ask');
    const aBase = 320;
    rise(ctx, hprog(prog(t, 0.6, 0.6)), 8, () => paintLines(ctx, al, x4 + M, aBase, { t, start: 0.6 }));
    const aEnd = aBase + (al.lines.length - 1) * al.lead;
    ctx.fillStyle = 'rgba(246,240,226,0.8)';
    const sl = fitLines(ctx, (s) => f(600, s, SANS), text.askSub || '', SW - M * 2, 2, 14, 12, 1.35, 'dump askSub');
    paintLines(ctx, sl, x4 + M, Math.max(aEnd + 32, 392), { t, start: 0.8 });
  },
};

export const dumpW0Tpl = defineSeq({
  id: 'w0-dump',
  name: 'Photo dump',
  nameHi: 'फ़ोटो डंप',
  categories: ['carousel', 'friends', 'travel'],
  light: true,
  // The watermark sits on the last slide, which is moss green: it is white there. (`light` still gives the swipe video its paper backdrop.)
  endLight: false,
  duration: 4,
  accents: ['#E4572E', '#3C4B25', '#2F5BFF', '#C2185B'],
  seq: {
    head: [cover],
    body: [pageA, pageB],
    tail: [end],
    min: 1,
    max: 8,
    def: 2,
    fixed: 3,
    fixedSamples: ['friends-roadtrip', 'maggi-hills', 'concert-crowd'],
    // In turn, so no page repeats a photo of the page next to it; the first five are the template's own.
    samplePool: [
      'road-trip-feet', 'kulhad-chai', 'gokarna-coast', 'friends-beach-backs', 'cake-candles', 'chai-hand', 'goa-beach-wide', 'mumbai-seaface',
      'sunset-silhouette', 'friends-dhaba', 'thali', 'spiti-valley', 'night-city-neon', 'holi-colour', 'friends-citylights', 'delhi-lane',
      'party-balloons', 'sand-feet', 'sunrise-road', 'hands-linked', 'himachal-road', 'kerala-backwater', 'vintage-then', 'jaipur-gate',
    ],
    unit: { en: ['Page', 'Pages'], hi: ['पेज', 'पेज'] },
    badge: { en: '3–10 slides', hi: '3–10 स्लाइड' },
    counted: {
      askSub: { en: 'comment the number, 1 to {photos}', hinglish: 'number comment karo, 1 se {photos}', hindi: 'नंबर कमेंट करो, 1 से {photos}' },
    },
    bank,
    copy,
    after: (ctx, w, h) => grain(ctx, 0.12, w, h),
  },
});

/** Example copy of the default post: Hinglish and Hindi (QA sheets; the editor's Hinglish switch reads `dumpW0Tpl.copy`). */
export const dumpCopy = { hinglish: dumpW0Tpl.copy!.hinglish!, hindi: hindiCopy(dumpW0Tpl) };
