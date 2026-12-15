import { fitFont, grain, photoIn, prog, rrect, spaced } from '../engine/draw';
import { hprog, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { byDate } from './datecopy';
import { ANTON, MONO, SANS, SERIF, f } from './fonts';

const W = 1080;
const H = 450;
const MARKED = [3, 8, 14, 17, 21, 25, 31];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTHS_HI = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];

/** Monday-first offset of the 1st and the number of days, from the month/year fields.
 *  Unknown month → December; unknown year → 2026. */
export function monthGrid(month: string, year: string): { offset: number; days: number } {
  const m0 = month.trim().toLowerCase();
  let m = MONTHS.findIndex((n) => m0.startsWith(n));
  if (m < 0) m = MONTHS_HI.findIndex((n) => m0.startsWith(n) || m0.startsWith(n.replace('़', '')));
  if (m < 0) m = 11;
  const y = Number.parseInt(year, 10);
  const yr = Number.isFinite(y) && y > 1900 && y < 3000 ? y : 2026;
  const offset = (new Date(yr, m, 1).getDay() + 6) % 7;
  const days = new Date(yr, m + 1, 0).getDate();
  return { offset, days };
}

const fields = byDate((c) => [
  { key: 'month', label: 'Month', labelHi: 'महीना', value: c.monthName },
  { key: 'year', label: 'Year', labelHi: 'साल', value: String(c.year) },
  { key: 'line', label: 'Line', labelHi: 'लाइन', value: 'my month in photos' },
  { key: 'outro', label: 'Last line', labelHi: 'आख़िरी लाइन', value: `see you in ${c.nextMonth.toLowerCase()}` },
]);
const copy = byDate((c) => ({ hinglish: { line: 'mera mahina, photos mein', outro: `${c.nextMonth.toLowerCase()} mein milte hain` } }));

export const monthRecapTpl: Template = {
  id: 'monthrecap',
  name: '3-slide month recap',
  nameHi: '3 स्लाइड का महीने का रीकैप',
  format: 'carousel',
  pages: 3,
  categories: ['carousel', 'recap', 'friends'],
  slots: 6,
  duration: 3.5,
  accents: ['#D7FF3D', '#FF8FB1', '#8FD3FF', '#FFB35C'],
  samples: ['kulhad-chai', 'friends-dhaba', 'biryani', 'diya-diwali', 'sunset-silhouette', 'flowers-window'],
  // This month and year (see datecopy.ts), so the words are getters.
  get fields() {
    return fields();
  },
  get copy() {
    return copy();
  },
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#0E0E10';
    ctx.fillRect(0, 0, W, H);

    // 1. Title and calendar
    const p1 = prog(t, 0, 0.8);
    ctx.globalAlpha = p1;
    ctx.fillStyle = '#F5F5F5';
    const month = (text.month || '').toUpperCase();
    fitFont(ctx, (s) => f(400, s, ANTON), month, 320, 84, 30);
    const hm = hprog(p1);
    ctx.globalAlpha = hm;
    paintText(ctx, month, 20, 96 + (1 - hm) * 16, { t, start: 0 });
    ctx.globalAlpha = p1;
    ctx.fillStyle = accent;
    ctx.font = f(400, 24, SERIF, true);
    fitFont(ctx, (s) => f(400, s, SERIF, true), text.line || '', 260, 24, 12);
    ctx.fillText(text.line || '', 20, 130);
    ctx.fillStyle = '#A1A1A6';
    ctx.font = f(700, 9, MONO);
    spaced(ctx, text.year || '', 340, 130, 1.5, 'right');
    ctx.globalAlpha = 1;
    const days = 'MTWTFSS';
    for (let c = 0; c < 7; c++) {
      ctx.fillStyle = '#6E6E73';
      ctx.font = f(700, 8, MONO);
      ctx.fillText(days[c], 28 + c * 44, 176);
    }
    const grid = monthGrid(text.month || '', text.year || '');
    const rowH = grid.offset + grid.days > 35 ? 36 : 42;
    for (let d = 1; d <= grid.days; d++) {
      const i = d - 1 + grid.offset;
      const cx = 32 + (i % 7) * 44;
      const cy = 208 + Math.floor(i / 7) * rowH;
      const on = MARKED.includes(d);
      const p = prog(t, 0.3 + d * 0.025, 0.4);
      ctx.globalAlpha = p;
      if (on) {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(cx, cy - 4, 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = on ? '#0E0E10' : '#F5F5F5';
      ctx.font = f(on ? 800 : 500, 12, SANS);
      ctx.textAlign = 'center';
      ctx.fillText(String(d), cx, cy);
      ctx.textAlign = 'left';
    }
    ctx.globalAlpha = 1;

    // 2. Four weeks
    for (let k = 0; k < 4; k++) {
      const x = 360 + 16 + (k % 2) * 168;
      const y = 16 + Math.floor(k / 2) * 214;
      const p = prog(t, 0.4 + k * 0.15, 0.6);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(0, (1 - p) * 14);
      photoIn(ctx, photos[k], () => rrect(ctx, x, y, 160, 206, 12), x, y, 160, 206, 1.04);
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rrect(ctx, x + 8, y + 8, 56, 20, 10);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = f(700, 8, MONO);
      ctx.fillText(`WEEK ${k + 1}`, x + 15, y + 21);
      ctx.restore();
    }

    // 3. Favourite photo and sign-off
    const x3 = 720;
    photoIn(ctx, photos[4], () => rrect(ctx, x3 + 16, 16, 328, 250, 14), x3 + 16, 16, 328, 250, 1.04);
    photoIn(ctx, photos[5], () => rrect(ctx, x3 + 16, 276, 120, 158, 12), x3 + 16, 276, 120, 158, 1.04);
    ctx.fillStyle = accent;
    ctx.font = f(700, 8, MONO);
    spaced(ctx, 'FAVOURITE', x3 + 152, 296, 1.5);
    ctx.fillStyle = '#F5F5F5';
    ctx.font = f(400, 24, SERIF, true);
    const out = text.outro || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), out, 186, 26, 12);
    paintText(ctx, out, x3 + 152, 360, { t, start: 0.9 });
    ctx.font = f(400, 34, ANTON);
    ctx.fillStyle = accent;
    ctx.fillText('→', x3 + 152, 410);
    grain(ctx, 0.06, W, H);
  },
};
