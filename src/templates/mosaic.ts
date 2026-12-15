import { easeOut, ellipsize, fitFont, prog, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { ANTON, MONO, f } from './fonts';

const LAYOUTS: Layout[] = [
  {
    id: 'mosaic-5',
    name: 'Mosaic 5',
    nameHi: 'मोज़ेक 5',
    cells: cellsOf([
      [0, 0, 0.66, 0.5],
      [0.66, 0, 0.34, 0.25],
      [0.66, 0.25, 0.34, 0.25],
      [0, 0.5, 0.36, 0.5],
      [0.36, 0.5, 0.64, 0.5],
    ]),
  },
  {
    id: 'mosaic-7',
    name: 'Mosaic 7',
    nameHi: 'मोज़ेक 7',
    cells: cellsOf([
      [0, 0, 0.62, 0.4],
      [0.62, 0, 0.38, 0.2],
      [0.62, 0.2, 0.38, 0.2],
      [0, 0.4, 0.4, 0.3],
      [0.4, 0.4, 0.6, 0.3],
      [0, 0.7, 0.62, 0.3],
      [0.62, 0.7, 0.38, 0.3],
    ]),
  },
];

export const mosaicTpl: Template = {
  id: 'mosaic',
  name: 'Photo mosaic',
  nameHi: 'फ़ोटो मोज़ेक',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'travel', 'flashy'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 7,
  duration: 4,
  accents: ['#121214', '#F4EFE6', '#FF4D2E', '#2F45FF'],
  samples: ['goa-beach-wide', 'kerala-backwater', 'sand-feet', 'kulhad-chai', 'sunset-silhouette', 'palm-sky', 'thali'],
  fields: [
    { key: 'title', label: 'Big title', labelHi: 'बड़ा टाइटल', value: 'LONG WEEKEND' },
    { key: 'tag', label: 'Small line', labelHi: 'छोटी लाइन', value: 'goa · 4 days · 2026' },
  ],
  layouts: LAYOUTS,
  gridArea: { x: 10, y: 144, w: 340, h: 468 },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'accent' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    // Heavy title that slides up out of a mask
    const tp = hprog(prog(t, 0.05, 0.8));
    const title = (text.title || '').toUpperCase();
    ctx.font = f(400, 36, ANTON);
    fitFont(ctx, (s) => f(400, s, ANTON), title, 336, isDevanagari(title) ? 32 : 36, 10);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + reachUp(sizePx, title);
    ctx.save();
    ctx.beginPath();
    // Hindi marks reach higher and lower than Latin capitals.
    ctx.rect(0, base - reachUp(sizePx, title) - 6, 360, reachUp(sizePx, title) + reachDown(sizePx, title) + 10);
    ctx.clip();
    ctx.fillStyle = ink;
    paintText(ctx, title, 12, base + (1 - tp) * 60, { t, start: 0.05, photo: grid.style.bg === 'blur', shade: 0.3 });
    ctx.restore();
    ctx.globalAlpha = prog(t, 0.4, 0.6);
    ctx.fillStyle = grid.style.bg === 'paper' ? deep(accent) : sub;
    ctx.font = f(700, 8.5, MONO);
    spaced(ctx, ellipsize(ctx, (text.tag || '').toUpperCase(), 330, 1.8), 13, base + reachDown(sizePx, title) + 13, 1.8);
    ctx.globalAlpha = 1;

    // Tiles slide in from alternating sides; the big one fades in under them
    grid.cells.forEach((c, i) => {
      const d = 0.15 + i * 0.1;
      const enter = i === 0 ? 'fade' : i % 2 ? 'up' : 'down';
      tile(ctx, photos[i], c, { p: prog(t, d, 0.8, easeOut), enter, zoom: 1 + 0.08 * (1 - prog(t, d, 2)) });
    });
  },
};
