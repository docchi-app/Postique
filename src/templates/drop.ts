import { easeBack, ellipsize, fitFont, grain, photoIn, prog, rrect, star } from '../engine/draw';
import { fontPx, hprog, isDevanagari, lineScale, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { ANTON, HAND, MONO, SANS, f } from './fonts';

export const dropTpl: Template = {
  id: 'drop',
  name: 'New drop',
  nameHi: 'नया प्रोडक्ट',
  categories: ['shops', 'trending'],
  slots: 2,
  duration: 7,
  accents: ['#2F45FF', '#FF5A36', '#111111', '#0F8A5F'],
  samples: ['product', 'cafe'],
  fields: [
    { key: 'headline', label: 'Headline', labelHi: 'हेडलाइन', value: 'NEW DROP' },
    { key: 'product', label: 'Product', labelHi: 'प्रोडक्ट', value: 'The Kaya bottle' },
    { key: 'price', label: 'Price', labelHi: 'दाम', value: '₹1,299' },
    { key: 'cta', label: 'How to buy', labelHi: 'कैसे ख़रीदें', value: 'DM “BOTTLE” to order' },
    { key: 'handle', label: 'Handle', labelHi: 'हैंडल', value: '@studio.kaya' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 360, 640);
    const fg = '#F4F1EA';

    // Above the marquee, under the app's profile row: a drifting row of stars, no text.
    ctx.fillStyle = fg;
    ctx.globalAlpha = 0.45;
    const drift = (t * 14) % 36;
    for (let x = -36 + drift; x < 400; x += 36) {
      star(ctx, x, 46, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Marquee strip, just under the app's top buttons
    const head = (text.headline || '').toUpperCase();
    ctx.fillStyle = fg;
    ctx.fillRect(0, SAFE_TOP, 360, 34);
    ctx.fillStyle = accent;
    ctx.font = f(400, 22, ANTON);
    const unit = head + '  ✦  ';
    const uw = ctx.measureText(unit).width || 100;
    const off = (t * 40) % uw;
    const headBase = SAFE_TOP + 17 + (reachUp(22, head) - reachDown(22, head)) / 2;
    for (let x = -off; x < 360; x += uw) ctx.fillText(unit, x, headBase);

    // Product photo
    const pp = prog(t, 0.2, 0.8);
    ctx.save();
    ctx.translate(0, (1 - pp) * 40);
    ctx.globalAlpha = pp;
    const z = 1.02 + 0.04 * Math.sin(t * 0.6);
    // The product name sits between the marquee and the photo; the photo runs on down to the bottom edge, and the buy button floats over it.
    photoIn(ctx, photos[0], () => rrect(ctx, 20, 212, 320, 408, 22), 20, 212, 320, 408, z);
    ctx.restore();
    ctx.globalAlpha = 1;

    // Second photo as a small inset
    const ip = prog(t, 0.9, 0.6, easeBack);
    if (ip > 0 && photos[1]) {
      ctx.save();
      ctx.translate(268, 384);
      ctx.rotate(0.08);
      ctx.scale(ip, ip);
      ctx.fillStyle = fg;
      rrect(ctx, -52, -52, 104, 104, 14);
      ctx.fill();
      photoIn(ctx, photos[1], () => rrect(ctx, -46, -46, 92, 92, 10), -46, -46, 92, 92);
      ctx.restore();
    }

    // Price sticker
    const sp = prog(t, 0.7, 0.6, easeBack);
    if (sp > 0) {
      ctx.save();
      ctx.translate(76, 270);
      ctx.rotate(-0.25 + t * 0.15);
      ctx.scale(sp, sp);
      ctx.fillStyle = '#D7FF3D';
      star(ctx, 0, 0, 52);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(0.25 - t * 0.15);
      ctx.fillStyle = '#0B0B0C';
      fitFont(ctx, (s) => f(800, s, SANS), text.price || '', 64, 20, 10);
      ctx.textAlign = 'center';
      ctx.fillText(text.price || '', 0, 7);
      ctx.restore();
      ctx.textAlign = 'left';
    }

    // Product name, big
    const np = hprog(prog(t, 0.6, 0.7));
    ctx.globalAlpha = np;
    ctx.fillStyle = fg;
    const name = text.product || '';
    // Two lines at most, in the 68 units between the marquee and the photo: when a style's letters run wide or
    // the name is long, shrink until the whole name fits.
    let nameSize = isDevanagari(name) ? 38 : 44;
    let lines: string[] = [];
    let npx = nameSize;
    const lineGap = (size: number) => Math.min(46 * lineScale(name), 54) * (size / 44);
    for (;;) {
      ctx.font = f(400, nameSize, ANTON);
      npx = fontPx(ctx.font);
      lines = [];
      let line = '';
      for (const w of name.toUpperCase().split(' ')) {
        const test = line ? line + ' ' + w : w;
        if (ctx.measureText(test).width > 320 && line) {
          lines.push(line);
          line = w;
        } else line = test;
      }
      lines.push(line);
      const n = Math.min(2, lines.length);
      const tall = reachUp(npx, lines[0]) + (n - 1) * lineGap(nameSize) + reachDown(npx, lines[n - 1]);
      if ((lines.length <= 2 && tall <= 68) || nameSize <= 20) break;
      nameSize -= 2;
    }
    lines.slice(0, 2).forEach((l, i) => {
      fitFont(ctx, (s) => f(400, s, ANTON), l, 320, nameSize, 18);
      paintText(ctx, l, 20, 138 + reachUp(npx, lines[0]) + i * lineGap(nameSize) + (1 - np) * 12, { t, start: 0.6 + i * 0.1 });
    });
    ctx.globalAlpha = 1;

    // Call to action
    const cp = prog(t, 1.2, 0.6);
    ctx.globalAlpha = cp;
    // A plate in the template colour under the whole row, so it reads on any photo.
    ctx.fillStyle = accent;
    rrect(ctx, 10, 442, 340, 58, 29);
    ctx.fill();
    ctx.fillStyle = fg;
    rrect(ctx, 20, 452, 230, 38, 19);
    ctx.fill();
    ctx.fillStyle = accent;
    fitFont(ctx, (s) => f(700, s, SANS), text.cta || '', 200, 14, 9);
    ctx.fillText(text.cta || '', 36, 476);
    ctx.fillStyle = fg;
    ctx.font = f(700, 18, HAND);
    ctx.textAlign = 'right';
    ctx.fillText('↙ limited', 338, 464);
    ctx.font = f(400, 10, MONO);
    ctx.fillText(ellipsize(ctx, text.handle || '', 84), 338, 482);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    grain(ctx, 0.1);
  },
};
