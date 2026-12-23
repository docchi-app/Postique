import { typedLines } from '../engine/lines';
import { fillLines } from '../engine/lines';
import { easeBack, fitFont, grain, photoIn, prog, star } from '../engine/draw';
import { hprog, isDevanagari, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { byDate } from './datecopy';
import { HAND, MONO, SERIF, f } from './fonts';

const SPARKS = [
  [62, 210, 14, 0],
  [304, 176, 10, 1.3],
  [300, 446, 16, 2.1],
  [54, 452, 9, 0.7],
  [180, 96, 8, 2.8],
];

const fields = byDate((c) => [
  { key: 'age', label: 'Number', labelHi: 'नंबर', value: '25' },
  { key: 'name', label: 'Name', labelHi: 'नाम', value: 'Happy birthday to me' },
  { key: 'note', label: 'Note', labelHi: 'नोट', value: 'main character energy' },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: c.dmy },
]);

export const birthdayTpl: Template = {
  id: 'birthday',
  name: 'Birthday wish',
  nameHi: 'जन्मदिन की बधाई',
  categories: ['birthday', 'friends'],
  slots: 1,
  duration: 7,
  accents: ['#B69CFF', '#FF8FB1', '#FFB35C', '#7FD8BE'],
  samples: ['cake-candles'],
  // The date is today's (see datecopy.ts), so the words are a getter.
  get fields() {
    return fields();
  },
  copy: { hinglish: { note: 'aaj sab maaf, birthday hai' } },
  draw({ ctx, t, photos, text, accent }) {
    // Soft glowing gradient
    const g = ctx.createLinearGradient(0, 0, 360, 640);
    g.addColorStop(0, '#FFE6D5');
    g.addColorStop(0.5, accent);
    g.addColorStop(1, '#2A1B3D');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 360, 640);
    const glow = ctx.createRadialGradient(180 + Math.sin(t * 0.6) * 40, 260, 0, 180, 260, 260);
    glow.addColorStop(0, 'rgba(255,255,255,0.55)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 360, 640);

    // Big number behind the photo
    const np = hprog(prog(t, 0, 0.9));
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    // A little smaller than before, so its top is below the app's top buttons.
    fitFont(ctx, (s) => f(400, s, SERIF, true), text.age || '', 330, isDevanagari(text.age || '') ? 215 : 255, 24);
    ctx.textAlign = 'center';
    ctx.globalAlpha = np;
    paintText(ctx, text.age || '', 180, 300 + (1 - np) * 40, { t, start: 0 });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    // Oval portrait
    const pp = prog(t, 0.4, 0.8, easeBack);
    if (pp > 0) {
      ctx.save();
      // a name on two lines moves the portrait up, so no line touches its ring
      ctx.translate(180, typedLines(text.name || '') > 1 ? 306 : 330);
      ctx.scale(pp, pp);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 104, 140, 0, 0, Math.PI * 2);
      ctx.stroke();
      photoIn(
        ctx,
        photos[0],
        () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, 96, 132, 0, 0, Math.PI * 2);
        },
        -96,
        -132,
        192,
        264,
        1.05 + 0.04 * Math.min(1, t / 7),
      );
      ctx.restore();
    }

    // Sparkles twinkle
    SPARKS.forEach(([x, y, r, ph]) => {
      const sp = prog(t, 0.8 + ph * 0.2, 0.5, easeBack);
      const tw = 0.75 + 0.25 * Math.sin(t * 3 + ph * 2);
      ctx.fillStyle = '#fff';
      star(ctx, x, y, r * sp * tw);
      ctx.fill();
    });

    // Name
    const tp = prog(t, 1.1, 0.7);
    const hn = hprog(tp);
    ctx.globalAlpha = hn;
    ctx.fillStyle = '#fff';
    // The name, the note and the date stand a little closer and higher, above the app's bottom buttons.
    // typed lines: smaller and laid out from under the photo's ring downwards
    const names = typedLines(text.name || '');
    const notes = typedLines(text.note || '');
    const more = names + notes > 2;
    const nameSize = fitFont(ctx, (s) => f(400, s, SERIF), text.name || '', 320, names > 1 ? (names > 2 ? 22 : 28) : 38, 16);
    ctx.textAlign = 'center';
    const nameY = names > 1 ? 478 : notes > 1 ? 498 : 504;
    const nameEnd = nameY + (names - 1) * nameSize * (/[\u0900-\u097f]/.test(text.name || '') ? 1.45 : 1.14);
    paintText(ctx, text.name || '', 180, nameY + (1 - hn) * 12, { t, start: 1.1 });
    ctx.globalAlpha = tp;
    const noteSize = fitFont(ctx, (s) => f(700, s, HAND), text.note || '', 320, more ? 16 : 22, 12);
    fillLines(ctx, text.note || '', 180, more ? nameEnd + 20 : 534, { lead: noteSize * 1.14 });
    ctx.font = f(400, 9, MONO);
    ctx.globalAlpha = tp * 0.8;
    ctx.fillText(text.date || '', 180, more ? Math.max(551, Math.min(556, nameEnd + 20 + (notes - 1) * noteSize * 1.14 + 13)) : 551);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    grain(ctx, 0.16);
  },
};
