import { fillLines } from '../engine/lines';
import { easeBack, fitFont, grain, photoIn, prog, rrect, spaced, star, wrap } from '../engine/draw';
import { hprog, lineScale, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { ANTON, MONO, SANS, f } from './fonts';

const W = 1440;
const H = 450;

export const catalogueTpl: Template = {
  id: 'catalogue',
  name: '4-slide product carousel',
  nameHi: '4 स्लाइड का प्रोडक्ट कैरोसेल',
  format: 'carousel',
  pages: 4,
  categories: ['carousel', 'shops'],
  slots: 3,
  duration: 4,
  accents: ['#1F3BFF', '#FF5A36', '#111111', '#0F8A5F'],
  samples: ['bottle-steel', 'bottle-outdoor', 'kulhad-chai'],
  fields: [
    { key: 'brand', label: 'Shop name', labelHi: 'दुकान का नाम', value: 'STUDIO KAYA' },
    { key: 'product', label: 'Product', labelHi: 'प्रोडक्ट', value: 'The Kaya bottle' },
    { key: 'price', label: 'Price', labelHi: 'दाम', value: '₹1,299' },
    { key: 'd1', label: 'Detail 1', labelHi: 'डिटेल 1', value: 'Keeps chai hot for 12 hours' },
    { key: 'd2', label: 'Detail 2', labelHi: 'डिटेल 2', value: 'Steel inside, matte outside' },
    { key: 'd3', label: 'Detail 3', labelHi: 'डिटेल 3', value: 'Fits every cup holder' },
    { key: 's1', label: 'Step 1', labelHi: 'स्टेप 1', value: 'DM us “BOTTLE”' },
    { key: 's2', label: 'Step 2', labelHi: 'स्टेप 2', value: 'Pay by UPI' },
    { key: 's3', label: 'Step 3', labelHi: 'स्टेप 3', value: 'At your door in 3 days' },
    { key: 'handle', label: 'Handle', labelHi: 'हैंडल', value: '', placeholder: '@yourname' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const fg = '#F4F1EA';
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, W, H);

    // Brand and page number on every slide
    ctx.fillStyle = fg;
    ctx.font = f(700, 9, MONO);
    for (let i = 0; i < 4; i++) {
      spaced(ctx, (text.brand || '').toUpperCase(), i * 360 + 24, 30, 1.5);
      spaced(ctx, `${i + 1}/4`, i * 360 + 336, 30, 1.5, 'right');
    }

    // 1. Hero
    const p1 = prog(t, 0, 0.8);
    ctx.globalAlpha = p1;
    const h1 = hprog(p1);
    ctx.globalAlpha = h1;
    fitFont(ctx, (s) => f(400, s, ANTON), 'NEW IN', 312, 84, 30);
    paintText(ctx, 'NEW IN', 24, 112 + (1 - h1) * 20, { t, start: 0 });
    ctx.globalAlpha = p1;
    photoIn(ctx, photos[0], () => rrect(ctx, 24, 132, 312, 294, 18), 24, 132, 312, 294, 1.02);
    ctx.font = f(700, 13, SANS);
    const chip = (text.product || '').split('\n');
    const pw = Math.min(280, Math.max(...chip.map((l) => ctx.measureText(l).width)) + 28);
    ctx.fillStyle = fg;
    rrect(ctx, 36, 380 - (chip.length - 1) * 15, pw, 34 + (chip.length - 1) * 15, 17);
    ctx.fill();
    ctx.fillStyle = accent;
    fitFont(ctx, (s) => f(700, s, SANS), text.product || '', pw - 28, 13, 8);
    fillLines(ctx, text.product || '', 50, 402 - (chip.length - 1) * 15, { lead: 15 });
    ctx.globalAlpha = 1;

    // 2. Details
    const x2 = 360;
    const p2 = prog(t, 0.3, 0.8);
    ctx.globalAlpha = p2;
    photoIn(ctx, photos[1], () => rrect(ctx, x2 + 24, 48, 170, 378, 14), x2 + 24, 48, 170, 378);
    ctx.fillStyle = fg;
    ctx.font = f(700, 9, MONO);
    spaced(ctx, 'DETAILS', x2 + 210, 70, 1.5);
    [text.d1, text.d2, text.d3].forEach((d, i) => {
      const y = 104 + i * 100;
      ctx.font = f(400, 20, ANTON);
      ctx.fillText(`0${i + 1}`, x2 + 210, y);
      ctx.font = f(600, 14, SANS);
      const step = 18 * lineScale(d || '');
      wrap(ctx, d || '', 124)
        .slice(0, 3)
        .forEach((l, k) => ctx.fillText(l, x2 + 210, y + 24 + k * step));
    });
    ctx.globalAlpha = 1;

    // 3. Price
    const x3 = 720;
    photoIn(ctx, photos[2], () => rrect(ctx, x3 + 24, 48, 312, 378, 18), x3 + 24, 48, 312, 378);
    const sp = prog(t, 0.8, 0.6, easeBack);
    if (sp > 0) {
      ctx.save();
      ctx.translate(x3 + 250, 330);
      ctx.rotate(-0.2 + t * 0.12);
      ctx.scale(sp, sp);
      ctx.fillStyle = '#D7FF3D';
      star(ctx, 0, 0, 66);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 46, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(0.2 - t * 0.12);
      ctx.fillStyle = '#0B0B0C';
      ctx.textAlign = 'center';
      ctx.font = f(700, 8, MONO);
      ctx.fillText('ONLY', 0, -12);
      fitFont(ctx, (s) => f(800, s, SANS), text.price || '', 80, 24, 10);
      ctx.fillText(text.price || '', 0, 14);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    // 4. How to order
    const x4 = 1080;
    const p4 = prog(t, 0.6, 0.8);
    ctx.globalAlpha = p4;
    ctx.fillStyle = fg;
    const h4 = hprog(p4);
    ctx.globalAlpha = h4;
    fitFont(ctx, (s) => f(400, s, ANTON), 'HOW TO', 312, 46, 20);
    paintText(ctx, 'HOW TO', x4 + 24, 104, { t, start: 0.6 });
    paintText(ctx, 'ORDER', x4 + 24, 152, { t, start: 0.7 });
    ctx.globalAlpha = p4;
    [text.s1, text.s2, text.s3].forEach((st, i) => {
      const y = 200 + i * 56;
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.arc(x4 + 40, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.font = f(800, 14, SANS);
      ctx.textAlign = 'center';
      ctx.fillText(String(i + 1), x4 + 40, y + 5);
      ctx.textAlign = 'left';
      ctx.fillStyle = fg;
      fitFont(ctx, (s) => f(600, s, SANS), st || '', 250, 16, 9);
      fillLines(ctx, st || '', x4 + 68, y + 6 - ((st || '').split('\n').length - 1) * 9, { lead: 18 });
    });
    ctx.fillStyle = fg;
    rrect(ctx, x4 + 24, 370, 312, 52, 26);
    ctx.fill();
    ctx.fillStyle = accent;
    fitFont(ctx, (s) => f(800, s, SANS), text.handle || '', 270, 20, 10);
    ctx.textAlign = 'center';
    ctx.fillText(text.handle || '', x4 + 180, 403);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    grain(ctx, 0.1, W, H);
  },
};
