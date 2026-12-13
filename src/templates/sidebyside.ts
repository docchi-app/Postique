import { easeOut, fitFont, prog, rrect, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, graphemes, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { MONO, SERIF, f } from './fonts';

const LAYOUTS: Layout[] = [
  { id: 'cols-2', name: '2 columns', nameHi: '2 कॉलम', cells: cellsOf([[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]]) },
  { id: 'cols-3', name: '3 columns', nameHi: '3 कॉलम', cells: cellsOf([[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]]) },
  { id: 'rows-2', name: '2 rows', nameHi: '2 पंक्ति', cells: cellsOf([[0, 0, 1, 0.5], [0, 0.5, 1, 0.5]]) },
];

const KIND: Record<string, string> = { 'cols-2': 'DIPTYCH', 'rows-2': 'DIPTYCH', 'cols-3': 'TRIPTYCH' };

export const sideBySideTpl: Template = {
  id: 'sidebyside',
  name: 'Side by side',
  nameHi: 'साथ-साथ',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'recap', 'friends'],
  slots: 3,
  duration: 4,
  accents: ['#C9D8F0', '#F1D4D0', '#DDE5C9', '#16161A'],
  samples: ['beach', 'mountain', 'city'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'then & now' },
    { key: 'labels', label: 'Labels (split with /)', labelHi: 'लेबल (/ से अलग करें)', value: 'then / now / next' },
  ],
  layouts: LAYOUTS,
  // Gallery line and placard stack up below the app's top buttons; the photos run on to the bottom edge.
  gridArea: { x: 16, y: 184, w: 328, h: 430 },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'paper' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    // Small gallery line on top: it says what the layout is
    const lp = prog(t, 0.05, 0.7);
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.fillStyle = sub;
    ctx.font = f(700, 8.5, MONO);
    spaced(ctx, 'N° 01  ·  ' + (KIND[grid.layout.id] ?? 'DIPTYCH'), 18, SAFE_TOP + 8, 2);
    ctx.fillStyle = ink;
    ctx.fillRect(18, SAFE_TOP + 18, 324 * lp, 1);
    ctx.restore();

    const labels = (text.labels || '')
      .split('/')
      .map((x) => x.trim())
      .filter(Boolean);
    grid.cells.forEach((c, i) => {
      const d = 0.2 + i * 0.16;
      const p = prog(t, d, 0.9, easeOut);
      tile(ctx, photos[i], c, { p, enter: 'wipe', zoom: 1 + 0.07 * (1 - prog(t, d, 1.8)) });
      const lab = labels[i];
      if (!lab || c.a < 0.5) return;
      // A solid label pill in the corner of the photo, sized to fit narrow columns
      const lp2 = prog(t, d + 0.55, 0.5, easeOut);
      if (lp2 <= 0) return;
      ctx.save();
      ctx.globalAlpha = lp2 * c.a;
      const max = c.w - 20;
      ctx.font = f(700, 9, MONO);
      let txt = lab.toUpperCase();
      // Cut between letter clusters, so Hindi marks are never left hanging.
      const cl = isDevanagari(txt) ? graphemes(txt) : [...txt];
      let n = cl.length;
      while (n > 2 && ctx.measureText(cl.slice(0, n).join('')).width + n * 1.2 + 16 > max) n--;
      txt = cl.slice(0, n).join('');
      const w = ctx.measureText(txt).width + txt.length * 1.2 + 16;
      const x = c.x + 10;
      // In the top corner of the photo: the bottom edge is under the app's reply bar.
      const y = c.y + 10 + (1 - lp2) * 6;
      ctx.fillStyle = 'rgba(14,14,16,0.78)';
      rrect(ctx, x, y, w, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#F7F5F0';
      spaced(ctx, txt, x + 8, y + 14.5, 1.2);
      ctx.restore();
    });

    // Placard under the gallery line, like a gallery wall label
    const cp = prog(t, 1.0, 0.8);
    ctx.save();
    const hc = hprog(cp);
    ctx.globalAlpha = hc;
    ctx.translate(0, (1 - hc) * 8);
    ctx.fillStyle = ink;
    const title = text.title || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 310, isDevanagari(title) ? 32 : 38, 8);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + 24 + reachUp(sizePx, title);
    ctx.textAlign = 'center';
    paintText(ctx, title, 180, base, { t, start: 1.0 });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = cp;
    ctx.translate(0, (1 - cp) * 8);
    ctx.fillStyle = grid.style.bg === 'paper' ? deep(accent) : ink;
    ctx.fillRect(168, base + reachDown(sizePx, title) + 6, 24, 2);
    ctx.restore();
    ctx.textAlign = 'left';
  },
};
