import { easeOut, ellipsize, fitFont, prog, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { SAFE_BOTTOM, SAFE_TOP, type Template } from '../engine/types';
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
  hidden: true,
  name: 'Classic grid',
  nameHi: 'क्लासिक ग्रिड',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'friends', 'travel', 'recap'],
  slots: 9,
  duration: 4,
  accents: ['#141416', '#F3EEE4', '#FF5A36', '#1F3A5F'],
  samples: ['friends-roadtrip', 'coffee-view', 'goa-beach-wide', 'thali', 'mumbai-seaface', 'spiti-valley', 'delhi-lane', 'autorickshaw', 'sunset-silhouette'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'THE WEEKEND' },
    { key: 'handle', label: 'Name or handle', labelHi: 'नाम या हैंडल', value: '' },
  ],
  layouts: LAYOUTS,
  // Title below the top buttons, the handle line above the bottom ones: the photos give up the room.
  gridArea: { x: 14, y: 114, w: 332, h: 408 },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'accent' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    const hp = hprog(prog(t, 0.05, 0.7));
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.translate(-(1 - hp) * 14, 0);
    ctx.fillStyle = ink;
    const title = (text.title || '').toUpperCase();
    fitFont(ctx, (s) => f(900, s, DISPLAY), title, 324, isDevanagari(title) ? 20 : 22, 8);
    const sizePx = fontPx(ctx.font);
    paintText(ctx, title, 18, SAFE_TOP + reachUp(sizePx, title), { t, start: 0.05 });
    ctx.restore();

    // Cells fill in reading order
    grid.cells.forEach((c, i) => {
      const d = 0.2 + i * 0.07;
      tile(ctx, photos[i], c, { p: prog(t, d, 0.7, easeOut), enter: 'pop', zoom: 1 + 0.06 * (1 - prog(t, d, 1.6)) });
    });

    // Footer: a rule that draws itself, then the handle. Nothing to say, nothing drawn.
    const handle = (text.handle || '').trim();
    if (handle) {
      const fp = prog(t, 0.9, 0.8);
      ctx.save();
      ctx.fillStyle = sub;
      ctx.fillRect(18, SAFE_BOTTOM - 20, 324 * fp, 1);
      ctx.globalAlpha = fp;
      ctx.fillStyle = grid.style.bg === 'paper' ? deep(accent) : ink;
      ctx.font = f(700, 9, MONO);
      spaced(ctx, ellipsize(ctx, handle.toUpperCase(), 230, 1.4), 18, SAFE_BOTTOM - 4, 1.4);
      ctx.restore();
    }
  },
};
