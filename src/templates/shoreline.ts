import { typedLines } from '../engine/lines';
import { clamp, easeBack, grain, photoIn, prog, scribble, spaced } from '../engine/draw';
import { drawGridBackground, gridInk, gridLight, type Layout } from '../engine/layout';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { SLIDE_W } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';
import { cellsFrom, fitLines, matted, SH } from './seam';

/*
 * Shoreline: photo 1 runs across the first slides, tilted prints sit on the seams, and the last slide is
 * a paper page with one framed photo. Cells, in order: the big photo, the prints, [a second full-bleed
 * photo on the 5-slide layout], the framed photo. Prints are outer sizes with their tilt in degrees.
 */
const PRINT_W = 138;
const PRINT_H = 172;
const print = (cx: number, y: number, rot: number) => [cx - PRINT_W / 2, y, PRINT_W, PRINT_H, rot];
const frame = (pages: number) => [(pages - 1) * SLIDE_W + 75, 34, 210, 300, 0];

const L = (id: string, name: string, nameHi: string, pages: number, rects: number[][]): Layout => ({
  id,
  name,
  nameHi,
  kind: 'scatter',
  pages,
  cells: cellsFrom(SLIDE_W * pages, rects),
});

const LAYOUTS: Layout[] = [
  L('shore-3', '3 slides', '3 स्लाइड', 3, [[0, 0, 720, SH], print(360, 64, -6), print(720, 236, 5), frame(3)]),
  L('shore-4', '4 slides', '4 स्लाइड', 4, [[0, 0, 1080, SH], print(360, 64, -6), print(720, 244, 5), print(1080, 70, -5), frame(4)]),
  L('shore-5', '5 slides', '5 स्लाइड', 5, [[0, 0, 1080, SH], print(360, 64, -6), print(1080, 236, 5), print(1440, 70, -5), [1080, 0, SLIDE_W, SH], frame(5)]),
];

