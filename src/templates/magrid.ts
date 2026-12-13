import { easeOut, ellipsize, prog, spaced, wrap } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, lineScale, paintText } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { MONO, SERIF, f } from './fonts';

const LAYOUTS: Layout[] = [
  { id: 'mag-3', name: 'Hero + 2', nameHi: 'हीरो + 2', cells: cellsOf([[0, 0, 1, 0.6], [0, 0.6, 0.5, 0.4], [0.5, 0.6, 0.5, 0.4]]) },
  { id: 'mag-4', name: 'Hero + 3', nameHi: 'हीरो + 3', cells: cellsOf([[0, 0, 1, 0.56], [0, 0.56, 1 / 3, 0.44], [1 / 3, 0.56, 1 / 3, 0.44], [2 / 3, 0.56, 1 / 3, 0.44]]) },
];

export const magGridTpl: Template = {
  id: 'magrid',
  name: 'Magazine grid',
  nameHi: 'मैगज़ीन ग्रिड',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'recap'],
  slots: 4,
  duration: 4,
  accents: ['#C8102E', '#111114', '#2F45FF', '#B8860B'],
  samples: ['portrait', 'cafe', 'mountain', 'food'],
  fields: [
    { key: 'headline', label: 'Headline', labelHi: 'हेडलाइन', value: 'The Soft Life' },
    { key: 'kicker', label: 'Issue line', labelHi: 'इश्यू लाइन', value: 'THE DECEMBER ISSUE' },
  ],
  layouts: LAYOUTS,
  // The masthead (issue line and headline) sits below the app's top buttons; the photos run on to the bottom edge.
  gridArea: { x: 16, y: 224, w: 328, h: 392 },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'paper' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);
    const mark = grid.style.bg === 'accent' ? ink : grid.style.bg === 'blur' ? '#F7F5F0' : deep(accent);

    // Masthead: kicker, rule, then the headline in a big italic serif (up to two lines)
    const mp = prog(t, 0.05, 0.8);
    ctx.save();
    ctx.globalAlpha = mp;
    ctx.fillStyle = sub;
    ctx.font = f(700, 8.5, MONO);
    spaced(ctx, ellipsize(ctx, (text.kicker || '').toUpperCase(), 324, 2), 18, SAFE_TOP + 9, 2);
    ctx.fillStyle = mark;
    ctx.fillRect(18, SAFE_TOP + 19, 28 * mp, 3);
    ctx.restore();

    const head = text.headline || '';
    // The masthead is 84 units tall (80 for Hindi, which stands taller): one big line, or two smaller ones.
    const zone = isDevanagari(head) ? 80 : 84;
    let size = isDevanagari(head) ? 60 : 70;
    // The size a font really has: a type style can scale the one asked for.
    let px = size;
    let lines: string[] = [];
    const dev = isDevanagari(head);
    for (; size >= 12; size -= 2) {
      ctx.font = f(400, size, SERIF, true);
      px = fontPx(ctx.font);
      lines = wrap(ctx, head, 324);
      // Every line must fit the masthead's height too (Hindi stands taller, and wide letters wrap to two lines).
      const tall = (lines.length - 1) * px * 0.95 * lineScale(head) + px * (dev ? 1.05 : 0.8) > zone;
      if (lines.length <= 2 && !tall && lines.every((l) => ctx.measureText(l).width <= 324)) break;
    }
    lines = lines.slice(0, 2);
    const lh = px * 0.95 * lineScale(head);
    // Anchored to the bottom of the masthead, so one line and two lines both sit on the same baseline.
    const base = SAFE_TOP + 24 + zone;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, base - zone - 4, 360, zone + 18);
    ctx.clip();
    ctx.fillStyle = ink;
    ctx.font = f(400, size, SERIF, true);
    lines.forEach((l, i) => {
      const hp = hprog(prog(t, 0.2 + i * 0.12, 0.8));
      paintText(ctx, l, 16, base - (lines.length - 1 - i) * lh + (1 - hp) * 50, { t, start: 0.2 + i * 0.12, photo: grid.style.bg === 'blur', shade: 0.3 });
    });
    ctx.restore();

    grid.cells.forEach((c, i) => {
      const d = 0.3 + i * 0.12;
      tile(ctx, photos[i], c, { p: prog(t, d, 0.85, easeOut), enter: i === 0 ? 'fade' : 'up', zoom: 1 + (i === 0 ? 0.1 : 0.06) * (1 - prog(t, d, 2.2)) });
    });
  },
};
