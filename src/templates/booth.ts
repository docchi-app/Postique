import { cover, ellipsize, fitFont, grain, heart, prog, spaced, star } from '../engine/draw';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { HAND, MONO, f } from './fonts';

export const boothTpl: Template = {
  id: 'booth',
  name: 'Photo booth',
  nameHi: 'फ़ोटो बूथ',
  light: (a) => a !== '#141414',
  categories: ['friends', 'trending', 'birthday'],
  slots: 4,
  duration: 6,
  accents: ['#F6D6E0', '#CFE3F7', '#F3E6B5', '#141414'],
  samples: ['friends', 'portrait', 'friends', 'portrait'],
  fields: [
    { key: 'line', label: 'Handwritten line', labelHi: 'हाथ से लिखी लाइन', value: 'us, again' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: '13.12.26' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const dark = accent === '#141414';
    const ink = dark ? '#F5F5F5' : '#1A1A1A';
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 360, 640);
    // Scattered hearts in the background
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)';
    for (let i = 0; i < 14; i++) {
      heart(ctx, (i * 97) % 360, ((i * 151) % 600) + 10, 18);
      ctx.fill();
    }

    // The strip, with four shots taken one after another
    ctx.save();
    // The date sits in the strip's top margin, below the app's top buttons, so the strip can run on down the frame.
    ctx.translate(234, 338);
    ctx.rotate(0.05);
    ctx.scale(0.86, 0.86);
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-86, -286, 172, 592);
    ctx.shadowColor = 'transparent';
    for (let i = 0; i < 4; i++) {
      const y = -250 + i * 128;
      const shot = 0.4 + i * 0.55;
      const p = prog(t, shot, 0.35);
      ctx.fillStyle = '#E9E6E0';
      ctx.fillRect(-76, y, 152, 120);
      if (p > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-76, y, 152, 120);
        ctx.clip();
        cover(ctx, photos[i], -76, y, 152, 120, 1.05);
        // Camera flash fading out
        ctx.fillStyle = `rgba(255,255,255,${1 - p})`;
        ctx.fillRect(-76, y, 152, 120);
        ctx.restore();
      }
    }
    ctx.fillStyle = '#1A1A1A';
    ctx.font = f(700, 8, MONO);
    spaced(ctx, ellipsize(ctx, text.date || '', 140, 1.5), 0, -264, 1.5, 'center');
    ctx.restore();

    // Handwritten line
    const lp = hprog(prog(t, 2.6, 0.8));
    ctx.save();
    ctx.globalAlpha = lp;
    ctx.translate(16, 198);
    ctx.rotate(-0.2);
    ctx.fillStyle = ink;
    fitFont(ctx, (s) => f(700, s, HAND), text.line || '', 124, 44, 18);
    paintText(ctx, text.line || '', 0, 0, { t, start: 2.6 });
    ctx.restore();
    ctx.fillStyle = dark ? '#FF8FB1' : '#E0447C';
    const hp = prog(t, 2.9, 0.4);
    heart(ctx, 60, 520, 34 * hp);
    ctx.fill();
    star(ctx, 320, 80, 12 * hp);
    ctx.fill();
    grain(ctx, 0.08);
  },
};
