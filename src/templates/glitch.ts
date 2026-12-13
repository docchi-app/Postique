import { channels, cover, fitFont, grain, rand, spaced } from '../engine/draw';
import { motionOverride } from '../engine/typestyle';
import { fontPx, isDevanagari, paintText, reachDown } from '../engine/text';
import { SAFE_BOTTOM, type Template } from '../engine/types';
import { ANTON, MONO, f } from './fonts';

const BURSTS: [number, number][] = [
  [0.15, 0.6],
  [1.8, 2.1],
  [3.3, 3.55],
  [4.7, 5.2],
];

export const glitchTpl: Template = {
  id: 'glitch',
  name: 'Glitch',
  nameHi: 'ग्लिच',
  categories: ['flashy', 'trending'],
  slots: 1,
  duration: 6,
  accents: ['#FF2E4D', '#D7FF3D', '#00E5FF', '#FFFFFF'],
  samples: ['city'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'NEW ERA' },
    { key: 'sub', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'SEASON 02 — OUT NOW' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const inBurst = BURSTS.some(([a, b]) => t >= a && t <= b);
    const g = inBurst ? 1 : 0.08;
    const frame = Math.floor(t * 14);
    const img = photos[0];
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 360, 640);

    // Red, green and blue drift apart during a glitch.
    if (img) {
      const ch = channels(img);
      const off = 1.5 + g * (4 + rand(frame) * 10);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      cover(ctx, ch[0], -off, 0, 360, 640, 1.06);
      cover(ctx, ch[1], 0, 0, 360, 640, 1.06);
      cover(ctx, ch[2], off, 0, 360, 640, 1.06);
      ctx.restore();
      // Torn horizontal bands
      if (inBurst) {
        for (let k = 0; k < 6; k++) {
          const y = rand(frame * 7 + k) * 600;
          const h = 6 + rand(frame * 3 + k) * 40;
          const dx = (rand(frame * 11 + k) - 0.5) * 60;
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, y, 360, h);
          ctx.clip();
          cover(ctx, img, dx, 0, 360, 640, 1.06);
          ctx.restore();
        }
      }
    }
    // Scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 0; y < 640; y += 3) ctx.fillRect(0, y, 360, 1);
    const shade = ctx.createLinearGradient(0, 300, 0, 640);
    shade.addColorStop(0, 'rgba(0,0,0,0)');
    shade.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 300, 360, 340);

    // Title with colour fringes
    const title = (text.title || '').toUpperCase();
    fitFont(ctx, (s) => f(400, s, ANTON), title, 320, isDevanagari(title) ? 96 : 110, 30);
    const tsPx = fontPx(ctx.font);
    const dx = 2 + g * 8 * rand(frame + 3);
    // The small print is the last line above the app's reply bar; the title stands on it.
    const subBase = SAFE_BOTTOM - 8;
    const y = subBase - 16 - reachDown(tsPx, title);
    ctx.textAlign = 'center';
    // The colour fringes belong to the template's own look; a chosen text animation plays on the letters alone.
    if (!motionOverride()) {
      ctx.globalAlpha = 0.85;
      ctx.fillStyle = '#00FFFF';
      ctx.fillText(title, 180 - dx, y);
      ctx.fillStyle = '#FF0040';
      ctx.fillText(title, 180 + dx, y);
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#fff';
    paintText(ctx, title, 180, y, { t, start: 0.2, photo: true, shade: 0.3 });
    ctx.textAlign = 'left';

    // Camera overlay
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    const c = 22;
    ([[20, 20, 1, 1], [340, 20, -1, 1], [20, 620, 1, -1], [340, 620, -1, -1]] as const).forEach(([x, yy, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x, yy + c * sy);
      ctx.lineTo(x, yy);
      ctx.lineTo(x + c * sx, yy);
      ctx.stroke();
    });
    ctx.font = f(700, 10, MONO);
    if (Math.floor(t * 2) % 2 === 0) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(42, 48, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.fillText('REC', 54, 52);
    const ff = String(Math.floor((t % 1) * 30)).padStart(2, '0');
    ctx.textAlign = 'right';
    ctx.fillText(`00:00:0${Math.floor(t)}:${ff}`, 318, 52);
    ctx.textAlign = 'left';
    ctx.font = f(700, 10, MONO);
    spaced(ctx, (text.sub || '').toUpperCase(), 180, subBase, 2, 'center');
    grain(ctx, 0.16);
  },
};
