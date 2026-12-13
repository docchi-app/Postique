import { easeOut, ellipsize, fitFont, prog, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, measure, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { DISPLAY, MONO, f } from './fonts';

/** Equal cells, `cols` across and `rows` down. */
function even(cols: number, rows: number) {
  const a: number[][] = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) a.push([c / cols, r / rows, 1 / cols, 1 / rows]);
  return cellsOf(a);
}

const LAYOUTS: Layout[] = [
  { id: 'grid-2x2', name: '2 × 2', nameHi: '2 × 2', cells: even(2, 2) },
  { id: 'grid-2x3', name: '2 × 3', nameHi: '2 × 3', cells: even(2, 3) },
  { id: 'grid-3x3', name: '3 × 3', nameHi: '3 × 3', cells: even(3, 3) },
];

export const classicTpl: Template = {
  id: 'classic',
  name: 'Classic grid',
  nameHi: 'क्लासिक ग्रिड',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'friends', 'travel', 'recap'],
  slots: 9,
  duration: 4,
  accents: ['#141416', '#F3EEE4', '#FF5A36', '#1F3A5F'],
  samples: ['friends', 'cafe', 'beach', 'food', 'city', 'mountain', 'portrait', 'product', 'beach'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'THE WEEKEND' },
    { key: 'handle', label: 'Name or handle', labelHi: 'नाम या हैंडल', value: '@riya · 12.12.26' },
  ],
  layouts: LAYOUTS,
  // Title and handle share one line below the app's top buttons; the photos run on to the bottom edge.
  gridArea: { x: 14, y: 144, w: 332, h: 470 },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'accent' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    // The handle sits on the title's line, at the right, so the title takes the room that is left.
    ctx.font = f(700, 9, MONO);
    const handle = ellipsize(ctx, (text.handle || '').toUpperCase(), 150, 1.4);
    const hw = handle ? measure(ctx, handle) + handle.length * 1.4 + 14 : 0;
    const hp = hprog(prog(t, 0.05, 0.7));
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.translate(-(1 - hp) * 14, 0);
    ctx.fillStyle = ink;
    const title = (text.title || '').toUpperCase();
    fitFont(ctx, (s) => f(900, s, DISPLAY), title, 324 - hw, isDevanagari(title) ? 20 : 22, 8);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + 4 + reachUp(sizePx, title);
    paintText(ctx, title, 18, base, { t, start: 0.05 });
    ctx.restore();

    // Cells fill in reading order
    grid.cells.forEach((c, i) => {
      const d = 0.2 + i * 0.07;
      tile(ctx, photos[i], c, { p: prog(t, d, 0.7, easeOut), enter: 'pop', zoom: 1 + 0.06 * (1 - prog(t, d, 1.6)) });
    });

    // A rule that draws itself under the header, then the handle
    const fp = prog(t, 0.9, 0.8);
    ctx.save();
    ctx.fillStyle = sub;
    ctx.fillRect(18, 134, 324 * fp, 1);
    ctx.globalAlpha = fp;
    ctx.fillStyle = grid.style.bg === 'paper' ? deep(accent) : ink;
    ctx.font = f(700, 9, MONO);
    spaced(ctx, handle, 342, SAFE_TOP + 4 + reachUp(22, 'A'), 1.4, 'right');
    ctx.restore();
  },
};
