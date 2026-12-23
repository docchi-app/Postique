import { typedLines } from '../engine/lines';
import { fillLines } from '../engine/lines';
import { cover, easeBack, fitFont, grain, photoIn, prog, spaced } from '../engine/draw';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';

const W = 1080;
const H = 450;

export const panoramaTpl: Template = {
  id: 'panorama',
  name: '3-slide panorama',
  nameHi: '3 स्लाइड का पैनोरमा',
  format: 'carousel',
  pages: 3,
  categories: ['carousel', 'travel', 'trending'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 2,
  duration: 4,
  accents: ['#D7FF3D', '#FFFFFF', '#FF8A3D', '#8FD3FF'],
  samples: ['goa-beach-wide', 'sand-feet'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'Goa, finally.' },
    { key: 'caption', label: 'Caption', labelHi: 'कैप्शन', value: 'best 3 days ever' },
    { key: 'place', label: 'Place', labelHi: 'जगह', value: 'PALOLEM, GOA' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: 'DEC 2026' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    // One photo across all three slides, settling into place.
    cover(ctx, photos[0], 0, 0, W, H, 1.08 - 0.06 * prog(t, 0, 2.4), 0.5);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(0,0,0,0.35)');
    g.addColorStop(0.3, 'rgba(0,0,0,0)');
    g.addColorStop(0.55, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Slide numbers and swipe hints
    const hp = prog(t, 0.2, 0.6);
    ctx.globalAlpha = hp;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    for (let i = 0; i < 3; i++) {
      spaced(ctx, `0${i + 1} / 03`, i * 360 + 18, 30, 1.5);
      if (i < 2) spaced(ctx, 'SWIPE →', i * 360 + 342, 30, 1.5, 'right');
    }
    ctx.globalAlpha = 1;

    // The title runs across the first seam, revealed left to right.
    const title = text.title || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 640, 150, 40);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 24 + 680 * hprog(prog(t, 0.3, 1.3)), H);
    ctx.clip();
    ctx.fillStyle = '#fff';
    paintText(ctx, title, 24, H - 56, { t, start: 0.3, photo: true, shade: 0.4 });
    ctx.restore();

    // A line that carries the eye from slide to slide.
    const lp = prog(t, 0.6, 1.6);
    ctx.fillStyle = accent;
    ctx.fillRect(24, H - 38, (W - 48) * lp, 2);
    ctx.beginPath();
    ctx.arc(24 + (W - 48) * lp, H - 37, 4, 0, Math.PI * 2);
    ctx.fill();

    // Slide 3: a polaroid of the second photo
    const pp = prog(t, 0.9, 0.7, easeBack);
    if (pp > 0) {
      ctx.save();
      ctx.translate(720 + 180, 170 - (1 - pp) * 40);
      ctx.rotate(0.07);
      ctx.globalAlpha = Math.min(1, pp * 1.4);
      ctx.shadowColor = 'rgba(0,0,0,0.35)';
      ctx.shadowBlur = 24;
      ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#fff';
      ctx.fillRect(-110, -120, 220, 262);
      ctx.shadowColor = 'transparent';
      photoIn(ctx, photos[1], () => (ctx.beginPath(), ctx.rect(-100, -110, 200, 200)), -100, -110, 200, 200);
      ctx.fillStyle = '#222';
      fitFont(ctx, (s) => f(700, s, HAND), text.caption || '', 190, typedLines(text.caption || '') > 1 ? 17 : 24, 12);
      ctx.textAlign = 'center';
      fillLines(ctx, text.caption || '', 0, typedLines(text.caption || '') > 1 ? 133 : 126, { up: true });
      ctx.restore();
      ctx.textAlign = 'left';
    }
    ctx.globalAlpha = hp;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.place || '').toUpperCase(), 720 + 18, H - 52, 1.5);
    spaced(ctx, (text.date || '').toUpperCase(), 1080 - 18, H - 52, 1.5, 'right');
    ctx.globalAlpha = 1;
    grain(ctx, 0.1, W, H);
  },
};
