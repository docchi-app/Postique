import { cover, grain, prog, spaced, sprockets } from '../engine/draw';
import type { Template } from '../engine/types';
import { MONO, f } from './fonts';

const W = 1800;
const H = 450;

export const filmrollTpl: Template = {
  id: 'filmroll',
  hidden: true,
  name: 'Film roll',
  nameHi: 'फ़िल्म रोल',
  format: 'carousel',
  pages: 5,
  categories: ['carousel', 'trending', 'friends'],
  slots: 5,
  duration: 4,
  accents: ['#FF9A3C', '#FF4F4F', '#F2EEE6', '#D7FF3D'],
  samples: ['goa-beach-wide', 'sunset-tall', 'sand-feet', 'sunset-silhouette', 'palm-sky'],
  fields: [
    { key: 'roll', label: 'Roll name', labelHi: 'रोल का नाम', value: 'ROLL 01 — GOA' },
    { key: 'date', label: 'Date stamp', labelHi: 'डेट स्टैम्प', value: "'26 12 13" },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#121212';
    ctx.fillRect(0, 0, W, H);
    // The film moves in, then stops.
    const slide = (1 - prog(t, 0, 1.4)) * 60;
    sprockets(ctx, 0, W, 14, slide);
    sprockets(ctx, 0, W, H - 21, slide);

    ctx.font = f(700, 8, MONO);
    for (let i = 0; i < 5; i++) {
      const x = i * 360;
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.85;
      spaced(ctx, `${i * 2 + 12}A`, x + 22, 38, 1);
      spaced(ctx, (text.roll || '').toUpperCase(), x + 338, 38, 1, 'right');
      ctx.globalAlpha = 1;

      // Each frame develops out of the dark, one after another.
      const p = prog(t, 0.4 + i * 0.25, 0.9);
      cover(ctx, photos[i], x + 22, 46, 316, 358, 1.03);
      ctx.fillStyle = `rgba(18,18,18,${1 - p})`;
      ctx.fillRect(x + 22, 46, 316, 358);

      // Orange date imprint, like an old point-and-shoot.
      if (p > 0.6 && text.date) {
        ctx.save();
        ctx.globalAlpha = (p - 0.6) / 0.4;
        ctx.font = f(700, 13, MONO);
        ctx.fillStyle = '#FF9A3C';
        ctx.shadowColor = 'rgba(255,120,40,0.9)';
        ctx.shadowBlur = 6;
        ctx.textAlign = 'right';
        ctx.fillText(text.date, x + 326, 392);
        ctx.restore();
      }
    }
    grain(ctx, 0.14, W, H);
  },
};
