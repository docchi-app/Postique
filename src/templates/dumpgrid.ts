import { typedLines } from '../engine/lines';
import { fillLines } from '../engine/lines';
import { easeBack, grain, photoIn, prog, rrect } from '../engine/draw';
import { hprog, paintText } from '../engine/text';
import { fitFont } from '../engine/draw';
import type { Template } from '../engine/types';
import { HAND, MONO, SANS, f } from './fonts';

const W = 720;
const H = 450;
// Seven tiles over two slides. Three of them cross the middle, so the post reads as one picture when swiped.
const TILES: [number, number, number, number][] = [
  [8, 8, 232, 290],
  [246, 8, 228, 138],
  [246, 152, 228, 146],
  [480, 8, 232, 178],
  [480, 192, 232, 250],
  [8, 304, 150, 138],
  [164, 304, 310, 138],
];

export const dumpGridTpl: Template = {
  id: 'dumpgrid',
  name: '2-slide photo dump',
  nameHi: '2 स्लाइड का फ़ोटो डंप',
  format: 'carousel',
  pages: 2,
  light: (a) => a !== '#0B0B0C',
  categories: ['carousel', 'trending', 'friends'],
  slots: 7,
  duration: 3,
  accents: ['#FAFAF7', '#0B0B0C', '#F3E9DC', '#E6EEFF'],
  samples: ['friends-sunset-backs', 'cafe-window', 'sand-feet', 'mithai', 'autorickshaw', 'delhi-lane', 'holi-colour'],
  fields: [
    { key: 'label', label: 'Sticker', labelHi: 'स्टिकर', value: 'camera roll, sorted ♡' },
    { key: 'note', label: 'Little note', labelHi: 'छोटा नोट', value: 'swipe for more →' },
  ],
  copy: { hinglish: { label: 'camera roll se, chun ke ♡', note: 'aage swipe karo →' } },
  draw({ ctx, t, photos, text, accent }) {
    const dark = accent === '#0B0B0C';
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, H);
    TILES.forEach(([x, y, w, h], i) => {
      const p = prog(t, 0.08 * i, 0.7);
      ctx.save();
      ctx.globalAlpha = p;
      const s = 0.94 + 0.06 * p;
      ctx.translate(x + w / 2, y + h / 2);
      ctx.scale(s, s);
      photoIn(ctx, photos[i], () => rrect(ctx, -w / 2, -h / 2, w, h, 6), -w / 2, -h / 2, w, h, 1.02);
      ctx.restore();
    });
    // Sticker on the first slide
    const sp = prog(t, 0.8, 0.5, easeBack);
    if (sp > 0 && text.label) {
      ctx.save();
      ctx.translate(124, 270);
      ctx.rotate(-0.06);
      ctx.scale(sp, sp);
      fitFont(ctx, (s) => f(700, s, SANS), text.label, 200, 14, 8);
      const tw = Math.max(...text.label.split('\n').map((l) => ctx.measureText(l).width)) + 26;
      ctx.fillStyle = dark ? '#F5F5F5' : '#111';
      const up = (typedLines(text.label) - 1) * 8;
      rrect(ctx, -tw / 2, -16 - up, tw, 32 + up * 2, 16);
      ctx.fill();
      ctx.fillStyle = dark ? '#111' : '#F5F5F5';
      ctx.textAlign = 'center';
      fillLines(ctx, text.label, 0, 5 - up, { lead: 16 });
      ctx.restore();
      ctx.textAlign = 'left';
    }
    const np = prog(t, 1, 0.5);
    ctx.globalAlpha = hprog(np);
    ctx.fillStyle = '#fff';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 8;
    fitFont(ctx, (s) => f(700, s, HAND), text.note || '', 170, 20, 10);
    paintText(ctx, text.note || '', 176, 432, { t, start: 1, photo: true });
    ctx.shadowColor = 'transparent';
    ctx.globalAlpha = np;
    ctx.font = f(700, 8, MONO);
    ctx.fillText('1/2', 20, 26);
    ctx.globalAlpha = 1;
    grain(ctx, 0.06, W, H);
  },
};
