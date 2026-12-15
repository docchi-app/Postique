/*
 * Photo dump: 4 slides (wave 0 draft).
 * Concept: a scrapbook page per slide. Prints taped onto dotted journal paper, numbered 1–8 across the post, so the
 * last slide can ask "which one's your fav?" and people answer with a number. Look: handmade scrapbook (tape, prints,
 * doodles, a sticker) in Moss + cream. Type: Caveat (hand) + Inter Tight (labels): two faces.
 * Type scale: 11 / 14 sans · 28–32 hand notes · 56 hand title.
 * Text sits on paper, never on a photo; prints crop any shape and their white border frames dark photos.
 */
import { doodleArrow, easeBack, grain, photoIn, prog, scribble, star, tape } from '../../engine/draw';
import { hprog, paintText } from '../../engine/text';
import type { Img, Template } from '../../engine/types';
import { HAND, SANS, f } from '../fonts';
import { M, SH, SW, TAU, accentOn, contrast, counter, fitLines, onScreen, paintLines, rise, seeded, shade } from './kit';

const N = 4;
const W = SW * N;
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
function header(ctx: CanvasRenderingContext2D, x: number, label: string, i: number, col: string) {
  ctx.fillStyle = col;
  ctx.font = f(700, 11, SANS);
  ctx.textAlign = 'left';
  ctx.fillText(label, x + M, 40);
  ctx.textAlign = 'right';
  ctx.fillText(counter(i, N), x + SW - M, 40);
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
  ctx.shadowColor = 'rgba(40,30,10,0.26)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  ctx.shadowColor = 'transparent';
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

/** Example copy: Hinglish (Latin script, the Text tab's "Hinglish" switch) and Hindi (Devanagari; kept for the QA sheets, the UI's Hindi mode is separate). English is the template's own field values. */
export const dumpCopy = {
  hinglish: {
    title: 'bas yahi sab chal raha tha',
    date: "DEC '26",
    n1: 'chai zyada, neend kam',
    n2: 'pagal dost, pakki yaadein',
    sticker: '10/10',
    ask: 'fav kaunsi hai?',
    askSub: 'number comment karo, 1 se 8',
  },
  hindi: {
    title: 'बस यही सब चल रहा था',
    date: 'दिसंबर 26',
    n1: 'चाय ज़्यादा, नींद कम',
    n2: 'पागल दोस्त, पक्की यादें',
    sticker: '10/10',
    ask: 'तुम्हारी फ़ेवरेट कौन-सी?',
    askSub: 'नंबर कमेंट करो, 1 से 8',
  },
};

export const dumpW0Tpl: Template = {
  id: 'w0-dump',
  name: 'Photo dump: 4 slides',
  nameHi: 'फ़ोटो डंप: 4 स्लाइड',
  format: 'carousel',
  pages: N,
  categories: ['carousel', 'friends', 'travel'],
  light: true,
  // The watermark sits on the last slide, which is moss green: it is white there. (`light` still gives the swipe video its paper backdrop.)
  endLight: false,
  slots: 8,
  duration: 4,
  accents: ['#E4572E', '#3C4B25', '#2F5BFF', '#C2185B'],
  samples: ['friends-roadtrip', 'road-trip-feet', 'kulhad-chai', 'gokarna-coast', 'friends-beach-backs', 'cake-candles', 'maggi-hills', 'concert-crowd'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'december, mostly', group: ['Cover', 'कवर'] },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: "DEC '26" },
    { key: 'n1', label: 'Note on slide 2', labelHi: 'स्लाइड 2 का नोट', value: 'too much chai', group: ['Slides 2 and 3', 'स्लाइड 2 और 3'] },
    { key: 'n2', label: 'Note on slide 3', labelHi: 'स्लाइड 3 का नोट', value: 'the gang ♡' },
    { key: 'sticker', label: 'Sticker', labelHi: 'स्टिकर', value: '10/10' },
    { key: 'ask', label: 'Last slide', labelHi: 'आख़िरी स्लाइड', value: "which one's your fav?", group: ['Last slide', 'आख़िरी स्लाइड'] },
    { key: 'askSub', label: 'Last slide, small', labelHi: 'आख़िरी स्लाइड, छोटा', value: 'comment the number, 1 to 8' },
  ],
  copy: { hinglish: dumpCopy.hinglish },
  draw({ ctx, t, photos, text, accent }) {
    const washi = accent + '8C';
    // Doodles (star, arrow, scribble) sit on the paper: the accent, nudged only if it would fade into it.
    const doodle = accentOn(accent, PAPER);
    const chip = chipOf(accent);

    // ── 1. Cover: one hero print and the title. Works alone in the feed.
    if (onScreen(ctx, 0)) {
      paper(ctx, 0, PAPER, 'rgba(70,60,30,0.16)', 1);
      header(ctx, 0, text.date || '', 1, 'rgba(35,38,26,0.6)');
      printN(ctx, photos[0], { cx: 172, cy: 188, w: 232, h: 248, rot: -0.035, n: 1, tape: washi }, accent, t, 0.1);
      // A doodled star off the hero's corner.
      const sp = prog(t, 0.7, 0.5, easeBack);
      if (sp > 0) {
        ctx.save();
        ctx.translate(304, 96);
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
      rise(ctx, hprog(prog(t, 0.3, 0.6)), 8, () => paintLines(ctx, tl, M, tBase, { t, start: 0.3 }));
      // Tape over the seam: a hint to swipe, and the pages feel stuck into one book.
      tape(ctx, SW, 120, 48, 0.12, KRAFT);
    }

    // ── 2. Three prints and a note.
    if (onScreen(ctx, 1)) {
      const x2 = SW;
      paper(ctx, x2, PAPER, 'rgba(70,60,30,0.16)', 2);
      header(ctx, x2, '', 2, 'rgba(35,38,26,0.6)');
      tape(ctx, SW, 120, 48, 0.12, KRAFT);
      printN(ctx, photos[1], { cx: x2 + 128, cy: 176, w: 184, h: 216, rot: -0.05, n: 2 }, accent, t, 0.1);
      printN(ctx, photos[2], { cx: x2 + 264, cy: 232, w: 136, h: 168, rot: 0.07, n: 3, tape: washi }, accent, t, 0.3);
      printN(ctx, photos[3], { cx: x2 + 184, cy: 360, w: 256, h: 128, rot: -0.025, n: 4 }, accent, t, 0.5);
      ctx.fillStyle = INK;
      const n1 = fitLines(ctx, (s) => f(700, s, HAND), text.n1 || '', 104, 2, 28, 20, 0.9, 'dump n1');
      rise(ctx, hprog(prog(t, 0.8, 0.5)), 6, () => paintLines(ctx, n1, x2 + 232, 80, { t, start: 0.8 }));
      doodleArrow(ctx, x2 + 304, 80 + (n1.lines.length - 1) * n1.lead + 10, x2 + 280, 144, doodle, prog(t, 1, 0.6));
    }

    // ── 3. Two prints, a note and a sticker.
    if (onScreen(ctx, 2)) {
      const x3 = SW * 2;
      paper(ctx, x3, PAPER, 'rgba(70,60,30,0.16)', 3);
      header(ctx, x3, '', 3, 'rgba(35,38,26,0.6)');
      printN(ctx, photos[4], { cx: x3 + 180, cy: 160, w: 296, h: 192, rot: 0.03, n: 5, tape: washi }, accent, t, 0.1);
      printN(ctx, photos[5], { cx: x3 + 104, cy: 344, w: 128, h: 152, rot: -0.06, n: 6 }, accent, t, 0.35);
      ctx.fillStyle = INK;
      const n2 = fitLines(ctx, (s) => f(700, s, HAND), text.n2 || '', SW - M - 192, 2, 32, 22, 0.9, 'dump n2');
      rise(ctx, hprog(prog(t, 0.7, 0.5)), 6, () => paintLines(ctx, n2, x3 + 192, 304, { t, start: 0.7 }));
      ctx.font = f(700, n2.size, HAND);
      const n2w = Math.min(SW - M - 192, Math.max(...n2.lines.map((l) => ctx.measureText(l).width)));
      scribble(ctx, x3 + 192, 304 + (n2.lines.length - 1) * n2.lead + 10, n2w, doodle, prog(t, 0.9, 0.5));
      const stp = prog(t, 1.1, 0.5, easeBack);
      if (stp > 0 && text.sticker) {
        ctx.save();
        ctx.translate(x3 + 288, 392);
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
    }

    // ── 4. End: two last prints on moss, and the ask that the numbers set up.
    if (onScreen(ctx, 3)) {
      const x4 = SW * 3;
      paper(ctx, x4, MOSS, 'rgba(246,240,226,0.12)', 4);
      header(ctx, x4, '', 4, 'rgba(246,240,226,0.7)');
      // 8 goes down first so print 7 overlaps it and keeps its number sticker in view.
      printN(ctx, photos[7], { cx: x4 + 256, cy: 168, w: 144, h: 168, rot: 0.06, n: 8, tape: washi }, accent, t, 0.3);
      printN(ctx, photos[6], { cx: x4 + 112, cy: 152, w: 152, h: 176, rot: -0.06, n: 7 }, accent, t, 0.1);
      ctx.fillStyle = CREAM;
      const al = fitLines(ctx, (s) => f(700, s, HAND), text.ask || '', SW - M * 2, 2, 48, 32, 0.9, 'dump ask');
      const aBase = 320;
      rise(ctx, hprog(prog(t, 0.6, 0.6)), 8, () => paintLines(ctx, al, x4 + M, aBase, { t, start: 0.6 }));
      const aEnd = aBase + (al.lines.length - 1) * al.lead;
      ctx.fillStyle = 'rgba(246,240,226,0.8)';
      const sl = fitLines(ctx, (s) => f(600, s, SANS), text.askSub || '', SW - M * 2, 2, 14, 12, 1.35, 'dump askSub');
      paintLines(ctx, sl, x4 + M, Math.max(aEnd + 32, 392), { t, start: 0.8 });
    }

    grain(ctx, 0.12, W, SH);
  },
};
