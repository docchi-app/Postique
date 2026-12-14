import { ellipsize, fitFont, grain, photoIn, prog, rrect, spaced } from '../engine/draw';
import { fontPx, hprog, isDevanagari, measure, paintText, reachUp } from '../engine/text';
import { SAFE_TOP, type Template } from '../engine/types';
import { ANTON, MONO, SANS, SERIF, f } from './fonts';

export const dayInLifeTpl: Template = {
  id: 'dayinlife',
  name: 'Day in my life',
  nameHi: 'मेरा एक दिन',
  light: true,
  categories: ['trending', 'friends', 'travel'],
  slots: 5,
  duration: 7,
  accents: ['#FF5A36', '#2F45FF', '#2E8B57', '#1A1A1A'],
  samples: ['cafe', 'city', 'food', 'beach', 'friends'],
  fields: [
    { key: 'title', label: 'Title', labelHi: 'टाइटल', value: 'a day in my life' },
    { key: 'date', label: 'Date', labelHi: 'तारीख़', value: 'SAT, 13 DEC' },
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
  ],
  draw({ ctx, t, photos, text, accent }) {
    ctx.fillStyle = '#F7F4EE';
    ctx.fillRect(0, 0, 360, 640);
    const tp = prog(t, 0, 0.7);
    ctx.globalAlpha = hprog(tp);
    ctx.fillStyle = '#1A1A1A';
    // The date sits on the title's baseline at the right, so the title takes the room that is left.
    ctx.font = f(700, 9, MONO);
    const date = ellipsize(ctx, (text.date || '').toUpperCase(), 130, 1.5);
    const dateW = date ? measure(ctx, date) + date.length * 1.5 + 12 : 0;
    const title = text.title || '';
    fitFont(ctx, (s) => f(400, s, SERIF, true), title, 320 - dateW, isDevanagari(title) ? 36 : 42, 14);
    const sizePx = fontPx(ctx.font);
    const base = SAFE_TOP + 2 + reachUp(sizePx, title);
    paintText(ctx, title, 20, base, { t, start: 0 });
    ctx.globalAlpha = tp;
    ctx.fillStyle = accent;
    ctx.font = f(700, 9, MONO);
    spaced(ctx, date, 340, base, 1.5, 'right');
    ctx.globalAlpha = 1;

    // The timeline draws itself down the page. The last moment ends above the app's reply bar.
    const top = 162;
    const step = 73;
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
      ctx.fillText(text['l' + (i + 1)] || '', 58, y + 36);
      photoIn(ctx, photos[i], () => rrect(ctx, 212, y - 6, 128, 66, 10), 212, y - 6, 128, 66, 1.05);
      ctx.restore();
    }
    // The day ends in a tinted panel that runs to the bottom edge, under the app's reply bar: no text, just the night.
    const np = prog(t, 2.8, 0.8);
    if (np > 0) {
      ctx.save();
      ctx.fillStyle = accent;
      ctx.globalAlpha = np * 0.2;
      rrect(ctx, 0, 548, 360, 120, [30, 30, 0, 0]);
      ctx.fill();
      ctx.globalAlpha = np * 0.22;
      ctx.beginPath();
      ctx.arc(284, 604, 26, 0, Math.PI * 2);
      ctx.fill();
      for (const [sx, sy, sr] of [[48, 590, 2.4], [92, 612, 1.8], [150, 580, 2], [196, 606, 2.6], [236, 576, 1.6], [326, 566, 2]]) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    grain(ctx, 0.06);
  },
};
