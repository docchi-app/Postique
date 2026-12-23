import { fillLines } from '../engine/lines';
import { easeBack, fitFont, grain, photoIn, prog, rrect, star } from '../engine/draw';
import { hprog, isDevanagari, lineScale, paintText, reachDown, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { ANTON, HAND, MONO, SANS, f } from './fonts';

export const dropTpl: Template = {
  id: 'drop',
  name: 'Product drop',
  nameHi: 'प्रोडक्ट ड्रॉप',
  categories: ['shops', 'trending'],
  slots: 2,
  duration: 7,
  accents: ['#2F45FF', '#FF5A36', '#111111', '#0F8A5F'],
  samples: ['bottle-steel', 'bottle-outdoor'],
  fields: [
    { key: 'headline', label: 'Headline', labelHi: 'हेडलाइन', value: 'NEW DROP' },
    { key: 'product', label: 'Product', labelHi: 'प्रोडक्ट', value: 'The Kaya bottle' },
    { key: 'price', label: 'Price', labelHi: 'दाम', value: '₹1,299' },
    { key: 'cta', label: 'How to buy', labelHi: 'कैसे ख़रीदें', value: 'DM “BOTTLE” to order' },
    { key: 'handle', label: 'Handle', labelHi: 'हैंडल', value: '', placeholder: '@yourname' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 360, 640);
    const fg = '#F4F1EA';

    // Marquee strip at the top
    const head = (text.headline || '').toUpperCase();
    // a typed break makes the ticker two (or three) rows high: each repeat is the rows centred over each other
    const rows = head.split('\n');
    const lead = (/[\u0900-\u097f]/.test(head) ? 30 : 24) * (rows.length - 1);
    ctx.fillStyle = fg;
    ctx.fillRect(0, SAFE_TOP - 2, 360, 34 + lead);
    ctx.fillStyle = accent;
    ctx.font = f(400, 22, ANTON);
    const wide = Math.max(...rows.map((l) => ctx.measureText(l).width));
    const unit = rows.length > 1 ? '  ✦  ' : head + '  ✦  ';
    const uw = (rows.length > 1 ? wide : 0) + ctx.measureText(unit).width || 100;
    const off = (t * 40) % uw;
    const base = SAFE_TOP + 15 + (reachUp(22, head) - reachDown(22, head)) / 2;
    for (let x = -off; x < 360; x += uw) {
      if (rows.length === 1) ctx.fillText(unit, x, base);
      else {
        rows.forEach((l, i) => ctx.fillText(l, x + (wide - ctx.measureText(l).width) / 2, base + (i * lead) / (rows.length - 1)));
        ctx.fillText(unit, x + wide, base + lead / 2);
      }
    }

    // Product photo
    const pp = prog(t, 0.2, 0.8);
    ctx.save();
    ctx.translate(0, (1 - pp) * 40);
    ctx.globalAlpha = pp;
    const z = 1.02 + 0.04 * Math.sin(t * 0.6);
    // A little shorter than before: the marquee is lower and the buy button higher, both clear of the app's buttons.
    photoIn(ctx, photos[0], () => rrect(ctx, 20, 128 + lead, 320, 288 - lead, 22), 20, 128 + lead, 320, 288 - lead, z);
    ctx.restore();
    ctx.globalAlpha = 1;

    // Second photo as a small inset
    const ip = prog(t, 0.9, 0.6, easeBack);
    if (ip > 0 && photos[1]) {
      ctx.save();
      ctx.translate(268, 362);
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
      ctx.translate(74, 176);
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
    // Two lines at most: when a style's letters run wide, shrink until the whole name fits in two.
    let nameSize = isDevanagari(name) ? 38 : 44;
    let lines: string[] = [];
    for (;;) {
      ctx.font = f(400, nameSize, ANTON);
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
      if (lines.length <= 2 || nameSize <= 22) break;
      nameSize -= 2;
    }
    lines.slice(0, 2).forEach((l, i) => {
      fitFont(ctx, (s) => f(400, s, ANTON), l, 320, nameSize, 20);
      paintText(ctx, l, 20, 456 + i * Math.min(46 * lineScale(name), 54) * (nameSize / 44) + (1 - np) * 12, { t, start: 0.6 + i * 0.1 });
    });
    ctx.globalAlpha = 1;

    // Call to action
    const cp = prog(t, 1.2, 0.6);
    ctx.globalAlpha = cp;
    ctx.fillStyle = fg;
    rrect(ctx, 20, 526, 230, 40, 20);
    ctx.fill();
    ctx.fillStyle = accent;
    fitFont(ctx, (s) => f(700, s, SANS), text.cta || '', 200, 14, 9);
    fillLines(ctx, text.cta || '', 36, 551);
    ctx.fillStyle = fg;
    ctx.font = f(700, 18, HAND);
    ctx.textAlign = 'right';
    ctx.fillText('↙ limited', 340, 530);
    ctx.font = f(400, 10, MONO);
    ctx.fillText(text.handle || '', 340, 552);
    ctx.textAlign = 'left';
    ctx.globalAlpha = 1;
    grain(ctx, 0.1);
  },
};
