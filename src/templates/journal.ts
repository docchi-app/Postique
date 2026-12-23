import { fillLines } from '../engine/lines';
import { fitFont, grain, photoIn, prog, rrect, spaced, wrap } from '../engine/draw';
import { hprog, isDevanagari, lineScale, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';

const W = 1440;
const H = 450;

export const journalTpl: Template = {
  id: 'journal',
  hidden: true,
  name: 'Weekend journal',
  nameHi: 'वीकेंड जर्नल',
  format: 'carousel',
  pages: 4,
  light: true,
  categories: ['carousel', 'friends', 'travel'],
  slots: 3,
  duration: 4,
  accents: ['#FF5A36', '#2F45FF', '#2E8B57', '#1A1A1A'],
  samples: ['himachal-road', 'coffee-view', 'maggi-hills'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'a slow weekend in the hills' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: '12—14 DEC' },
    { key: 'c1', label: 'Photo 1 note', labelHi: 'फ़ोटो 1 नोट', value: 'the drive up' },
    { key: 'c2', label: 'Photo 2 note', labelHi: 'फ़ोटो 2 नोट', value: 'coffee with a view' },
    { key: 'c3', label: 'Photo 3 note', labelHi: 'फ़ोटो 3 नोट', value: 'maggi tastes better here' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const ink = '#1A1A1A';
    ctx.fillStyle = '#F1ECE2';
    ctx.fillRect(0, 0, W, H);

    // Cover slide
    const cp = prog(t, 0, 0.8);
    ctx.globalAlpha = cp;
    ctx.fillStyle = ink;
    ctx.font = f(700, 9, MONO);
    spaced(ctx, 'VOL. 01', 24, 34, 1.5);
    spaced(ctx, (text.date || '').toUpperCase(), 336, 34, 1.5, 'right');
    // Biggest size where the title fits in four lines of the cover column.
    const title = text.title || '';
    const ls = lineScale(title);
    let size = 50;
    let lines: string[] = [];
    for (; size >= 12; size -= 2) {
      ctx.font = f(400, size, SERIF, true);
      lines = wrap(ctx, title, 300);
      // Hindi lines are taller, so they get less room to stack.
      const room = isDevanagari(title) ? 205 : 1e9;
      if (lines.length <= 4 && (lines.length - 1) * size * ls + size <= room && lines.every((l) => ctx.measureText(l).width <= 300)) break;
    }
    lines = lines.slice(0, 4);
    const hl = hprog(cp);
    ctx.globalAlpha = hl;
    lines.forEach((l, i) => paintText(ctx, l, 24, 112 + i * size * ls + (1 - hl) * 14, { t, start: i * 0.1 }));
    ctx.globalAlpha = cp;
    const notes = [text.c1, text.c2, text.c3];
    notes.forEach((n, i) => {
      const np = prog(t, 0.5 + i * 0.15, 0.5);
      ctx.globalAlpha = np;
      const y = 330 + i * 26;
      ctx.fillStyle = accent;
      ctx.font = f(700, 10, MONO);
      ctx.fillText(`0${i + 1}`, 24, y);
      ctx.fillStyle = ink;
      fitFont(ctx, (s) => f(400, s, SERIF, true), n || '', 270, 18, 10);
      fillLines(ctx, n || '', 56, y);
    });
    ctx.globalAlpha = cp;
    ctx.fillStyle = accent;
    ctx.font = f(700, 22, HAND);
    ctx.fillText('swipe →', 250, 422);
    ctx.globalAlpha = 1;

    // Photo slides
    for (let i = 0; i < 3; i++) {
      const x = 360 * (i + 1);
      const p = prog(t, 0.3 + i * 0.2, 0.8);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(0, (1 - p) * 18);
      ctx.fillStyle = ink;
      ctx.font = f(700, 9, MONO);
      spaced(ctx, `0${i + 1} / 03`, x + 24, 34, 1.5);
      spaced(ctx, String(i + 2), x + 336, 34, 1.5, 'right');
      photoIn(ctx, photos[i], () => rrect(ctx, x + 24, 50, 312, 300, 6), x + 24, 50, 312, 300, 1.04);
      ctx.fillStyle = ink;
      fitFont(ctx, (s) => f(700, s, HAND), notes[i] || '', 300, 30, 14);
      fillLines(ctx, notes[i] || '', x + 24, 394);
      ctx.restore();
    }

    // A thread that runs through every slide.
    const lp = prog(t, 0.4, 2);
    ctx.strokeStyle = 'rgba(26,26,26,0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(24, 426);
    ctx.lineTo(24 + (W - 48) * lp, 426);
    ctx.stroke();
    ctx.fillStyle = accent;
    for (let i = 0; i < 4; i++) {
      const cx = 180 + i * 360;
      if (24 + (W - 48) * lp < cx) continue;
      ctx.beginPath();
      ctx.arc(cx, 426, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    grain(ctx, 0.08, W, H);
  },
};
