import { barcode, cover, ellipsize, fitFont, grain, prog, easeBack, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, paintUnits, reachDown, reachUp, ringText } from '../engine/text';
import { SAFE_BOTTOM, SAFE_TOP, type Template } from '../engine/types';
import { ANTON, MONO, SERIF, SANS, f } from './fonts';

export const coverTpl: Template = {
  id: 'cover',
  name: 'Cover story',
  nameHi: 'कवर स्टोरी',
  categories: ['trending', 'friends'],
  slots: 1,
  duration: 7,
  accents: ['#D7FF3D', '#FF5A36', '#FFFFFF', '#8FD3FF'],
  samples: ['portrait'],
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
    spaced(ctx, ellipsize(ctx, (text.issue || '').toUpperCase(), 240, 1.5), 20, SAFE_TOP + 10, 1.5);
    ctx.textAlign = 'right';
    ctx.fillText('NO. 03', 340, SAFE_TOP + 10);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;

    // Big word: rises in, letter by letter (word by word in Hindi, so no letter loses its joins).
    const word = (text.title || '').toUpperCase();
    // Under the app's top buttons, so a little smaller than a full-bleed word.
    const size = fitFont(ctx, (s) => f(400, s, ANTON), word, 324, isDevanagari(word) ? 88 : 104, 40);
    const sizePx = fontPx(ctx.font);
    ctx.font = f(400, size, ANTON);
    const wordBase = SAFE_TOP + 14 + reachUp(sizePx, word);
    ctx.save();
    ctx.beginPath();
    // Hindi marks reach above and below the line, so its clip is taller.
    ctx.rect(0, wordBase - reachUp(sizePx, word) - 6, 360, reachUp(sizePx, word) + reachDown(sizePx, word) + 10);
    ctx.clip();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    paintUnits(ctx, word, 180, wordBase, { t, start: 0.25, photo: true, shade: 0.15 }, (i, out) => {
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
    const line = text.line || '';
    const ls = fitFont(ctx, (s) => f(400, s, SERIF, true), line, 320, isDevanagari(line) ? 34 : 40, 18);
    const lsPx = fontPx(ctx.font);
    ctx.font = f(400, ls, SERIF, true);
    // The line ends just above the app's reply bar; the small print under the rule is only decoration.
    const lineBase = SAFE_BOTTOM - 8 - reachDown(lsPx, line);
    paintText(ctx, line, 20, lineBase + (1 - hl) * 14, { t, start: 1.2, photo: true, shade: 0.5 });
    ctx.globalAlpha = lp * 0.9;
    ctx.fillRect(20, SAFE_BOTTOM + 4, 320, 1);
    ctx.font = f(600, 9, SANS);
    ctx.fillText('THE ISSUE', 20, 604);
    barcode(ctx, 260, 592, 80, 18);
    ctx.globalAlpha = 1;
    grain(ctx, 0.12);
  },
};
