import { cover, ellipsize, fitFont, grain, prog, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { MONO, SERIF, f } from './fonts';

export const frameTpl: Template = {
  id: 'frame',
  name: 'Gallery frame',
  nameHi: 'गैलरी फ़्रेम',
  categories: ['trending', 'travel'],
  light: (a) => a !== '#0B0B0C',
  slots: 1,
  duration: 6,
  accents: ['#F2EEE6', '#0B0B0C', '#E9DCC8', '#DCE6E4'],
  samples: ['mountain'],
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
    // The caption block sits above the print, clear of the app's top buttons; the print runs on down to a small bottom margin.
    const x = 32;
    const y = 208;
    const w = 296;
    const h = 412;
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
    spaced(ctx, 'NO. 014', 32, SAFE_TOP + 9, 1.5);
    spaced(ctx, new Date().getFullYear().toString(), 328, SAFE_TOP + 9, 1.5, 'right');
    const cap = text.caption || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), cap, 296, isDevanagari(cap) ? 36 : 42, 18);
    const capPx = fontPx(ctx.font);
    const capBase = SAFE_TOP + 20 + reachUp(capPx, cap);
    const hl = hprog(tp);
    ctx.globalAlpha = hl;
    paintText(ctx, cap, 32, capBase + (1 - hl) * 10, { t, start: 0.8 });
    ctx.globalAlpha = tp;
    ctx.font = f(400, 9, MONO);
    const lineBase = capBase + reachDown(capPx, cap) + 14;
    spaced(ctx, ellipsize(ctx, (text.place || '').toUpperCase(), 180, 1.5), 32, lineBase, 1.5);
    spaced(ctx, ellipsize(ctx, text.meta || '', 100, 1), 328, lineBase, 1, 'right');
    ctx.fillRect(32, lineBase + 9, 296 * tp, 1);
    ctx.globalAlpha = 1;
    grain(ctx, 0.1);
  },
};