export const shorelineTpl: Template = {
  id: 'shoreline',
  name: 'Trip carousel, 3–5 slides',
  nameHi: 'ट्रिप कैरोसेल, 3–5 स्लाइड',
  format: 'carousel',
  pages: 3,
  light: (a, g) => gridLight(g, a),
  categories: ['carousel', 'trending', 'travel'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 6,
  duration: 3.5,
  accents: ['#D7FF3D', '#FFFFFF', '#FF8A3D', '#8FD3FF'],
  samples: ['gokarna-coast', 'sunset-silhouette', 'sand-feet', 'friends-sunset-backs', 'palm-sky', 'kerala-backwater'],
  layouts: LAYOUTS,
  gridOptions: { spacing: true, corners: false, bg: true },
  gridDefault: { spacing: 'thin', corners: 'sharp', bg: 'paper' },
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'Shoreline days' },
    { key: 'caption', label: 'Handwritten caption', labelHi: 'हाथ से लिखा कैप्शन', value: 'salt in my hair' },
    { key: 'place', label: 'Place', labelHi: 'जगह', value: 'GOKARNA' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: 'DEC 2026' },
  ],
  draw({ ctx, t, photos, text, accent, grid }) {
    if (!grid) return;
    const pages = grid.layout.pages ?? 3;
    const W = SLIDE_W * pages;
    const cells = grid.cells;
    const last = SLIDE_W * (pages - 1);
    const five = pages === 5;
    const frameIdx = cells.length - 1;
    const { sub } = gridInk(grid.style, accent);

    // The last slide is paper (or the colour, or the first photo blurred): the bg toggle lives here.
    ctx.save();
    ctx.beginPath();
    ctx.rect(last, 0, SLIDE_W, SH);
    ctx.clip();
    ctx.translate(last, 0);
    drawGridBackground(ctx, grid.style, accent, photos, SLIDE_W, SH, grid);
    ctx.restore();

    // Full-bleed photos. The first settles from a slight zoom.
    const bgP = prog(t, 0, 1);
    const sc = ctx.createLinearGradient(0, 0, 0, SH);
    sc.addColorStop(0, 'rgba(0,0,0,0.34)');
    sc.addColorStop(0.28, 'rgba(0,0,0,0)');
    sc.addColorStop(0.5, 'rgba(0,0,0,0)');
    sc.addColorStop(1, 'rgba(0,0,0,0.62)');
    const bigs = five ? [0, 4] : [0];
    for (const i of bigs) {
      const c = cells[i];
      if (!c || c.a <= 0.004) continue;
      ctx.save();
      ctx.globalAlpha *= c.a * clamp(bgP * 1.6);
      photoIn(ctx, photos[i], () => (ctx.beginPath(), ctx.rect(c.x, c.y, c.w, c.h)), c.x, c.y, c.w, c.h, 1.1 - 0.1 * bgP);
      ctx.fillStyle = sc;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.restore();
    }

    // Prints on the seams: they drop in one after another, tape on top.
    const printEnd = five ? 4 : frameIdx;
    for (let i = 1; i < printEnd; i++) {
      const c = cells[i];
      if (!c) continue;
      const p = prog(t, 0.35 + (i - 1) * 0.28, 0.75, easeBack);
      if (p <= 0) continue;
      const sway = Math.sin(t * 1.1 + i * 1.7) * 0.004;
      matted(ctx, photos[i], c, p, c.pad, c.pad * 3, accent + 'D8', sway);
    }

    // Slide 1: place, date, and the big headline over the photo.
    const lp = prog(t, 0.15, 0.7);
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.place || '').toUpperCase(), 22, 34, 1.8);
    spaced(ctx, (text.date || '').toUpperCase(), 22, 49, 1.8);
    ctx.restore();

    const title = text.title || '';
    const fit = fitLines(ctx, title, SLIDE_W - 48, 76, 30, 2, (s) => f(400, s, SERIF, true));
    const hp = hprog(prog(t, 0.3, 0.9));
    ctx.save();
    ctx.globalAlpha = hp;
    ctx.font = f(400, fit.size, SERIF, true);
    ctx.fillStyle = '#fff';
    const y0 = SH - 62 - (fit.lines.length - 1) * fit.lh;
    fit.lines.forEach((l, i) => paintText(ctx, l, 22, y0 + i * fit.lh + (1 - hp) * 14, { t, start: 0.3 + i * 0.12, photo: true, shade: 0.45 }));
    ctx.restore();
    // A loose underline in the accent colour.
    scribble(ctx, 22, SH - 40, 150, accent, prog(t, 1.0, 0.7));

    // The last slide: a white-matted frame, a handwritten line, and the small print.
    const fc = cells[frameIdx];
    const fp = prog(t, 0.9, 0.8, easeBack);
    if (fc && fp > 0) {
      const bottom = 54;
      matted(ctx, photos[frameIdx], fc, fp, 12, bottom, null, 0);
      const cp = prog(t, 1.5, 0.6);
      if (cp > 0 && text.caption) {
        const q = 1 - fp;
        ctx.save();
        ctx.globalAlpha = hprog(cp) * fc.a;
        ctx.fillStyle = '#222';
        const cx = fc.x + fc.w / 2;
        const cyBase = fc.y + fc.h - 17 - q * 90;
        ctx.textAlign = 'center';
        const cf = fitLines(ctx, text.caption, fc.w - 30, typedLines(text.caption) > 1 ? 22 : 28, 12, typedLines(text.caption), (s) => f(700, s, HAND));
        ctx.font = f(700, cf.size, HAND);
        paintText(ctx, cf.lines.join('\n'), cx, cyBase - ((cf.lines.length - 1) * cf.size * 1.14) / 2, { t, start: 1.5, keep: true });
        ctx.restore();
        ctx.textAlign = 'left';
      }
    }
    // Place and date again on the paper, small.
    const pp = prog(t, 1.6, 0.6);
    ctx.save();
    ctx.globalAlpha = pp;
    ctx.fillStyle = sub;
    ctx.font = f(700, 9, MONO);
    ctx.textAlign = 'left';
    const cx = last + SLIDE_W / 2;
    spaced(ctx, `${(text.place || '').toUpperCase()}  ·  ${(text.date || '').toUpperCase()}`, cx, SH - 38, 1.6, 'center');
    ctx.restore();
    grain(ctx, 0.06, W, SH);
  },
};
