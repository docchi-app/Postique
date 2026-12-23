import { typedLines } from '../engine/lines';
import { clamp, easeOut, fitFont, prog, spaced } from '../engine/draw';
import { cellsOf, tile, type Layout } from '../engine/layout';
import { hprog, isDevanagari, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { byDate } from './datecopy';
import { ANTON, MONO, f } from './fonts';

// One photo across every tile. The layouts only differ in how many rows the puzzle has.
const whole = cellsOf([[0, 0, 1, 1]]);
const LAYOUTS: Layout[] = [
  { id: 'rows-3', name: '9 posts', nameHi: '9 पोस्ट', cells: whole, rows: 3 },
  { id: 'rows-2', name: '6 posts', nameHi: '6 पोस्ट', cells: whole, rows: 2 },
  { id: 'rows-1', name: '3 posts', nameHi: '3 पोस्ट', cells: whole, rows: 1 },
];

const fields = byDate((c) => [
  { key: 'title', label: 'Big title', labelHi: 'बड़ा टाइटल', value: c.hello ? `HELLO ${c.hello}` : 'the feed, refreshed' },
  { key: 'sub', label: 'Small line', labelHi: 'छोटी लाइन', value: c.hello ? 'new year, new feed' : 'same me, better edit' },
]);
const copy = byDate((c): { hinglish: Record<string, string> } => ({
  hinglish: c.hello ? { sub: 'naya saal, wahi hum, thoda better' } : { title: 'feed ka naya look', sub: 'wahi hum, thoda better' },
}));

export const puzzleTpl: Template = {
  id: 'puzzle',
  name: 'Profile puzzle',
  nameHi: 'प्रोफ़ाइल पज़ल',
  format: 'puzzle',
  puzzle: { cols: 3 },
  light: false,
  categories: ['grids', 'trending'],
  slots: 1,
  duration: 3,
  accents: ['#FFFFFF', '#D7FF3D', '#FF6A3D', '#F5E6C8'],
  samples: ['ladakh-tall'],
  // "HELLO 2027" only in the weeks around New Year (see datecopy.ts), so the words are getters.
  get fields() {
    return fields();
  },
  get copy() {
    return copy();
  },
  layouts: LAYOUTS,
  gridOptions: { spacing: false, corners: false, bg: false },
  gridDefault: { spacing: 'none', corners: 'sharp', bg: 'paper' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    const c = grid.cells[0];
    const W = c.w;
    const H = c.h;
    ctx.fillStyle = '#111114';
    ctx.fillRect(0, 0, W, H);
    // The photo is one picture across all the tiles; it settles in slowly.
    tile(ctx, photos[0], c, { p: prog(t, 0, 0.9), enter: 'fade', zoom: 1 + 0.06 * (1 - prog(t, 0, 2.6)) });

    // A soft shade at the bottom, so the title reads on any photo
    const g = ctx.createLinearGradient(0, H * 0.5, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.42)');
    ctx.fillStyle = g;
    ctx.fillRect(0, H * 0.5, W, H * 0.5);

    // The title runs across the tiles
    const title = (text.title || '').toUpperCase();
    const tp = hprog(prog(t, 0.5, 0.9, easeOut));
    const rows = typedLines(title);
    const sz = fitFont(ctx, (s) => f(400, s, ANTON), title, W - 80, Math.min(300, H * 0.3) / (rows > 1 ? rows * 0.8 : 1), 10);
    // typed lines grow upwards: the last one keeps the title's place
    const span = (rows - 1) * sz * (isDevanagari(title) ? 1.45 : 1.14);
    const base = H - 64;
    ctx.save();
    ctx.beginPath();
    // Hindi marks reach well above and below the line.
    if (isDevanagari(title)) ctx.rect(0, base - span - sz * 1.5, W, span + sz * 2);
    else ctx.rect(0, base - span - sz * 1.1, W, span + sz * 1.25);
    ctx.clip();
    ctx.fillStyle = accent;
    paintText(ctx, title, 40, base - span + (1 - tp) * (sz + span), { t, start: 0.5, photo: true, shade: 0.3 });
    ctx.restore();
    ctx.globalAlpha = clamp(prog(t, 0.9, 0.7));
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = f(700, Math.max(12, Math.min(24, H * 0.03)), MONO);
    spaced(ctx, (text.sub || '').toUpperCase(), 42, H - 26, 3);
    ctx.globalAlpha = 1;
  },
};
