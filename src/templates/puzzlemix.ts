import { easeBack, easeOut, fitFont, prog, spaced, wrap } from '../engine/draw';
import { cellsOf, luma, tile, type Layout } from '../engine/layout';
import { hprog, lineScale, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { ANTON, MONO, f } from './fonts';

const T = 1 / 3;
const LAYOUTS: Layout[] = [
  {
    id: 'mix-9',
    name: '9 posts',
    nameHi: '9 पोस्ट',
    rows: 3,
    // A big photo over a 2×2 block, four single photos, and a text tile in the corner.
    cells: [
      ...cellsOf([[0, 0, 2 * T, 2 * T], [2 * T, 0, T, T], [2 * T, T, T, T], [0, 2 * T, T, T], [T, 2 * T, T, T]]),
      { x: 2 * T, y: 2 * T, w: T, h: T, text: true },
    ],
  },
  {
    id: 'mix-6',
    name: '6 posts',
    nameHi: '6 पोस्ट',
    rows: 2,
    cells: [...cellsOf([[0, 0, 2 * T, 1], [2 * T, 0, T, 0.5]]), { x: 2 * T, y: 0.5, w: T, h: 0.5, text: true }],
  },
];

export const puzzleMixTpl: Template = {
  id: 'puzzlemix',
  hidden: true,
  name: 'Puzzle mix',
  nameHi: 'पज़ल मिक्स',
  format: 'puzzle',
  puzzle: { cols: 3 },
  light: (a) => luma(a) > 0.55,
  categories: ['grids', 'trending', 'friends'],
  slots: 5,
  duration: 3,
  accents: ['#D7FF3D', '#FF6A3D', '#F5E6C8', '#2F45FF'],
  samples: ['himachal-road', 'sunset-tall', 'kulhad-chai', 'mithai', 'mumbai-seaface'],
  fields: [
    { key: 'title', label: 'Text tile', labelHi: 'टेक्स्ट टाइल', value: 'new year' },
    { key: 'sub', label: 'Small line', labelHi: 'छोटी लाइन', value: 'same me ✿' },
  ],
  layouts: LAYOUTS,
  gridOptions: { spacing: false, corners: false, bg: false },
  gridDefault: { spacing: 'none', corners: 'sharp', bg: 'paper' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    const rows = grid.layout.rows ?? 3;
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, 810, 360 * rows);
    const textAt = grid.layout.cells.findIndex((c) => c.text);
    grid.cells.forEach((c, i) => {
      const d = 0.12 + i * 0.12;
      const p = prog(t, d, 0.8, easeBack);
      if (i === textAt) {
        drawTextTile(ctx, c, p, t, text, accent);
        return;
      }
      tile(ctx, photos[i], c, { p, zoom: 1 + 0.06 * (1 - prog(t, d, 2)) });
    });
  },
};

function drawTextTile(ctx: CanvasRenderingContext2D, c: { x: number; y: number; w: number; h: number; a: number }, p: number, t: number, text: Record<string, string>, accent: string) {
  if (c.a < 0.01 || p <= 0) return;
  const ink = luma(accent) > 0.55 ? '#111114' : '#FFFFFF';
  ctx.save();
  ctx.globalAlpha *= c.a * Math.min(1, p * 1.7);
  const s = 0.86 + 0.14 * p;
  ctx.translate(c.x + c.w / 2, c.y + c.h / 2);
  ctx.scale(s, s);
  ctx.translate(-c.w / 2, -c.h / 2);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, c.w, c.h);
  ctx.beginPath();
  ctx.rect(0, 0, c.w, c.h);
  ctx.clip();
  // Big title, as large as fits in the tile over up to four lines
  const title = (text.title || '').toUpperCase();
  const pad = c.w * 0.1;
  let size = c.h * 0.4;
  let lines: string[] = [];
  // Hindi lines need more room between them.
  const ls = lineScale(title) * 1.02;
  for (; size > 24; size -= 4) {
    ctx.font = f(400, size, ANTON);
    lines = wrap(ctx, title, c.w - pad * 2);
    if (lines.length <= 4 && lines.every((l) => ctx.measureText(l).width <= c.w - pad * 2) && lines.length * size * ls < c.h * 0.7) break;
  }
  ctx.font = f(400, size, ANTON);
  ctx.fillStyle = ink;
  const top = pad + size * 0.9;
  lines.slice(0, 4).forEach((l, i) =>
    paintText(ctx, l, pad, top + i * size * ls + (1 - hprog(easeOut(Math.min(1, (t - 0.4 - i * 0.1) / 0.6)))) * 20, { t, start: 0.4 + i * 0.1, keep: true }),
  );
  ctx.font = f(700, Math.max(12, c.h * 0.05), MONO);
  fitFont(ctx, (n) => f(700, n, MONO), (text.sub || '').toUpperCase(), c.w - pad * 2, Math.max(12, c.h * 0.05), 8);
  spaced(ctx, (text.sub || '').toUpperCase(), pad, c.h - pad, 2);
  ctx.restore();
}
