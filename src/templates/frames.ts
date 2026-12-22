import { typedLines } from '../engine/lines';
import { clamp, cover, easeBack, grain, prog, spaced } from '../engine/draw';
import { deep, drawGridBackground, type Layout } from '../engine/layout';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { SLIDE_W } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';
import { cellsFrom, fitLines, matted, SH } from './seam';

/*
 * Frames: one white-matted photo centred on every slide, and one wide matted photo laid across the
 * last seam. The three layouts are three backdrops: the first photo big, plain paper, or blurred.
 */
const W = SLIDE_W * 3;
// Outer sizes, top-left corners, tilt in degrees. Slides 1–3 each get one photo centred.
const centred = (i: number, rot: number) => [i * SLIDE_W + 72, 24, 216, 274, rot];
const WIDE = [613, 318, 214, 122, -2];
const TILTS = [-1.6, 1.2, -1];

const L = (id: string, name: string, nameHi: string, rects: number[][]): Layout => ({ id, name, nameHi, kind: 'scatter', pages: 3, cells: cellsFrom(W, rects) });

const LAYOUTS: Layout[] = [
  L('frames-photo', 'Photo backdrop', 'फ़ोटो बैकग्राउंड', [[0, 0, W, SH], centred(0, TILTS[0]), centred(1, TILTS[1]), centred(2, TILTS[2]), WIDE]),
  L('frames-paper', 'Paper', 'काग़ज़', [centred(0, TILTS[0]), centred(1, TILTS[1]), centred(2, TILTS[2]), WIDE]),
  L('frames-blur', 'Blur', 'ब्लर', [centred(0, TILTS[0]), centred(1, TILTS[1]), centred(2, TILTS[2]), WIDE]),
];

export const framesTpl: Template = {
  id: 'frames',
  hidden: true,
  name: 'Frames',
  nameHi: 'फ़्रेम्स',
  format: 'carousel',
  pages: 3,
  light: (_a, g) => g?.layout === 'frames-paper',
  categories: ['carousel'],
  slots: 5,
  duration: 3.5,
  accents: ['#D7FF3D', '#FF8A3D', '#2F45FF', '#C8102E'],
  samples: ['golden-field', 'flowers-window', 'rajasthan-wall', 'monsoon-rain', 'kerala-backwater'],
  layouts: LAYOUTS,
  noAuto: true,
  gridOptions: { spacing: true, corners: false, bg: false },
  gridDefault: { spacing: 'thick', corners: 'sharp', bg: 'paper' },
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'Little frames' },
    { key: 'caption', label: 'Handwritten caption', labelHi: 'हाथ से लिखा कैप्शन', value: 'moments I kept' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: 'DEC 2026' },
  ],
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    const id = grid.layout.id;
    const photoBg = id === 'frames-photo';
    const cells = grid.cells;
    const first = photoBg ? 1 : 0; // index of the photo on slide 1
    const wideIdx = cells.length - 1;
    const dark = id !== 'frames-paper';
    const ink = dark ? '#F7F5F0' : '#17171A';
    const mark = deep(accent);

    // Backdrop.
    if (photoBg) {
      const c = cells[0];
      const bp = prog(t, 0, 1);
      ctx.save();
      ctx.globalAlpha *= c.a * clamp(bp * 1.6);
      cover(ctx, photos[0], c.x, c.y, c.w, c.h, 1.1 - 0.1 * bp);
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      ctx.fillRect(0, 0, W, SH);
      const g = ctx.createLinearGradient(0, 0, 0, SH);
      g.addColorStop(0.5, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, SH);
      ctx.restore();
    } else {
      drawGridBackground(ctx, { bg: id === 'frames-blur' ? 'blur' : 'paper' }, accent, photos, W, SH, grid);
    }

    // Matted photos, dropping in one after another.
    const mat = cells[first]?.pad ?? 8;
    const border = mat * 1.9;
    for (let k = 0; k < 3; k++) {
      const c = cells[first + k];
      if (!c) continue;
      const p = prog(t, 0.3 + k * 0.28, 0.8, easeBack);
      if (p > 0) matted(ctx, photos[first + k], c, p, border, border, null, Math.sin(t * 1.0 + k * 2) * 0.004);
    }
    const wc = cells[wideIdx];
    const wp = prog(t, 1.2, 0.8, easeBack);
    if (wc && wp > 0) matted(ctx, photos[wideIdx], wc, wp, border * 0.8, border * 0.8, null, 0);

    // Slide 1: title under the frame. Slide 3: caption and date to the right of the wide photo.
    const title = text.title || '';
    const fit = fitLines(ctx, title, SLIDE_W - 48, typedLines(title) > 1 ? 32 : 44, typedLines(title) > 1 ? 14 : 22, typedLines(title), (s) => f(400, s, SERIF, true));
    const hp = hprog(prog(t, 0.5, 0.8));
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.fillStyle = ink;
    ctx.font = f(400, fit.size, SERIF, true);
    paintText(ctx, fit.lines.join('\n'), 24, SH - 52 - (fit.lines.length - 1) * fit.size * 1.14 + (1 - hp) * 10, { t, start: 0.5, photo: photoBg, shade: 0.3 });
    ctx.restore();
    const dp = prog(t, 0.9, 0.6);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.fillStyle = dark ? ink : mark;
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.date || '').toUpperCase(), 24, SH - 32, 1.8);
    ctx.restore();

    const capR = 2 * SLIDE_W + SLIDE_W - 24;
    const cp = prog(t, 1.6, 0.6);
    if (cp > 0 && text.caption) {
      ctx.save();
      ctx.globalAlpha = hprog(cp);
      ctx.fillStyle = ink;
      const cf = fitLines(ctx, text.caption, 190, 26, 12, typedLines(text.caption), (s) => f(700, s, HAND));
      ctx.font = f(700, cf.size, HAND);
      ctx.textAlign = 'right';
      paintText(ctx, cf.lines.join('\n'), capR, 372 + (1 - hprog(cp)) * 8, { t, start: 1.6, photo: photoBg, shade: 0.3 });
      ctx.restore();
    }
    grain(ctx, 0.05, W, SH);
  },
};
