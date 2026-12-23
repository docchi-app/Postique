import { fillLines } from '../engine/lines';
import { cover, easeBack, fitFont, grain, prog, rrect } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_BOTTOM, SAFE_TOP, type Template } from '../engine/types';
import { ANTON, MONO, SANS, f } from './fonts';

export const splitTpl: Template = {
  id: 'split',
  name: 'Then / Now',
  nameHi: 'तब / अब',
  categories: ['friends', 'trending', 'recap'],
  slots: 2,
  duration: 6,
  accents: ['#D7FF3D', '#FF5A36', '#FFFFFF', '#B69CFF'],
  samples: ['vintage-then', 'friends-two-now'],
  fields: [
    { key: 'top', label: 'Top label', labelHi: 'ऊपर का लेबल', value: '2016' },
    { key: 'bottom', label: 'Bottom label', labelHi: 'नीचे का लेबल', value: 'now' },
    { key: 'middle', label: 'Middle', labelHi: 'बीच में', value: 'same people. new chapter.' },
  ],
  copy: { hinglish: { bottom: 'ab', middle: 'wahi log. naya chapter.' } },
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#0B0B0C';
    ctx.fillRect(0, 0, 360, 640);
    const p1 = prog(t, 0, 0.8);
    const p2 = prog(t, 0.4, 0.8);
    // Top half slides in from the left, bottom half from the right.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 360, 316);
    ctx.clip();
    cover(ctx, photos[0], -(1 - p1) * 360, 0, 360, 316, 1.1 + 0.03 * Math.sin(t * 0.7), 0.05);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 324, 360, 316);
    ctx.clip();
    cover(ctx, photos[1], (1 - p2) * 360, 324, 360, 316, 1.1 + 0.03 * Math.cos(t * 0.7));
    ctx.restore();

    // Labels
    // The big labels stay between the app's buttons: the top one hangs from the top limit, the bottom one stands on the bottom limit.
    const lab = (s: string, x: number, top: boolean, p: number, right: boolean, start: number) => {
      if (!s) return;
      ctx.globalAlpha = hprog(p);
      fitFont(ctx, (z) => f(400, z, ANTON), s, 200, isDevanagari(s) ? 46 : 52, 20);
      const px = fontPx(ctx.font);
      const y = top ? SAFE_TOP + reachUp(px, s) : SAFE_BOTTOM - 2 - reachDown(px, s);
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 16;
      ctx.textAlign = right ? 'right' : 'left';
      paintText(ctx, s.toUpperCase(), x, y, { t, start, photo: true, shade: 0.5 });
      ctx.shadowColor = 'transparent';
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    };
    lab(text.top || '', 18, true, prog(t, 0.5, 0.5), false, 0.5);
    lab(text.bottom || '', 342, false, prog(t, 0.9, 0.5), true, 0.9);

    // Middle pill
    const mp = prog(t, 1.2, 0.5, easeBack);
    if (mp > 0 && text.middle) {
      ctx.save();
      ctx.translate(180, 320);
      ctx.scale(mp, mp);
      ctx.font = f(700, 13, SANS);
      const w = Math.min(320, Math.max(...text.middle.split('\n').map((l) => ctx.measureText(l).width)) + 36);
      ctx.fillStyle = accent;
      rrect(ctx, -w / 2, -18, w, 36, 18);
      ctx.fill();
      ctx.fillStyle = '#0B0B0C';
      fitFont(ctx, (z) => f(700, z, SANS), text.middle, w - 28, 13, 8);
      ctx.textAlign = 'center';
      fillLines(ctx, text.middle, 0, 5);
      ctx.restore();
      ctx.textAlign = 'left';
    }
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.font = f(400, 8, MONO);
    ctx.fillText('THEN', 20, 300);
    ctx.textAlign = 'right';
    ctx.fillText('NOW', 340, 344);
    ctx.textAlign = 'left';
    grain(ctx, 0.1);
  },
};
