import { easeBack, fitFont, grain, photoIn, prog, rrect, spaced, star } from '../engine/draw';
import { motionOverride } from '../engine/typestyle';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { DISPLAY, MONO, f } from './fonts';

const SPARKS: [number, number, number, number][] = [
  [52, 120, 16, 0],
  [318, 150, 12, 1.1],
  [300, 410, 18, 2.2],
  [44, 380, 10, 0.6],
  [190, 84, 8, 1.7],
];

export const chromeTpl: Template = {
  id: 'chrome',
  hidden: true,
  name: 'Chrome Y2K',
  nameHi: 'क्रोम Y2K',
  categories: ['flashy', 'trending', 'birthday'],
  slots: 1,
  duration: 6,
  accents: ['#FF4FD8', '#00F0FF', '#D7FF3D', '#B69CFF'],
  samples: ['silhouette-window'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'ERA' },
    { key: 'sub', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'MAIN CHARACTER • 2026' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const bg = ctx.createLinearGradient(0, 0, 0, 640);
    bg.addColorStop(0, '#0A0018');
    bg.addColorStop(0.65, '#2A0A6B');
    bg.addColorStop(1, '#0A0018');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 360, 640);

    // Neon grid floor rolling towards you
    const hz = 440;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hz, 360, 200);
    ctx.clip();
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 1;
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(180 + i * 12, hz);
      ctx.lineTo(180 + i * 90, 640);
      ctx.stroke();
    }
    for (let k = 0; k < 10; k++) {
      const z = ((k + (t * 0.8) % 1) / 10) ** 2;
      const y = hz + z * 200;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(360, y);
      ctx.stroke();
    }
    ctx.restore();
    const glow = ctx.createLinearGradient(0, hz - 30, 0, hz + 30);
    glow.addColorStop(0, 'rgba(0,0,0,0)');
    glow.addColorStop(0.5, accent);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.4;
    ctx.fillStyle = glow;
    ctx.fillRect(0, hz - 30, 360, 60);
    ctx.globalAlpha = 1;

    // Arched photo with a chrome rim
    const pp = prog(t, 0.1, 0.8, easeBack);
    ctx.save();
    ctx.translate(180, 270);
    ctx.scale(pp, pp);
    const arch = () => rrect(ctx, -110, -150, 220, 290, [110, 110, 14, 14]);
    ctx.shadowColor = accent;
    ctx.shadowBlur = 30;
    arch();
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    photoIn(ctx, photos[0], arch, -110, -150, 220, 290, 1.05);
    const rim = ctx.createLinearGradient(-110, -150, 110, 140);
    ['#FFFFFF', '#8E95B8', '#F4F6FF', '#5B5F8F', '#FFFFFF'].forEach((c, i) => rim.addColorStop(i / 4, c));
    ctx.strokeStyle = rim;
    ctx.lineWidth = 6;
    arch();
    ctx.stroke();
    ctx.restore();

    // Chrome title
    const tp = hprog(prog(t, 0.6, 0.8, easeBack));
    const title = (text.title || '').toUpperCase();
    ctx.save();
    ctx.translate(180, 500 + (1 - tp) * 40);
    ctx.globalAlpha = Math.min(1, Math.max(0, tp));
    const size = fitFont(ctx, (s) => f(900, s, DISPLAY), title, 320, 70, 20);
    const chrome = ctx.createLinearGradient(0, -size * 0.8, 0, size * 0.1);
    chrome.addColorStop(0, '#FFFFFF');
    chrome.addColorStop(0.45, '#C9D6FF');
    chrome.addColorStop(0.5, '#4B4F7F');
    chrome.addColorStop(0.75, '#E8ECFF');
    chrome.addColorStop(1, '#FFFFFF');
    ctx.textAlign = 'center';
    // The accent outline belongs to the original look; a chosen text animation draws its own letters.
    if (!motionOverride()) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = accent;
      ctx.strokeText(title, 0, 0);
    }
    ctx.fillStyle = chrome;
    paintText(ctx, title, 0, 0, { t, start: 0.6 });
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.globalAlpha = prog(t, 1, 0.6);
    ctx.fillStyle = '#fff';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.sub || '').toUpperCase(), 180, 540, 2, 'center');
    ctx.globalAlpha = 1;

    // Twinkling sparkles
    SPARKS.forEach(([x, y, r, ph]) => {
      const s = prog(t, 0.8 + ph * 0.2, 0.5, easeBack) * (0.7 + 0.3 * Math.sin(t * 3 + ph * 2));
      ctx.fillStyle = '#fff';
      ctx.shadowColor = accent;
      ctx.shadowBlur = 10;
      star(ctx, x, y, r * Math.max(0, s));
      ctx.fill();
      ctx.shadowColor = 'transparent';
    });
    grain(ctx, 0.1);
  },
};
