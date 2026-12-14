import { barcode, cover, fitFont, grain, prog, easeBack, spaced } from '../engine/draw';
import { hprog, isDevanagari, paintText, paintUnits, ringText } from '../engine/text';
import type { Template } from '../engine/types';
import { ANTON, MONO, SERIF, SANS, f } from './fonts';

export const coverTpl: Template = {
  id: 'cover',
  name: 'Cover story',
  nameHi: 'कवर स्टोरी',
  categories: ['trending', 'friends'],
  slots: 1,
  duration: 7,
  accents: ['#D7FF3D', '#FF5A36', '#FFFFFF', '#8FD3FF'],
  samples: ['dupatta-turned'],
  fields: [
    { key: 'title', label: 'Big word', labelHi: 'बड़ा शब्द', value: 'MOOD' },
    { key: 'line', label: 'Line', labelHi: 'लाइन', value: 'Riya, unbothered.' },
    { key: 'badge', label: 'Badge', labelHi: 'बैज', value: 'NEW ERA' },
    { key: 'issue', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'VOL. 03 — DEC 2026' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    // Photo, slowly pushing in.
    const z = 1.04 + 0.06 * Math.min(1, t / 7);
    cover(ctx, photos[0], 0, 0, 360, 640, z, 0.35);
    const shade = ctx.createLinearGradient(0, 0, 0, 640);
    shade.addColorStop(0, 'rgba(0,0,0,0.45)');
    shade.addColorStop(0.3, 'rgba(0,0,0,0)');
    shade.addColorStop(0.6, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.75)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, 360, 640);

    // Top row
    const p0 = prog(t, 0.1, 0.6);
    ctx.globalAlpha = p0;
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.issue || '').toUpperCase(), 20, 30, 1.5);
    ctx.textAlign = 'right';
    ctx.fillText('NO. 03', 340, 30);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;

    // Big word: rises in, letter by letter (word by word in Hindi, so no letter loses its joins).
    const word = (text.title || '').toUpperCase();
    const size = fitFont(ctx, (s) => f(400, s, ANTON), word, 324, 150, 40);
    ctx.font = f(400, size, ANTON);
    ctx.save();
    ctx.beginPath();
    // Hindi marks reach above and below the line, so its clip is taller.
    if (isDevanagari(word)) ctx.rect(0, 0, 360, 40 + size * 1.45);
    else ctx.rect(0, 40, 360, size + 10);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    paintUnits(ctx, word, 180, 40 + size * 0.98, { t, start: 0.25, photo: true, shade: 0.15 }, (i, out) => {
      out.dy = (1 - prog(t, 0.25 + i * 0.07, 0.7)) * size;
    });
    ctx.restore();
    ctx.textAlign = 'left';

    // Spinning badge
    const bp = prog(t, 0.9, 0.7, easeBack);
    if (bp > 0) {
      ctx.save();
      ctx.translate(290, 300);
      ctx.scale(bp, bp);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(t * 0.6);
      ctx.fillStyle = '#0B0B0C';
      ctx.font = f(700, 9, MONO);
      const label = ((text.badge || '').toUpperCase() + ' • ').repeat(2);
      ringText(ctx, label, 33);
      ctx.restore();
      ctx.save();
      ctx.translate(290, 300);
      ctx.scale(bp, bp);
      ctx.fillStyle = '#0B0B0C';
      ctx.font = f(400, 26, SERIF, true);
      ctx.textAlign = 'center';
      ctx.fillText('✳', 0, 9);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    // Bottom line
    const lp = prog(t, 1.2, 0.8);
    const hl = hprog(lp);
    ctx.globalAlpha = hl;
    ctx.fillStyle = '#fff';
    const ls = fitFont(ctx, (s) => f(400, s, SERIF, true), text.line || '', 320, 40, 18);
    ctx.font = f(400, ls, SERIF, true);
    paintText(ctx, text.line || '', 20, 560 + (1 - hl) * 14, { t, start: 1.2, photo: true, shade: 0.5 });
    ctx.globalAlpha = lp * 0.9;
    ctx.fillRect(20, 580, 320, 1);
    ctx.font = f(600, 9, SANS);
    ctx.fillText('THE ISSUE', 20, 604);
    barcode(ctx, 260, 592, 80, 18);
    ctx.globalAlpha = 1;
    grain(ctx, 0.12);
  },
};
