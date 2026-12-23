import { typedLines } from '../engine/lines';
import { fillLines } from '../engine/lines';
import { doodleArrow, easeBack, fitFont, grain, heart, photoIn, prog, rrect, scribble, star } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { HAND, MONO, f } from './fonts';

/** A photo cut out with rough, torn-looking edges. */
function torn(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number) {
  ctx.beginPath();
  const n = 26;
  const jag = (i: number) => ((Math.sin(i * 12.9898 + seed) * 43758.5453) % 1) * 4;
  ctx.moveTo(-w / 2, -h / 2);
  for (let i = 0; i <= n; i++) ctx.lineTo(-w / 2 + (w * i) / n, -h / 2 + jag(i));
  for (let i = 0; i <= n; i++) ctx.lineTo(w / 2 - jag(i + 40), -h / 2 + (h * i) / n);
  for (let i = 0; i <= n; i++) ctx.lineTo(w / 2 - (w * i) / n, h / 2 - jag(i + 80));
  for (let i = 0; i <= n; i++) ctx.lineTo(-w / 2 + jag(i + 120), h / 2 - (h * i) / n);
  ctx.closePath();
}

export const bestieTpl: Template = {
  id: 'bestie',
  name: 'Bestie duo',
  nameHi: 'बेस्टी जोड़ी',
  light: true,
  categories: ['friends', 'trending', 'birthday'],
  slots: 2,
  duration: 6,
  accents: ['#FFD6E5', '#D9ECFF', '#FFF0B8', '#E2F7D9'],
  samples: ['hands-linked', 'bangles-hands'],
  fields: [
    { key: 'title', label: 'Big line', labelHi: 'बड़ी लाइन', value: 'you & me' },
    { key: 'a', label: 'Name 1', labelHi: 'नाम 1', value: 'you' },
    { key: 'b', label: 'Name 2', labelHi: 'नाम 2', value: 'me' },
    { key: 'since', label: 'Since', labelHi: 'कब से', value: 'since 2016' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 360, 640);
    const ink = '#1A1A1A';
    const pink = '#E0447C';

    const tp = hprog(prog(t, 0, 0.7));
    ctx.globalAlpha = tp;
    ctx.fillStyle = ink;
    const title = text.title || '';
    // two or three typed lines are smaller, to end above the torn photos
    const rows = typedLines(title);
    fitFont(ctx, (s) => f(700, s, HAND), title, 300, rows > 1 ? (isDevanagari(title) ? 24 : 30) / (rows > 2 ? 1.4 : 1) : isDevanagari(title) ? 54 : 62, rows > 1 ? 16 : 24);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + reachUp(sizePx, title);
    ctx.textAlign = 'center';
    paintText(ctx, title, 180, base, { t, start: 0 });
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    scribble(ctx, 90, base + (rows - 1) * sizePx * (isDevanagari(title) ? 1.45 : 1.14) + Math.max(14, reachDown(sizePx, title) + 2), 180, pink, prog(t, 0.4, 0.6));

    const cut = (i: number, x: number, y: number, r: number, delay: number) => {
      const p = prog(t, delay, 0.7, easeBack);
      if (p <= 0) return;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r);
      ctx.scale(p, p);
      ctx.shadowColor = 'rgba(0,0,0,0.2)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 8;
      torn(ctx, 196, 250, i * 3);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.shadowColor = 'transparent';
      photoIn(ctx, photos[i], () => torn(ctx, 180, 234, i * 3 + 1), -90, -117, 180, 234, 1.05);
      ctx.restore();
    };
    cut(0, 118, 296, -0.08, 0.3);
    cut(1, 244, 446, 0.07, 0.6);

    const np = prog(t, 1.3, 0.6);
    ctx.globalAlpha = np;
    ctx.fillStyle = ink;
    fitFont(ctx, (s) => f(700, s, HAND), text.a || '', 116, 28, 12);
    fillLines(ctx, text.a || '', 236, 246, { up: true });
    fitFont(ctx, (s) => f(700, s, HAND), text.b || '', 100, 28, 12);
    fillLines(ctx, text.b || '', 36, 496);
    ctx.globalAlpha = 1;
    doodleArrow(ctx, 232, 236, 200, 266, ink, prog(t, 1.4, 0.5));
    doodleArrow(ctx, 92, 506, 140, 478, ink, prog(t, 1.5, 0.5));

    // Stamp
    const sp = prog(t, 1.8, 0.4, easeBack);
    if (sp > 0) {
      ctx.save();
      ctx.translate(90, 530);
      ctx.rotate(-0.1);
      ctx.scale(sp, sp);
      ctx.strokeStyle = pink;
      ctx.lineWidth = 2;
      ctx.font = f(700, 11, MONO);
      const w = ctx.measureText((text.since || '').toUpperCase()).width + 24;
      rrect(ctx, -w / 2, -14, w, 28, 14);
      ctx.stroke();
      ctx.fillStyle = pink;
      ctx.textAlign = 'center';
      ctx.fillText((text.since || '').toUpperCase(), 0, 4);
      ctx.restore();
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = pink;
    const hp = prog(t, 2, 0.4, easeBack);
    heart(ctx, 310, 150, 26 * hp);
    ctx.fill();
    heart(ctx, 60, 560, 18 * hp);
    ctx.fill();
    star(ctx, 320, 300, 10 * hp);
    ctx.fill();
    grain(ctx, 0.06);
  },
};
