import { barcode, cover, fitFont, grain, photoIn, prog, rrect, spaced, wrap } from '../engine/draw';
import { hprog, lineScale, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { MONO, SANS, SERIF, f } from './fonts';

const W = 1080;
const H = 450;

export const editorialTpl: Template = {
  id: 'editorial',
  name: '3-slide magazine',
  nameHi: '3 स्लाइड की मैगज़ीन',
  format: 'carousel',
  pages: 3,
  light: true,
  categories: ['carousel', 'trending', 'recap'],
  // Off Home since wave 1 (the Personal | Creator lists are explicit; audit 1B retires it). File, id and an opened editor still work.
  hidden: true,
  slots: 3,
  duration: 3.5,
  accents: ['#C8102E', '#111111', '#2F45FF', '#B8860B'],
  samples: ['jaipur-gate', 'flowers-window', 'coffee-view'],
  fields: [
    { key: 'mag', label: 'Magazine name', labelHi: 'मैगज़ीन का नाम', value: 'SUNDAY' },
    { key: 'issue', label: 'Issue line', labelHi: 'इश्यू लाइन', value: 'THE SOFT LIFE ISSUE' },
    { key: 'cover', label: 'Cover line', labelHi: 'कवर लाइन', value: 'my year, in 3 pages' },
    { key: 'quote', label: 'Big quote', labelHi: 'बड़ा कोट', value: 'I said yes to everything this year.' },
    { key: 'credit', label: 'Credit', labelHi: 'क्रेडिट', value: 'words & photos by riya' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#F4F1EA';
    ctx.fillRect(0, 0, W, H);

    // 1. Cover
    cover(ctx, photos[0], 0, 0, 360, H, 1.06 - 0.04 * prog(t, 0, 2.5), 0.35);
    const sh = ctx.createLinearGradient(0, 0, 0, H);
    sh.addColorStop(0, 'rgba(0,0,0,0.25)');
    sh.addColorStop(0.35, 'rgba(0,0,0,0)');
    sh.addColorStop(0.7, 'rgba(0,0,0,0)');
    sh.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, 360, H);
    const mp = prog(t, 0.1, 0.8);
    const hm = hprog(mp);
    ctx.globalAlpha = hm;
    ctx.fillStyle = '#fff';
    const mag = (text.mag || '').toUpperCase();
    fitFont(ctx, (s) => f(400, s, SERIF), mag, 330, 96, 30);
    ctx.textAlign = 'center';
    paintText(ctx, mag, 180, 92, { t, start: 0.1, photo: true, shade: 0.1 });
    ctx.textAlign = 'left';
    ctx.globalAlpha = mp;
    ctx.font = f(700, 8, MONO);
    spaced(ctx, (text.issue || '').toUpperCase(), 180, 112, 2, 'center');
    ctx.font = f(400, 26, SERIF, true);
    ctx.globalAlpha = hm;
    const cl = lineScale(text.cover || '');
    wrap(ctx, text.cover || '', 170)
      .slice(0, 3)
      .forEach((l, i) => paintText(ctx, l, 18, 330 + i * 26 * cl, { t, start: 0.2 + i * 0.1, photo: true, shade: 0.1 }));
    ctx.globalAlpha = mp;
    ctx.fillStyle = accent;
    ctx.fillRect(18, 300, 26, 3);
    ctx.fillStyle = '#fff';
    rrect(ctx, 290, 398, 54, 36, 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    barcode(ctx, 294, 402, 46, 22, 5);
    ctx.globalAlpha = 1;

    // 2. Spread: pull quote and a photo
    const x2 = 360;
    const qp = prog(t, 0.5, 0.8);
    ctx.globalAlpha = qp;
    ctx.fillStyle = accent;
    ctx.font = f(400, 80, SERIF);
    ctx.fillText('“', x2 + 18, 80);
    ctx.fillStyle = '#111';
    ctx.font = f(400, 30, SERIF, true);
    ctx.globalAlpha = hprog(qp);
    const ql = lineScale(text.quote || '');
    wrap(ctx, text.quote || '', 160)
      .slice(0, 6)
      .forEach((l, i) => paintText(ctx, l, x2 + 20, 110 + i * 32 * ql, { t, start: 0.5 + i * 0.1 }));
    ctx.globalAlpha = qp;
    // Column of "text" lines, for the magazine feel
    ctx.fillStyle = 'rgba(17,17,17,0.14)';
    for (let i = 0; i < 6; i++) ctx.fillRect(x2 + 20, 330 + i * 12, i === 5 ? 90 : 150, 4);
    ctx.fillStyle = '#111';
    ctx.font = f(700, 8, MONO);
    spaced(ctx, (text.credit || '').toUpperCase(), x2 + 20, 430, 1.2);
    ctx.globalAlpha = 1;
    photoIn(ctx, photos[1], () => (ctx.beginPath(), ctx.rect(x2 + 190, 30, 150, 300)), x2 + 190, 30, 150, 300, 1.04);
    ctx.font = f(700, 8, MONO);
    ctx.fillStyle = '#111';
    ctx.fillText('P. 02', x2 + 310, 430);

    // 3. Full-bleed closing photo
    const x3 = 720;
    photoIn(ctx, photos[2], () => (ctx.beginPath(), ctx.rect(x3 + 16, 16, 328, 380)), x3 + 16, 16, 328, 380, 1.04);
    ctx.fillStyle = '#111';
    ctx.font = f(600, 11, SANS);
    ctx.fillText('The end, for now.', x3 + 16, 422);
    ctx.font = f(700, 8, MONO);
    ctx.fillText('P. 03', x3 + 310, 422);
    grain(ctx, 0.06, W, H);
  },
};
