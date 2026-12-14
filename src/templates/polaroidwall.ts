import { fitFont, grain, print, prog, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, measure, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { HAND, MONO, SERIF, f } from './fonts';

export const polaroidWallTpl: Template = {
  id: 'polaroidwall',
  name: 'Polaroid line',
  nameHi: 'पोलरॉइड लाइन',
  light: true,
  categories: ['friends', 'travel', 'trending'],
  slots: 6,
  duration: 6,
  accents: ['#E8DCC8', '#DCE6E4', '#F2E0E0', '#1F1F22'],
  samples: ['friends', 'beach', 'cafe', 'mountain', 'food', 'city'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'moments worth keeping' },
    { key: 'c1', label: 'Caption 1', labelHi: 'कैप्शन 1', value: 'goa' },
    { key: 'c2', label: 'Caption 2', labelHi: 'कैप्शन 2', value: 'chai o’clock' },
    { key: 'c3', label: 'Caption 3', labelHi: 'कैप्शन 3', value: 'the hills' },
  ],
  draw({ ctx, t, photos, text, accent }) {
    const dark = accent === '#1F1F22';
    const ink = dark ? '#F5F5F5' : '#1A1A1A';
    ctx.fillStyle = accent;
    ctx.fillRect(0, 0, 360, 640);

    const tp = prog(t, 0, 0.7);
    ctx.globalAlpha = hprog(tp);
    ctx.fillStyle = ink;
    const title = text.title || '';
    // The small line sits on the title's baseline at the right, so the title takes the room that is left.
    ctx.font = f(700, 8, MONO);
    const decoW = measure(ctx, 'HUNG WITH LOVE') + 13 * 2;
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 320 - decoW - 12, isDevanagari(title) ? 32 : 36, 14);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + 4 + reachUp(sizePx, title);
    paintText(ctx, title, 20, base, { t, start: 0 });
    ctx.globalAlpha = tp;
    ctx.font = f(700, 8, MONO);
    spaced(ctx, 'HUNG WITH LOVE', 340, base, 2, 'right');
    ctx.globalAlpha = 1;

    // Captions follow the chosen type style (the size is filled in by print).
    const capFont = f(700, 0, HAND).replace(/\b0px/, '{s}px');
    // The three captions hang on the first string, so the lower string and its prints can run on down the frame.
    const caps = [text.c1, text.c2, text.c3, '', '', ''];
    // Two strings below the title; only the first string's prints carry captions, so the second may reach the bottom edge.
    [146, 384].forEach((rowY, row) => {
      // String sagging between two pins
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.5)' : 'rgba(40,30,20,0.55)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-10, rowY);
      ctx.quadraticCurveTo(180, rowY + 36, 370, rowY);
      ctx.stroke();
      for (let k = 0; k < 3; k++) {
        const i = row * 3 + k;
        const x = 66 + k * 114;
        const sag = 36 * 2 * (x / 360) * (1 - x / 360) * 2;
        const y = rowY + sag;
        const p = prog(t, 0.2 + i * 0.18, 0.6);
        if (p <= 0) continue;
        // A little swing that settles
        const swing = Math.sin((t - i * 0.18) * 5) * Math.exp(-(t - i * 0.18) * 1.6) * 0.18;
        ctx.save();
        ctx.globalAlpha = Math.min(1, p * 1.5);
        ctx.translate(x, y);
        ctx.rotate(swing + (k - 1) * 0.04);
        print(ctx, photos[i], 0, 95, 100, 150, 0, { border: 6, bottom: 28, caption: caps[i] || undefined, captionFont: capFont, tapeColor: null });
        // Clothes peg
        ctx.fillStyle = '#C9A27A';
        ctx.fillRect(-4, -6, 8, 26);
        ctx.fillStyle = '#A9825A';
        ctx.fillRect(-4, 8, 8, 2);
        ctx.restore();
      }
    });
    grain(ctx, 0.06);
  },
};
