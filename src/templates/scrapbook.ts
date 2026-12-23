import { fillLines } from '../engine/lines';
import { doodleArrow, easeBack, fitFont, grain, heart, print, prog, scribble, star, wrap } from '../engine/draw';
import { hprog, isDevanagari, lineScale, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';

const W = 1080;
const H = 450;
const PRINTS: [number, number, number, number, number][] = [
  [118, 290, 172, 206, -0.1],
  [338, 150, 176, 146, 0.08],
  [540, 300, 196, 236, -0.05],
  [726, 140, 160, 176, 0.11],
  [880, 304, 186, 214, 0.06],
  [1004, 118, 118, 138, -0.13],
];

export const scrapbookTpl: Template = {
  id: 'scrapbook',
  name: '3-slide scrapbook',
  nameHi: '3 स्लाइड का स्क्रैपबुक',
  format: 'carousel',
  pages: 3,
  light: true,
  categories: ['carousel', 'friends', 'trending', 'travel'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 6,
  duration: 3.5,
  accents: ['#FF5A36', '#2F45FF', '#E0447C', '#2E8B57'],
  samples: ['road-trip-feet', 'goa-beach-wide', 'chaat', 'kerala-backwater', 'friends-dhaba', 'autorickshaw'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'our little adventures' },
    { key: 'n1', label: 'Note 1', labelHi: 'नोट 1', value: 'core memory' },
    { key: 'n2', label: 'Note 2', labelHi: 'नोट 2', value: 'we laughed so much' },
    { key: 'n3', label: 'Note 3', labelHi: 'नोट 3', value: 'again soon?' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#F1E9DB';
    ctx.fillRect(0, 0, W, H);
    // Dot grid, like a bullet journal
    ctx.fillStyle = 'rgba(60,40,20,0.12)';
    for (let x = 12; x < W; x += 18) for (let y = 12; y < H; y += 18) ctx.fillRect(x, y, 1.4, 1.4);

    const tp = prog(t, 0, 0.7);
    ctx.globalAlpha = hprog(tp);
    ctx.fillStyle = '#1A1A1A';
    // The title takes up to three lines (two in Hindi, which is taller); a wider type style gets a smaller size.
    const title = text.title || '';
    const maxLines = isDevanagari(title) ? 2 : 3;
    let size = 40;
    let lines: string[] = [];
    for (; size > 16; size -= 2) {
      ctx.font = f(400, size, SERIF, true);
      lines = wrap(ctx, title, 200);
      if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= 200)) break;
    }
    ctx.font = f(400, size, SERIF, true);
    const step = size * 0.95 * lineScale(title);
    lines.slice(0, maxLines).forEach((l, i) => paintText(ctx, l, 24, 58 + i * step, { t, start: i * 0.1 }));
    ctx.globalAlpha = 1;
    scribble(ctx, 24, 140, 150, accent, prog(t, 0.5, 0.6));

    PRINTS.forEach(([x, y, w, h, r], i) => {
      const p = prog(t, 0.2 + i * 0.16, 0.6, easeBack);
      if (p <= 0) return;
      ctx.save();
      ctx.globalAlpha = Math.min(1, p * 1.6);
      ctx.translate(x, y - (1 - p) * 30);
      ctx.scale(0.9 + 0.1 * p, 0.9 + 0.1 * p);
      print(ctx, photos[i], 0, 0, w, h, r, { border: 6, tapeColor: i % 2 ? 'rgba(255,190,200,0.85)' : undefined });
      ctx.restore();
    });

    const np = prog(t, 1.4, 0.6);
    ctx.globalAlpha = np;
    ctx.fillStyle = '#1A1A1A';
    const note = (s: string, x: number, y: number, max: number) => {
      fitFont(ctx, (z) => f(700, z, HAND), s, max, 26, 12);
      fillLines(ctx, s, x, y);
    };
    note(text.n1 || '', 206, 414, 150);
    note(text.n2 || '', 404, 52, 150);
    note(text.n3 || '', 960, 430, 110);
    ctx.globalAlpha = 1;
    doodleArrow(ctx, 250, 392, 300, 236, accent, prog(t, 1.5, 0.6));
    doodleArrow(ctx, 470, 66, 520, 172, accent, prog(t, 1.6, 0.6));

    // Doodles
    const dp = prog(t, 1.7, 0.5, easeBack);
    ctx.fillStyle = accent;
    heart(ctx, 612, 40, 22 * dp);
    ctx.fill();
    star(ctx, 800, 412, 12 * dp);
    ctx.fill();
    star(ctx, 640, 410, 7 * dp);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.font = f(700, 8, MONO);
    ctx.fillStyle = '#1A1A1A';
    ctx.fillText('PAGE 01', 300, 438);
    ctx.fillText('PAGE 02', 660, 438);
    ctx.globalAlpha = 1;
    grain(ctx, 0.08, W, H);
  },
};
