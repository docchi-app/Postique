import { easeBack, fitFont, grain, photoIn, prog, rand, star } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_BOTTOM, SAFE_TOP, type Template } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';

const SPARKS = [
  [62, 196, 14, 0],
  [304, 172, 10, 1.3],
  [304, 380, 16, 2.1],
  [52, 376, 9, 0.7],
  [254, 130, 8, 2.8],
];

export const birthdayTpl: Template = {
  id: 'birthday',
  name: 'Birthday',
  nameHi: 'जन्मदिन',
  categories: ['birthday', 'friends'],
  slots: 1,
  duration: 7,
  accents: ['#B69CFF', '#FF8FB1', '#FFB35C', '#7FD8BE'],
  samples: ['portrait'],
  fields: [
    { key: 'age', label: 'Number', labelHi: 'नंबर', value: '25' },
    { key: 'name', label: 'Name', labelHi: 'नाम', value: 'Happy birthday, Anu' },
    { key: 'note', label: 'Note', labelHi: 'नोट', value: 'main character energy' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: '14.12.2026' },
  ],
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
    // Under the date line at the top, so a little smaller than full-bleed.
    const age = text.age || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), age, 330, isDevanagari(age) ? 150 : 176, 24);
    const ageSizePx = fontPx(ctx.font);
    ctx.textAlign = 'center';
    ctx.globalAlpha = np;
    paintText(ctx, age, 180, SAFE_TOP + 16 + reachUp(ageSizePx, age) + (1 - np) * 40, { t, start: 0 });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    // Oval portrait
    const pp = prog(t, 0.4, 0.8, easeBack);
    if (pp > 0) {
      ctx.save();
      ctx.translate(180, 306);
      ctx.scale(pp, pp);
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, 88, 116, 0, 0, Math.PI * 2);
      ctx.stroke();
      photoIn(
        ctx,
        photos[0],
        () => {
          ctx.beginPath();
          ctx.ellipse(0, 0, 80, 108, 0, 0, Math.PI * 2);
        },
        -80,
        -108,
        160,
        216,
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

    // Name and note stand just above the app's reply bar; the date is a small line at the top.
    const tp = prog(t, 1.1, 0.7);
    const hn = hprog(tp);
    const name = text.name || '';
    const note = text.note || '';
    ctx.font = f(700, 20, HAND);
    const ns = fitFont(ctx, (s) => f(700, s, HAND), note, 320, isDevanagari(note) ? 20 : 22, 12);
    const nsPx = fontPx(ctx.font);
    const nameSize = fitFont(ctx, (s) => f(400, s, SERIF), name, 320, isDevanagari(name) ? 28 : 36, 16);
    const nameSizePx = fontPx(ctx.font);
    const noteBase = SAFE_BOTTOM - 6 - reachDown(nsPx, note);
    const nameBase = noteBase - reachUp(nsPx, note) - 6 - reachDown(nameSizePx, name);
    ctx.globalAlpha = hn;
    ctx.fillStyle = '#fff';
    ctx.font = f(400, nameSize, SERIF);
    ctx.textAlign = 'center';
    paintText(ctx, name, 180, nameBase + (1 - hn) * 12, { t, start: 1.1 });
    ctx.globalAlpha = tp;
    ctx.font = f(700, ns, HAND);
    ctx.fillText(note, 180, noteBase);
    ctx.font = f(400, 9, MONO);
    ctx.globalAlpha = tp * 0.8;
    ctx.fillText(text.date || '', 180, SAFE_TOP + 10);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    // Confetti drifting down under the name, past the app's reply bar: no text, just the party.
    const confetti = ['#FFFFFF', accent, '#FFD36B', '#FF8FB1'];
    for (let i = 0; i < 34; i++) {
      const cp = prog(t, 1.4 + rand(i + 5) * 0.9, 0.6);
      if (cp <= 0) continue;
      const cx = 8 + rand(i) * 344 + Math.sin(t * 1.3 + i) * 6;
      const cy = 516 + rand(i + 60) * 112 + Math.sin(t * 0.9 + i * 2) * 4;
      ctx.save();
      ctx.globalAlpha = cp * 0.8;
      ctx.translate(cx, cy);
      ctx.rotate(rand(i + 20) * 6 + t * (rand(i + 40) - 0.5) * 2);
      ctx.fillStyle = confetti[i % confetti.length];
      if (i % 3 === 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 2.6 + rand(i + 9) * 1.6, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-4, -1.6, 8 + rand(i + 9) * 3, 3.2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    grain(ctx, 0.16);
  },
};
