import { fillLines } from '../engine/lines';
import { fitFont, grain, photoIn, prog, rrect, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { byDate } from './datecopy';
import { ANTON, MONO, SANS, SERIF, f } from './fonts';

const fields = byDate((c) => [
  { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'a day in my life' },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: `${c.weekday}, ${c.day} ${c.monthShort}` },
  { key: 't1', label: 'Time 1', labelHi: 'समय 1', value: '07:30' },
  { key: 'l1', label: 'Moment 1', labelHi: 'पल 1', value: 'chai before anything' },
  { key: 't2', label: 'Time 2', labelHi: 'समय 2', value: '10:00' },
  { key: 'l2', label: 'Moment 2', labelHi: 'पल 2', value: 'city walk' },
  { key: 't3', label: 'Time 3', labelHi: 'समय 3', value: '13:30' },
  { key: 'l3', label: 'Moment 3', labelHi: 'पल 3', value: 'lunch with the gang' },
  { key: 't4', label: 'Time 4', labelHi: 'समय 4', value: '18:00' },
  { key: 'l4', label: 'Moment 4', labelHi: 'पल 4', value: 'sunset, obviously' },
  { key: 't5', label: 'Time 5', labelHi: 'समय 5', value: '22:00' },
  { key: 'l5', label: 'Moment 5', labelHi: 'पल 5', value: 'movie night' },
]);

export const dayInLifeTpl: Template = {
  id: 'dayinlife',
  name: 'Day in my life',
  nameHi: 'मेरा एक दिन',
  light: true,
  categories: ['trending', 'friends', 'travel'],
  slots: 5,
  duration: 7,
  accents: ['#FF5A36', '#2F45FF', '#2E8B57', '#1A1A1A'],
  samples: ['kulhad-chai', 'delhi-lane', 'thali', 'sunset-silhouette', 'popcorn-movie'],
  // The date is today's (see datecopy.ts), so the words are a getter.
  get fields() {
    return fields();
  },
  copy: { hinglish: { title: 'mera ek din', l1: 'sabse pehle chai', l3: 'gang ke saath lunch', l4: 'sunset, obviously ♡', l5: 'raat ko movie' } },
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, 0, 360, 640);
    const tp = prog(t, 0, 0.7);
    ctx.globalAlpha = hprog(tp);
    ctx.fillStyle = '#1A1A1A';
    const title = text.title || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 320, isDevanagari(title) ? 34 : 38, 18);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + reachUp(sizePx, title);
    paintText(ctx, title, 20, base, { t, start: 0 });
    ctx.globalAlpha = tp;
    ctx.fillStyle = accent;
    ctx.font = f(700, 9, MONO);
    spaced(ctx, (text.date || '').toUpperCase(), 20, base + (isDevanagari(title) ? 28 : 20), 1.5);
    ctx.globalAlpha = 1;

    // The timeline draws itself down the page.
    // Starts under the date and ends above the bottom buttons: the steps are a little closer, the photos keep their size.
    const top = 154;
    const step = 90;
    const lp = prog(t, 0.3, 3.2, (x) => x);
    ctx.fillStyle = 'rgba(26,26,26,0.15)';
    ctx.fillRect(39, top, 2, step * 4 + 10);
    ctx.fillStyle = accent;
    ctx.fillRect(39, top, 2, (step * 4 + 10) * lp);

    for (let i = 0; i < 5; i++) {
      const y = top + i * step;
      const p = prog(t, 0.4 + i * 0.6, 0.6);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate((1 - p) * 16, 0);
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(40, y + 6, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F7F4EE';
      ctx.beginPath();
      ctx.arc(40, y + 6, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1A1A1A';
      fitFont(ctx, (s) => f(400, s, ANTON), text['t' + (i + 1)] || '', 150, 22, 10);
      ctx.fillText(text['t' + (i + 1)] || '', 58, y + 14);
      fitFont(ctx, (s) => f(600, s, SANS), text['l' + (i + 1)] || '', 140, 14, 9);
      fillLines(ctx, text['l' + (i + 1)] || '', 58, y + 36);
      photoIn(ctx, photos[i], () => rrect(ctx, 214, y - 6, 126, 86, 10), 214, y - 6, 126, 86, 1.05);
      ctx.restore();
    }
    grain(ctx, 0.06);
  },
};
