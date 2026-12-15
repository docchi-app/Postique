import { easeBack, ellipsize, fitFont, prog, rrect, spaced } from '../engine/draw';
import { cellsOf, deep, drawGridBackground, gridInk, gridLight, tile, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { MONO, SERIF, f } from './fonts';

const LAYOUTS: Layout[] = [
  {
    id: 'bento-5',
    name: 'Bento 5',
    nameHi: 'बेंटो 5',
    // A pinwheel of four with a small tile in the middle.
    cells: cellsOf([
      [0, 0, 0.6, 0.4],
      [0.6, 0, 0.4, 0.6],
      [0.4, 0.6, 0.6, 0.4],
      [0, 0.4, 0.4, 0.6],
      [0.4, 0.4, 0.2, 0.2],
    ]),
  },
  {
    id: 'bento-4',
    name: 'Bento 4',
    nameHi: 'बेंटो 4',
    cells: cellsOf([
      [0, 0, 1, 0.36],
      [0, 0.36, 0.5, 0.64],
      [0.5, 0.36, 0.5, 0.3],
      [0.5, 0.66, 0.5, 0.34],
    ]),
  },
  {
    id: 'bento-6',
    name: 'Bento 6',
    nameHi: 'बेंटो 6',
    cells: cellsOf([
      [0, 0, 0.5, 0.55],
      [0.5, 0, 0.5, 0.27],
      [0.5, 0.27, 0.25, 0.28],
      [0.75, 0.27, 0.25, 0.28],
      [0, 0.55, 0.4, 0.45],
      [0.4, 0.55, 0.6, 0.45],
    ]),
  },
];

export const bentoTpl: Template = {
  id: 'bento',
  name: 'Bento recap',
  nameHi: 'बेंटो रीकैप',
  light: (a, g) => gridLight(g, a),
  categories: ['grids', 'trending', 'friends', 'recap'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 6,
  duration: 4,
  accents: ['#E4DAF5', '#D5E8DA', '#F7D9C6', '#1C1C20'],
  samples: ['kulhad-chai', 'cafe-window', 'mehendi-hands', 'flowers-window', 'diya-diwali', 'maggi-hills'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'little things' },
    { key: 'tag', label: 'Tag', labelHi: 'टैग', value: 'dec · week 50' },
  ],
  layouts: LAYOUTS,
  gridArea: { x: 16, y: 130, w: 328, h: 480 },
  gridDefault: { spacing: 'thick', corners: 'round', bg: 'paper' },
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    drawGridBackground(ctx, grid.style, accent, photos, 360, 640, grid);
    const { ink, sub } = gridInk(grid.style, accent);

    // Small title above the tiles
    const hp = prog(t, 0.05, 0.8);
    const hh = hprog(hp);
    ctx.save();
    ctx.fillStyle = ink;
    ctx.font = f(700, 8.5, MONO);
    const tag = ellipsize(ctx, (text.tag || '').toUpperCase(), 110, 1.4);
    const tw = tag ? ctx.measureText(tag).width + tag.length * 1.4 + 20 : 0;
    const title = text.title || '';
    ctx.globalAlpha = hh;
    ctx.translate(0, (1 - hh) * 10);
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 316 - tw - 8, isDevanagari(title) ? 32 : 36, 10);
    const sizePx = fontPx(ctx.font);
    paintText(ctx, title, 20, SAFE_TOP + reachUp(sizePx, title), { t, start: 0.05 });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.translate(0, (1 - hp) * 10);
    ctx.fillStyle = ink;
    if (tag) {
      ctx.font = f(700, 8.5, MONO);
      ctx.strokeStyle = sub;
      ctx.lineWidth = 1;
      rrect(ctx, 340 - tw, SAFE_TOP + 2, tw, 22, 11);
      ctx.stroke();
      ctx.fillStyle = grid.style.bg === 'paper' ? deep(accent) : ink;
      ctx.beginPath();
      ctx.arc(340 - tw + 11, SAFE_TOP + 13, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = sub;
      spaced(ctx, tag, 340 - tw + 19, SAFE_TOP + 16.5, 1.4);
    }
    ctx.restore();

    const shadow = grid.style.spacing === 'none' ? 0 : 14;
    grid.cells.forEach((c, i) => {
      const p = prog(t, 0.22 + i * 0.09, 0.75, easeBack);
      const zoom = 1 + 0.08 * (1 - prog(t, 0.22 + i * 0.09, 1.8));
      tile(ctx, photos[i], { ...c, r: c.r * 1.8 }, { p, zoom, shadow });
    });
  },
};
