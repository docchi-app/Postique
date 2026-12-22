import { fillLines } from '../engine/lines';
import { easeBack, fitFont, grain, photoIn, prog, rrect, star } from '../engine/draw';
import { cellsOf, type Layout } from '../engine/layout';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { byDate } from './datecopy';
import { HAND, MONO, SERIF, f } from './fonts';

type Card = { x: number; y: number; w: number; h: number; r: number; tape: number };
const CARDS: Card[] = [
  { x: 24, y: 136, w: 176, h: 214, r: -5, tape: -8 },
  { x: 176, y: 174, w: 160, h: 196, r: 6, tape: 10 },
  { x: 30, y: 376, w: 150, h: 184, r: 4, tape: 6 },
  { x: 168, y: 402, w: 168, h: 150, r: -4, tape: -12 },
];

// The four cards as fractions of the frame: x, y, w, h, tilt in degrees.
const fr = (c: Card) => [c.x / 360, c.y / 640, c.w / 360, c.h / 640, c.r];
const LAYOUTS: Layout[] = [
  { id: 'dump-4', name: '4 cards', nameHi: '4 कार्ड', kind: 'scatter', cells: cellsOf(CARDS.map(fr)) },
  {
    id: 'dump-3',
    name: '3 cards',
    nameHi: '3 कार्ड',
    kind: 'scatter',
    cells: cellsOf([
      [24, 136, 176, 214, -5],
      [176, 174, 160, 196, 6],
      [56, 386, 176, 196, 3],
    ].map(([x, y, w, h, r]) => [x / 360, y / 640, w / 360, h / 640, r])),
  },
];

const fields = byDate((c) => [
  { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'the week, mostly' },
  { key: 'note1', label: 'Note 1', labelHi: 'नोट 1', value: 'the gang ♡' },
  { key: 'note2', label: 'Note 2', labelHi: 'नोट 2', value: 'too much chai' },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: `${String(c.day).padStart(2, '0')} ${String(c.month).padStart(2, '0')} '${c.yy}` },
  { key: 'sticker', label: 'Sticker', labelHi: 'स्टिकर', value: '10/10' },
]);

export const dumpTpl: Template = {
  id: 'dump',
  name: 'Photo dump story',
  nameHi: 'फ़ोटो डंप स्टोरी',
  categories: ['trending', 'friends', 'travel'],
  light: true,
  slots: 4,
  duration: 7,
  accents: ['#FF5A36', '#2F45FF', '#1B1B1B', '#2E8B57'],
  samples: ['friends-citylights', 'chai-hand', 'goa-beach-wide', 'market-spice'],
  layouts: LAYOUTS,
  gridOptions: { spacing: false, corners: false, bg: false },
  // The date is today's (see datecopy.ts), so the words are getters.
  get fields() {
    return fields();
  },
  copy: { hinglish: { title: 'random hai, par apna hai', note1: 'apni gang ♡', note2: 'bohot saari chai' } },
  draw({ ctx, t, photos, text, accent, grid }) {
    ctx.fillStyle = '#EFEBE3';
    ctx.fillRect(0, 0, 360, 640);
    // Paper lines
    ctx.strokeStyle = 'rgba(0,0,0,0.05)';
    ctx.lineWidth = 1;
    for (let y = 24; y < 640; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(360, y);
      ctx.stroke();
    }

    // Title
    const tp = prog(t, 0, 0.6);
    const th = hprog(tp);
    ctx.globalAlpha = th;
    ctx.fillStyle = '#141414';
    fitFont(ctx, (s) => f(400, s, SERIF, true), text.title || '', 260, isDevanagari(text.title || '') ? 36 : 40, 20);
    const sizePx = fontPx(ctx.font);
    paintText(ctx, text.title || '', 24, SAFE_TOP + reachUp(sizePx, text.title || '') + (1 - th) * 10, { t, start: 0 });
    ctx.globalAlpha = tp;
    ctx.font = f(700, 9, MONO);
    ctx.fillStyle = accent;
    ctx.textAlign = 'right';
    ctx.fillText(text.date || '', 336, SAFE_TOP + 9);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;

    // Polaroids drop in one after another, then sway a little.
    // The layout decides where the cards go; without one, the original four are used.
    const cards: (Card & { a: number })[] = grid
      ? grid.cells.map((g, i) => ({ x: g.x, y: g.y, w: g.w, h: g.h, r: (g.rot * 180) / Math.PI, tape: CARDS[i % CARDS.length].tape, a: g.a }))
      : CARDS.map((c) => ({ ...c, a: 1 }));
    cards.forEach((c, i) => {
      const p = prog(t, 0.35 + i * 0.28, 0.6, easeBack);
      if (p <= 0 || c.a <= 0.004) return;
      const sway = Math.sin(t * 1.2 + i) * 0.6;
      ctx.save();
      ctx.translate(c.x + c.w / 2, c.y + c.h / 2 + (1 - p) * -60);
      ctx.rotate(((c.r + sway) * Math.PI) / 180);
      ctx.scale(0.85 + 0.15 * p, 0.85 + 0.15 * p);
      ctx.globalAlpha = Math.min(1, p * 1.5) * c.a;
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      ctx.shadowColor = 'transparent';
      const pad = 8;
      const ph = c.h - pad - 30;
      photoIn(
        ctx,
        photos[i],
        () => {
          ctx.beginPath();
          ctx.rect(-c.w / 2 + pad, -c.h / 2 + pad, c.w - pad * 2, ph);
        },
        -c.w / 2 + pad,
        -c.h / 2 + pad,
        c.w - pad * 2,
        ph,
      );
      // Tape
      ctx.save();
      ctx.translate(0, -c.h / 2);
      ctx.rotate((c.tape * Math.PI) / 180);
      ctx.fillStyle = 'rgba(240,226,180,0.78)';
      ctx.fillRect(-28, -9, 56, 18);
      ctx.restore();
      // Caption on the first two
      const note = i === 0 ? text.note1 : i === 1 ? text.note2 : '';
      if (note) {
        ctx.fillStyle = '#222';
        fitFont(ctx, (s) => f(700, s, HAND), note, c.w - 16, 19, 11);
        ctx.textAlign = 'center';
        fillLines(ctx, note || '', 0, c.h / 2 - 9, { up: true });
        ctx.textAlign = 'left';
      }
      ctx.restore();
    });

    // Sticker
    const sp = prog(t, 1.7, 0.5, easeBack);
    if (sp > 0 && text.sticker) {
      ctx.save();
      ctx.translate(292, 534);
      ctx.rotate(-0.2 + Math.sin(t * 2) * 0.04);
      ctx.scale(sp, sp);
      ctx.fillStyle = accent;
      star(ctx, 0, 0, 46);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      fitFont(ctx, (s) => f(700, s, HAND), text.sticker, 52, 24, 12);
      ctx.textAlign = 'center';
      ctx.fillText(text.sticker, 0, 7);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    // Stamp
    const st = prog(t, 2, 0.4);
    ctx.globalAlpha = st * 0.85;
    ctx.save();
    ctx.translate(70, 590);
    ctx.rotate(-0.08);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1.5;
    rrect(ctx, -46, -16, 92, 30, 6);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = f(700, 10, MONO);
    ctx.textAlign = 'center';
    ctx.fillText('MEMORIES', 0, 3);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    grain(ctx, 0.1);
  },
};
