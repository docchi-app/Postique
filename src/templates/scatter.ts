import { easeBack, fitFont, prog, scribble, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, printTile, type Layout } from '../engine/layout';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';

// Cells are the prints' outer size and top-left corner, as fractions of the area. Photo 1 is the top print.
const LAYOUTS: Layout[] = [
  {
    id: 'scatter-3',
    name: '3 prints',
    nameHi: '3 प्रिंट',
    kind: 'scatter',
    cells: cellsOf([
      [0.44, 0.27, 0.52, 0.42, 4],
      [0.02, 0.01, 0.5, 0.4, -6],
      [0.05, 0.58, 0.5, 0.4, -4],
    ]),
  },
  {
    id: 'scatter-4',
    name: '4 prints',
    nameHi: '4 प्रिंट',
    kind: 'scatter',
    cells: cellsOf([
      [0.04, 0.03, 0.46, 0.38, -6],
      [0.5, 0.09, 0.46, 0.38, 5],
      [0.03, 0.52, 0.46, 0.38, 4],
      [0.51, 0.59, 0.45, 0.38, -5],
    ]),
  },
  {
    id: 'scatter-5',
    name: '5 prints',
    nameHi: '5 प्रिंट',
    kind: 'scatter',
    cells: cellsOf([
      [0.29, 0.31, 0.42, 0.33, 2],
      [0.02, 0.0, 0.43, 0.33, -7],
      [0.55, 0.03, 0.43, 0.33, 6],
      [0.03, 0.64, 0.43, 0.33, 5],
      [0.54, 0.66, 0.43, 0.33, -5],
    ]),
  },
];

export const scatterTpl: Template = {
  id: 'scatter',
  name: 'Polaroid scatter',
  nameHi: 'पोलरॉइड बिखरे',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'friends', 'travel'],
  slots: 5,
  duration: 5,
  accents: ['#E8DCC8', '#D9E6E3', '#F3DCDC', '#23232B'],
  samples: ['friends-sunset-backs', 'hands-linked', 'sunset-silhouette', 'kulhad-chai', 'road-trip-feet'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'our little archive' },
    { key: 'caption', label: 'Handwritten caption', labelHi: 'हाथ से लिखा कैप्शन', value: 'best days, always' },
  ],
  layouts: LAYOUTS,
  gridArea: { x: 12, y: 84, w: 336, h: 496 },
  gridOptions: { spacing: true, corners: false, bg: true },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'paper' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    const hp = prog(t, 0.05, 0.8);
    const hh = hprog(hp);
    ctx.save();
    ctx.globalAlpha = hh;
    ctx.translate(0, (1 - hh) * 8);
    ctx.fillStyle = ink;
    const title = text.title || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 320, 34, 8);
    paintText(ctx, title, 20, 56, { t, start: 0.05 });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.translate(0, (1 - hp) * 8);
    ctx.fillStyle = sub;
    ctx.font = f(700, 8, MONO);
    spaced(ctx, 'PINNED WITH LOVE', 20, 72, 2);
    ctx.restore();

    // Prints drop onto the table one by one. The first photo lies on top, so draw it last.
    const tape = grid.style.bg === 'accent' ? 'rgba(255,255,255,0.6)' : 'rgba(240,226,180,0.82)';
    for (let i = grid.cells.length - 1; i >= 0; i--) {
      const p = prog(t, 0.25 + (grid.cells.length - 1 - i) * 0.22, 0.8, easeBack);
      printTile(ctx, photos[i], grid.cells[i], { p, tape });
    }

    const cp = prog(t, 1.5, 0.7);
    if (cp > 0) {
      ctx.save();
      ctx.globalAlpha = hprog(cp);
      ctx.fillStyle = ink;
      const cap = text.caption || '';
      fitFont(ctx, (s) => f(700, s, HAND), cap, 280, 32, 8);
      ctx.textAlign = 'center';
      paintText(ctx, cap, 180, 606, { t, start: 1.5 });
      ctx.globalAlpha = cp;
      const w = Math.min(280, ctx.measureText(cap).width);
      scribble(ctx, 180 - w / 2, 614, w, grid.style.bg === 'paper' ? deep(accent) : sub, cp);
      ctx.restore();
    }
  },
};
