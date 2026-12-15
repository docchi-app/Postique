import { easeOut, ellipsize, fitFont, prog, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { DISPLAY, MONO, f } from './fonts';

function bands(n: number) {
  return cellsOf(Array.from({ length: n }, (_, i) => [0, i / n, 1, 1 / n]));
}

const LAYOUTS: Layout[] = [
  { id: 'strip-3', name: '3 bands', nameHi: '3 पट्टी', cells: bands(3) },
  { id: 'strip-4', name: '4 bands', nameHi: '4 पट्टी', cells: bands(4) },
];

export const stripsTpl: Template = {
  id: 'strips',
  name: 'Photo bands',
  nameHi: 'फ़ोटो पट्टियाँ',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'travel', 'recap'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 4,
  duration: 4,
  accents: ['#F5E9D3', '#FFD9CF', '#CFE3F5', '#121214'],
  samples: ['coffee-view', 'autorickshaw', 'dosa-breakfast', 'sunset-silhouette'],
  fields: [
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: '12 · 12 · 26' },
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'saturday roll' },
  ],
  layouts: LAYOUTS,
  gridArea: { x: 14, y: 132, w: 332, h: 472 },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'blur' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    // Date line: big number-style date, title in small caps on the right
    const hp = prog(t, 0.05, 0.8);
    const hh = hprog(hp);
    ctx.save();
    ctx.globalAlpha = hh;
    ctx.translate(0, (1 - hh) * 10);
    ctx.fillStyle = ink;
    const date = text.date || '';
    fitFont(ctx, (s) => f(900, s, DISPLAY), date, 190, isDevanagari(date) ? 22 : 24, 8);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + reachUp(sizePx, date);
    paintText(ctx, date, 18, base, { t, start: 0.05 });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.translate(0, (1 - hp) * 10);
    ctx.fillStyle = grid.style.bg === 'paper' ? deep(accent) : sub;
    ctx.font = f(700, 8.5, MONO);
    ctx.font = f(700, 8.5, MONO);
    spaced(ctx, ellipsize(ctx, (text.title || '').toUpperCase(), 124, 1.6), 342, base, 1.6, 'right');
    ctx.fillStyle = ink;
    ctx.fillRect(18, base + reachDown(sizePx, date) + 8, 324, 1);
    ctx.restore();

    // Bands sweep in from alternating sides and settle
    grid.cells.forEach((c, i) => {
      const d = 0.2 + i * 0.14;
      tile(ctx, photos[i], c, { p: prog(t, d, 0.85, easeOut), enter: i % 2 ? 'right' : 'left', zoom: 1 + 0.12 * (1 - prog(t, d, 2.2)) });
    });
  },
};
