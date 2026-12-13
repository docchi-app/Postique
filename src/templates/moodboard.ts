import { easeBack, fitFont, grain, palette, photoIn, prog, rrect, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { HAND, MONO, SANS, SERIF, f } from './fonts';

export const moodboardTpl: Template = {
  id: 'moodboard',
  name: 'Moodboard',
  nameHi: 'मूडबोर्ड',
  light: true,
  categories: ['trending', 'travel'],
  slots: 4,
  duration: 6,
  accents: ['#1A1A1A', '#FF5A36', '#2F45FF', '#7A5C3E'],
  samples: ['mountain', 'cafe', 'beach', 'food'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'mood: golden hour' },
    { key: 'w1', label: 'Word 1', labelHi: 'शब्द 1', value: 'slow mornings' },
    { key: 'w2', label: 'Word 2', labelHi: 'शब्द 2', value: 'sun on skin' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#F3EFE8';
    ctx.fillRect(0, 0, 360, 640);
    const tp = prog(t, 0, 0.7);
    ctx.globalAlpha = tp;
    ctx.fillStyle = '#1A1A1A';
    // A small line over the title, both below the app's top buttons; the board starts under them.
    const title = text.title || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 320, isDevanagari(title) ? 34 : 38, 16);
    const sizePx = fontPx(ctx.font);
    const hl = hprog(tp);
    ctx.globalAlpha = hl;
    paintText(ctx, title, 20, SAFE_TOP + 16 + reachUp(sizePx, title) + (1 - hl) * 10, { t, start: 0 });
    ctx.globalAlpha = tp;
    ctx.font = f(700, 9, MONO);
    ctx.fillStyle = accent;
    spaced(ctx, 'MOODBOARD — NO. 07', 20, SAFE_TOP + 9, 1.5);
    ctx.globalAlpha = 1;

    const boxes: [number, number, number, number][] = [
      [20, 168, 196, 245],
      [224, 168, 116, 116],
      [224, 292, 116, 122],
      [20, 422, 140, 159],
    ];
    boxes.forEach(([x, y, w, h], i) => {
      const p = prog(t, 0.25 + i * 0.15, 0.7);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(0, (1 - p) * 16);
      photoIn(ctx, photos[i], () => rrect(ctx, x, y, w, h, 4), x, y, w, h, 1.04 + 0.03 * Math.sin(t * 0.6 + i));
      ctx.restore();
    });

    // Colours taken from the main photo
    const pal = palette(photos[0]);
    pal.forEach((c, i) => {
      const p = prog(t, 0.9 + i * 0.1, 0.5);
      const y = 422 + i * 40;
      ctx.globalAlpha = p;
      ctx.fillStyle = c;
      rrect(ctx, 168, y, 172 * p, 35, 4);
      ctx.fill();
      ctx.fillStyle = i < 2 ? '#F3EFE8' : '#1A1A1A';
      ctx.font = f(700, 9, MONO);
      ctx.fillText(c, 178, y + 21);
    });
    ctx.globalAlpha = 1;

    // Word stickers
    [text.w1, text.w2].forEach((w, i) => {
      if (!w) return;
      const p = prog(t, 1.4 + i * 0.2, 0.5, easeBack);
      if (p <= 0) return;
      ctx.save();
      ctx.translate(i ? 268 : 110, i ? 288 : 394);
      ctx.rotate(i ? 0.08 : -0.06);
      ctx.scale(p, p);
      ctx.font = f(700, 13, SANS);
      const tw = ctx.measureText(w).width + 24;
      ctx.fillStyle = i ? accent : '#FFFFFF';
      rrect(ctx, -tw / 2, -15, tw, 30, 15);
      ctx.fill();
      ctx.fillStyle = i ? '#FFFFFF' : '#1A1A1A';
      ctx.textAlign = 'center';
      ctx.fillText(w, 0, 5);
      ctx.restore();
      ctx.textAlign = 'left';
    });
    ctx.globalAlpha = prog(t, 1.8, 0.6);
    ctx.fillStyle = '#1A1A1A';
    ctx.font = f(700, 22, HAND);
    ctx.fillText('saving this feeling ↗', 20, 614);
    ctx.globalAlpha = 1;
    grain(ctx, 0.08);
  },
};
