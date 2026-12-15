import { cover, ellipsize, fitFont, grain, prog, spaced } from '../engine/draw';
import { hprog, isDevanagari, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { MONO, SERIF, f } from './fonts';

export const frameTpl: Template = {
  id: 'frame',
  hidden: true,
  name: 'Gallery frame',
  nameHi: 'गैलरी फ़्रेम',
  categories: ['trending', 'travel'],
  light: (a) => a !== '#0B0B0C',
  slots: 1,
  duration: 6,
  accents: ['#F2EEE6', '#0B0B0C', '#E9DCC8', '#DCE6E4'],
  samples: ['spiti-valley'],
  fields: [
    { key: 'caption', label: 'Caption', labelHi: 'कैप्शन', value: 'somewhere quiet' },
    { key: 'place', label: 'Place', labelHi: 'जगह', value: 'SPITI, HIMACHAL' },
    { key: 'meta', label: 'Details', labelHi: 'डिटेल', value: '32.2°N  78.0°E' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const dark = accent === '#0B0B0C';
    const ink = dark ? '#F5F5F5' : '#141414';
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 360, 640);

    const p = prog(t, 0, 1.2);
    // The photo is revealed from the bottom, like a print sliding up.
    const x = 32;
    const y = 96;
    const w = 296;
    const h = 380;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y + h * (1 - p), w, h * p);
    ctx.clip();
    cover(ctx, photos[0], x, y, w, h, 1.12 - 0.08 * Math.min(1, t / 6));
    ctx.restore();

    const tp = prog(t, 0.8, 0.8);
    ctx.globalAlpha = tp;
    ctx.fillStyle = ink;
    ctx.font = f(400, 9, MONO);
    spaced(ctx, 'NO. 014', 32, 70, 1.5);
    spaced(ctx, new Date().getFullYear().toString(), 328, 70, 1.5, 'right');
    fitFont(ctx, (s) => f(400, s, SERIF, true), text.caption || '', 296, isDevanagari(text.caption || '') ? 40 : 46, 18);
    const hl = hprog(tp);
    ctx.globalAlpha = hl;
    // The caption and the lines under it stand a little higher, above the app's bottom buttons.
    paintText(ctx, text.caption || '', 32, 526 + (1 - hl) * 10, { t, start: 0.8 });
    ctx.globalAlpha = tp;
    ctx.font = f(400, 9, MONO);
    spaced(ctx, ellipsize(ctx, (text.place || '').toUpperCase(), 180, 1.5), 32, 550, 1.5);
    spaced(ctx, ellipsize(ctx, text.meta || '', 100, 1), 328, 550, 1, 'right');
    ctx.fillRect(32, 562, 296 * tp, 1);
    ctx.globalAlpha = 1;
    grain(ctx, 0.1);
  },
};
