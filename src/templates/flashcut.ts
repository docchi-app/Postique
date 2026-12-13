import { clamp, cover, easeBack, easeOut, fitFont, grain, prog, rrect, spaced } from '../engine/draw';
import type { Template } from '../engine/types';
import { ANTON, MONO, f } from './fonts';

const CUT = 0.72;

export const flashcutTpl: Template = {
  id: 'flashcut',
  name: 'Flash cut',
  nameHi: 'फ़्लैश कट',
  categories: ['flashy', 'trending', 'friends'],
  slots: 5,
  duration: 6,
  accents: ['#D7FF3D', '#FF2E63', '#00E5FF', '#FFFFFF'],
  samples: ['friends', 'beach', 'city', 'food', 'portrait'],
  fields: [
    { key: 'words', label: 'Beat words (5)', labelHi: 'बीट शब्द (5)', value: 'THIS IS OUR BEST SUMMER' },
    { key: 'title', label: 'Ending', labelHi: 'आख़िर में', value: 'SUMMER ’26' },
    { key: 'sub', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'WATCH TILL THE END' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 360, 640);
    const words = (text.words || '').split(/\s+/).filter(Boolean);
    const idx = Math.min(Math.floor(t / CUT), 5);
    const local = idx < 5 ? t - idx * CUT : t - 5 * CUT;

    if (idx < 5) {
      // Hard cut with a zoom punch on every beat.
      const z = 1.3 - 0.22 * easeOut(local / CUT);
      cover(ctx, photos[idx], 0, 0, 360, 640, z, 0.45);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(0, 0, 360, 640);
      const word = (words[idx] || '').toUpperCase();
      if (word) {
        const sp = easeBack(clamp(local / 0.22));
        ctx.save();
        ctx.translate(180, 340);
        ctx.rotate((idx % 2 ? 1 : -1) * 0.05);
        ctx.scale(1.5 - 0.5 * sp, 1.5 - 0.5 * sp);
        const size = fitFont(ctx, (s) => f(400, s, ANTON), word, 320, 150, 40);
        ctx.textAlign = 'center';
        ctx.lineWidth = 3;
        ctx.strokeStyle = accent;
        ctx.strokeText(word, 6, size * 0.36 + 6);
        ctx.fillStyle = '#fff';
        ctx.fillText(word, 0, size * 0.36);
        ctx.restore();
      }
    } else {
      cover(ctx, photos[0], 0, 0, 360, 640, 1.12 - 0.08 * clamp(local / 2), 0.45);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(0, 0, 360, 640);
      const tp = prog(local, 0.05, 0.5, easeBack);
      ctx.save();
      ctx.translate(180, 330);
      ctx.scale(tp, tp);
      const title = (text.title || '').toUpperCase();
      const size = fitFont(ctx, (s) => f(400, s, ANTON), title, 290, 76, 24);
      const tw = ctx.measureText(title).width;
      ctx.fillStyle = accent;
      rrect(ctx, -tw / 2 - 16, -size * 0.55, tw + 32, size * 1.1, 8);
      ctx.fill();
      ctx.fillStyle = '#0B0B0C';
      ctx.textAlign = 'center';
      ctx.fillText(title, 0, size * 0.36);
      ctx.restore();
      ctx.globalAlpha = prog(local, 0.4, 0.5);
      ctx.fillStyle = '#fff';
      ctx.font = f(700, 10, MONO);
      spaced(ctx, (text.sub || '').toUpperCase(), 180, 400, 2, 'center');
      ctx.globalAlpha = 1;
    }

    // White flash at every cut
    const flash = Math.max(0, 1 - local / 0.16);
    if (t > 0.05 && flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${flash * 0.85})`;
      ctx.fillRect(0, 0, 360, 640);
    }

    // Frame that pulses with the beat
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.5 + 0.5 * Math.max(0, 1 - local / 0.35);
    ctx.lineWidth = 3;
    rrect(ctx, 12, 12, 336, 616, 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, `${String(Math.min(idx + 1, 5)).padStart(2, '0')} / 05`, 28, 40, 1.5);
    grain(ctx, 0.1);
  },
};
