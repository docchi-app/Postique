import { clamp, grain, print, prog, rrect, spaced, easeBack } from '../engine/draw';
import { drawGridBackground, gridLight, tile, type Layout } from '../engine/layout';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { SLIDE_W } from '../engine/types';
import { MONO, SERIF, f } from './fonts';
import { cellsFrom, fitLines, SH } from './seam';

/*
 * Grid run: a neat grid on one slide, then a wide photo with a headline that runs across the other two,
 * and a small print on the seam between them. Cells are written in design units on a 3-slide design;
 * the grid ones go first, then the wide photo, then the print (the reversed layout puts the wide photo first).
 */
const W = SLIDE_W * 3;
const PRINT_W = 128;
const PRINT_H = 156;
const printAt = (cx: number, y = 56) => [cx - PRINT_W / 2, y, PRINT_W, PRINT_H, 0];
const WIDE_R = [368, 8, 704, 434];
const WIDE_L = [8, 8, 704, 434];

const L = (id: string, name: string, nameHi: string, rects: number[][]): Layout => ({ id, name, nameHi, kind: 'grid', pages: 3, cells: cellsFrom(W, rects) });

const LAYOUTS: Layout[] = [
  L('gridrun-1-2', '1 + 2 then wide', '1 + 2 फिर चौड़ी', [[8, 8, 206, 434], [214, 8, 138, 217], [214, 225, 138, 217], WIDE_R, printAt(720)]),
  L('gridrun-2x2', '2 × 2 then wide', '2 × 2 फिर चौड़ी', [[8, 8, 172, 217], [180, 8, 172, 217], [8, 225, 172, 217], [180, 225, 172, 217], WIDE_R, printAt(720)]),
  L('gridrun-wide-1-2', 'Wide then 1 + 2', 'चौड़ी फिर 1 + 2', [WIDE_L, printAt(360), [728, 8, 206, 434], [934, 8, 138, 217], [934, 225, 138, 217]]),
];

export const gridRunTpl: Template = {
  id: 'gridrun',
  hidden: true,
  name: 'Grid run',
  nameHi: 'ग्रिड रन',
  format: 'carousel',
  pages: 3,
  light: (a, g) => gridLight(g, a),
  categories: ['carousel', 'friends'],
  slots: 6,
  duration: 3.5,
  accents: ['#FF5A36', '#D7FF3D', '#2F45FF', '#F3E9DC'],
  samples: ['goa-beach-wide', 'kulhad-chai', 'mithai', 'himachal-road', 'sunset-silhouette', 'friends-beach-backs'],
  layouts: LAYOUTS,
  gridOptions: { spacing: true, corners: true, bg: true },
  gridDefault: { spacing: 'thin', corners: 'round', bg: 'paper' },
  fields: [
    { key: 'title', label: 'Headline', labelHi: 'हेडलाइन', value: 'The long weekend' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: 'DEC 2026' },
    { key: 'note', label: 'Little note', labelHi: 'छोटा नोट', value: 'swipe →' },
  ],
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    const id = grid.layout.id;
    const rev = id === 'gridrun-wide-1-2';
    const cells = grid.cells;
    const wideIdx = rev ? 0 : cells.length - 2;
    const printIdx = rev ? 1 : cells.length - 1;
    const tiles: number[] = [];
    for (let i = 0; i < cells.length; i++) if (i !== wideIdx && i !== printIdx) tiles.push(i);
    drawGridBackground(ctx, grid.style, accent, photos, W, SH, grid);

    // The grid tiles slide up one after another.
    tiles.forEach((idx, k) => {
      const c = cells[idx];
      const p = prog(t, 0.1 + k * 0.14, 0.7, easeBack);
      tile(ctx, photos[idx], c, { p, enter: 'up', shadow: 0 });
    });

    // The wide photo fades in with a slow settle; the headline sits over a shade at its foot.
    const wc = cells[wideIdx];
    const wp = prog(t, 0.45, 1);
    tile(ctx, photos[wideIdx], wc, { p: wp, enter: 'fade', zoom: 1.09 - 0.09 * wp });
    if (wc.a > 0.004 && wp > 0.01) {
      ctx.save();
      ctx.globalAlpha *= wc.a * clamp(wp * 1.6);
      rrect(ctx, wc.x, wc.y, wc.w, wc.h, wc.r);
      ctx.clip();
      const g = ctx.createLinearGradient(0, wc.y + wc.h * 0.45, 0, wc.y + wc.h);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.58)');
      ctx.fillStyle = g;
      ctx.fillRect(wc.x, wc.y, wc.w, wc.h);
      ctx.restore();
    }

    // Headline: in the first wide slide's lower-left, a bar in the accent colour above it.
    const slideX = rev ? 0 : SLIDE_W;
    const hx = slideX + 30;
    const title = text.title || '';
    const fit = fitLines(ctx, title, 262, 54, 24, 2, (s) => f(400, s, SERIF, true));
    const hp = hprog(prog(t, 0.9, 0.9));
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.fillStyle = accent;
    ctx.fillRect(hx, SH - 40 - fit.lines.length * fit.lh - 14, 30 * hp, 3);
    ctx.fillStyle = '#fff';
    ctx.font = f(400, fit.size, SERIF, true);
    const y0 = SH - 40 - (fit.lines.length - 1) * fit.lh - 2;
    fit.lines.forEach((l, i) => paintText(ctx, l, hx, y0 + i * fit.lh + (1 - hp) * 12, { t, start: 0.9 + i * 0.12, photo: true, shade: 0.5 }));
    ctx.restore();

    // Date at the far end of the wide photo, small.
    const dp = prog(t, 1.4, 0.6);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    const dx = rev ? 696 : 1054;
    spaced(ctx, (text.date || '').toUpperCase(), dx, 34, 1.8, 'right');
    if (text.note) spaced(ctx, text.note, dx, 50, 1, 'right');
    ctx.restore();

    // The small print, tilted, over the seam.
    const pc = cells[printIdx];
    const pp = prog(t, 1.15, 0.8, easeBack);
    if (pp > 0 && pc.a > 0.004) {
      const b = grid.style.spacing === 'thick' ? 9 : grid.style.spacing === 'thin' ? 7 : 5;
      const q = 1 - pp;
      ctx.save();
      ctx.globalAlpha *= pc.a * clamp(pp * 1.7);
      ctx.translate(pc.x + pc.w / 2, pc.y + pc.h / 2 - q * 90);
      ctx.scale(1 - 0.1 * q, 1 - 0.1 * q);
      print(ctx, photos[printIdx], 0, 0, pc.w, pc.h, (rev ? -0.09 : 0.09) + q * 0.25 + Math.sin(t * 1.1) * 0.004, { border: b, bottom: b * 3, tapeColor: accent + 'D8' });
      ctx.restore();
    }
    grain(ctx, 0.05, W, SH);
  },
};
