import { clamp, cover, grain, prog, easeBack, spaced } from '../engine/draw';
import type { Layout } from '../engine/layout';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { SLIDE_W } from '../engine/types';
import { MONO, SERIF, f } from './fonts';
import { cellsFrom, cutout, fitLines, SH } from './seam';

/*
 * Cut-outs: one photo behind the whole strip, and tall portrait photos with a soft shadow spaced evenly
 * across it, so some of them sit on the seams on purpose. Cell 0 is the backdrop, then the cut-outs.
 */
const CW = 132;
const CH = 236;
// Evenly spaced centres: with 3 slides they cross both seams; with 2 slides the middle one crosses the seam.
const row = (pages: number, ys: number[]) => {
  const n = ys.length;
  const W = SLIDE_W * pages;
  const pitch = W / n;
  return [[0, 0, W, SH], ...ys.map((y, i) => [pitch * (i + 0.5) - CW / 2, y, CW, CH, 0])];
};
const TILT = [-0.05, 0.04, -0.035, 0.05];
const L = (id: string, name: string, nameHi: string, pages: number, ys: number[]): Layout => ({
  id,
  name,
  nameHi,
  kind: 'grid',
  pages,
  cells: cellsFrom(SLIDE_W * pages, row(pages, ys)),
});

const LAYOUTS: Layout[] = [
  L('cutouts-3', '3 slides', '3 स्लाइड', 3, [190, 70, 200, 96]),
  L('cutouts-2', '2 slides', '2 स्लाइड', 2, [196, 76, 190]),
];

export const cutoutsTpl: Template = {
  id: 'cutouts',
  hidden: true,
  name: 'Cut-outs',
  nameHi: 'कट-आउट्स',
  format: 'carousel',
  pages: 3,
  categories: ['carousel', 'trending'],
  slots: 5,
  duration: 3.5,
  accents: ['#D7FF3D', '#FFFFFF', '#FF8A3D', '#8FD3FF'],
  samples: ['sunset-silhouette', 'rajasthan-wall', 'silhouette-window', 'dupatta-turned', 'monsoon-rain'],
  layouts: LAYOUTS,
  noAuto: true,
  gridOptions: { spacing: false, corners: true, bg: false },
  gridDefault: { spacing: 'none', corners: 'round', bg: 'paper' },
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'main character era' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: 'DEC 2026' },
  ],
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    const pages = grid.layout.pages ?? 3;
    const W = SLIDE_W * pages;
    const cells = grid.cells;

    // The backdrop: settles from a slight zoom, darker at the top where the headline sits.
    const bc = cells[0];
    const bp = prog(t, 0, 1);
    ctx.save();
    ctx.globalAlpha *= bc.a * clamp(bp * 1.6);
    cover(ctx, photos[0], bc.x, bc.y, bc.w, bc.h, 1.1 - 0.1 * bp, 0.5);
    const g = ctx.createLinearGradient(0, 0, 0, SH);
    g.addColorStop(0, 'rgba(0,0,0,0.5)');
    g.addColorStop(0.45, 'rgba(0,0,0,0.12)');
    g.addColorStop(1, 'rgba(0,0,0,0.3)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, SH);
    ctx.restore();

    // The cut-outs rise into place one after another.
    for (let i = 1; i < cells.length; i++) {
      const p = prog(t, 0.35 + (i - 1) * 0.22, 0.8, easeBack);
      if (p > 0) cutout(ctx, photos[i], cells[i], p, TILT[(i - 1) % TILT.length] + Math.sin(t * 1.0 + i * 1.9) * 0.004, cells[i].r);
    }

    // The headline, at the top of slide 1, clear of the first cut-out and the seam.
    const hp = hprog(prog(t, 0.4, 0.9));
    const fit = fitLines(ctx, text.title || '', 262, 58, 26, 2, (s) => f(400, s, SERIF, true));
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.fillStyle = '#fff';
    ctx.font = f(400, fit.size, SERIF, true);
    fit.lines.forEach((l, i) => paintText(ctx, l, 24, 76 + i * fit.lh + (1 - hp) * 12, { t, start: 0.4 + i * 0.12, photo: true, shade: 0.4 }));
    ctx.fillStyle = accent;
    ctx.fillRect(24, 30, 30 * hp, 3);
    ctx.restore();
    const dp = prog(t, 1, 0.6);
    ctx.save();
    ctx.globalAlpha = dp;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.date || '').toUpperCase(), 24, 76 + (fit.lines.length - 1) * fit.lh + 26, 1.8);
    ctx.restore();
    grain(ctx, 0.06, W, SH);
  },
};
