import { cover, fitFont, grain, prog, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { MONO, SERIF, f } from './fonts';

export const filmstripTpl: Template = {
  id: 'filmstrip',
  name: 'Film strip',
  nameHi: 'फ़िल्म स्ट्रिप',
  light: true,
  categories: ['trending', 'friends', 'travel'],
  slots: 4,
  duration: 7,
  accents: ['#FF5A36', '#1A1A1A', '#2F45FF', '#2E8B57'],
  samples: ['friends', 'cafe', 'beach', 'city'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'the little things' },
    { key: 'sub', label: 'Small print', labelHi: 'छोटा टेक्स्ट', value: 'DECEMBER, MOSTLY' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#EDE6DA';
    ctx.fillRect(0, 0, 360, 640);
    const fh = 150;
    const gap = 16;
    const L = 4 * (fh + gap);
    const enter = (1 - prog(t, 0, 1.1)) * 640;
    const off = (t * 26) % L;

    ctx.save();
    ctx.translate(196, 0);
    ctx.rotate(-0.06);
    ctx.translate(0, enter);
    // Strip
    ctx.fillStyle = '#151515';
    ctx.fillRect(-118, -120, 236, 900);
    ctx.fillStyle = '#EDE6DA';
    for (let y = -120 - (off % 18); y < 780; y += 18) {
      ctx.fillRect(-110, y, 8, 10);
      ctx.fillRect(102, y, 8, 10);
    }
    for (let k = -1; k < 6; k++) {
      const y = k * (fh + gap) - off + 10;
      cover(ctx, photos[((k % 4) + 4) % 4], -94, y, 188, fh, 1.04);
    }
    ctx.fillStyle = accent;
    ctx.font = f(700, 7, MONO);
    ctx.save();
    ctx.rotate(Math.PI / 2);
    for (let y = -100; y < 700; y += 110) ctx.fillText('ISO 400 • 36 EXP', y - (off % 110), -106);
    ctx.restore();
    ctx.restore();

    // Title on a band of paper at the top, below the app's top buttons; the strip runs on under it to the bottom edge.
    const tp = prog(t, 0.8, 0.8);
    const title = text.title || '';
    const paper = 178;
    ctx.globalAlpha = tp;
    ctx.fillStyle = '#EDE6DA';
    ctx.fillRect(0, 0, 360, paper);
    const edge = ctx.createLinearGradient(0, paper, 0, paper + 22);
    edge.addColorStop(0, 'rgba(0,0,0,0.22)');
    edge.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = edge;
    ctx.fillRect(0, paper, 360, 22);
    ctx.fillStyle = '#1A1A1A';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 320, isDevanagari(title) ? 38 : 44, 18);
    const sizePx = fontPx(ctx.font);
    const hl = hprog(tp);
    ctx.globalAlpha = hl;
    paintText(ctx, title, 20, SAFE_TOP + 16 + reachUp(sizePx, title) + (1 - hl) * 10, { t, start: 0.8 });
    ctx.globalAlpha = tp;
    ctx.font = f(700, 9, MONO);
    ctx.fillStyle = accent;
    spaced(ctx, (text.sub || '').toUpperCase(), 20, SAFE_TOP + 9, 1.5);
    ctx.globalAlpha = 1;
    grain(ctx, 0.12);
  },
};
