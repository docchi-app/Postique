import { fillLines, isWrapped } from '../engine/lines';
import { barcode, cover, ellipsize, fitFont, grain, photoIn, prog, rrect, spaced } from '../engine/draw';
import { fontPx, isDevanagari, paintText } from '../engine/text';
import { currentStyle } from '../engine/typestyle';
import type { Template } from '../engine/types';
import { byDate } from './datecopy';
import { ANTON, MONO, SANS, f } from './fonts';
import { fitRuns, shrinkLog } from './wave0/kit';

const fields = byDate((c) => [
  { key: 'dest', label: 'Place', labelHi: 'जगह', value: 'GOA' },
  { key: 'from', label: 'From', labelHi: 'कहाँ से', value: 'BOM' },
  { key: 'to', label: 'To', labelHi: 'कहाँ तक', value: 'GOI' },
  { key: 'name', label: 'Name', labelHi: 'नाम', value: 'YOU + 3' },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: `${c.day} ${c.monthShort}` },
  { key: 'seat', label: 'Seat', labelHi: 'सीट', value: '1A' },
]);

/*
 * Words too long for their place even at the smallest size `fitFont` goes to. Everything that fits never comes here.
 * "Fits" means the free room round the words (to the ticket's edge or the next column), a little more than the margin width
 * they were sized for: words that were whole there stay as they were. What does come here is laid within the margin width.
 */

/** 26 px in the saved file (1080 wide). */
const MIN = 26 / 3;

/** Do the words, in the font now set, run past `maxW`? Words the person wrapped themselves are left as they are. */
const runsOver = (ctx: CanvasRenderingContext2D, v: string, maxW: number) => !isWrapped(v) && v.split('\n').some((l) => ctx.measureText(l.trimEnd()).width > maxW);

/** The leads between `lines` in the font now set, and what the whole block takes above its last baseline and below it. */
function measured(ctx: CanvasRenderingContext2D, lines: string[]) {
  const size = fontPx(ctx.font);
  const m = lines.map((l) => ctx.measureText(l));
  // a label's pill needs air of its own
  const gap = size * (currentStyle().effect === 'label' ? 0.4 : 0.14);
  const leads = m.slice(1).map((b, i) => Math.max(size * 1.14, m[i].actualBoundingBoxDescent + b.actualBoundingBoxAscent + gap));
  const above = m[0].actualBoundingBoxAscent + leads.reduce((a, b) => a + b, 0);
  return { leads, height: above + m[m.length - 1].actualBoundingBoxDescent, below: m[m.length - 1].actualBoundingBoxDescent };
}

/**
 * One smaller line, or two where the words have a space (the second line is what lets them stay large: up to `cap`).
 * Typed lines stay as typed. Never under `MIN`; there, and only there, "…". Sizes are the letters' own, whatever the type style's scale.
 * The wider of the two best lines only grows as letters are added, so the size never jumps up while typing.
 * The height that says whether two lines win is that of plain letters of the script, not of the letters typed: a Hindi
 * sign above or below would otherwise move the words between one line and two as it is typed.
 */
function longLines(ctx: CanvasRenderingContext2D, make: (size: number) => string, v: string, maxW: number, cap: number, room: number) {
  const today = fontPx(ctx.font);
  ctx.font = make(100);
  const scale = fontPx(ctx.font) / 100;
  const set = (px: number) => void (ctx.font = make(px / scale));
  const widest = (lines: string[]) => Math.max(...lines.map((l) => ctx.measureText(l).width));
  /** The largest size at which `lines` are no wider than `maxW` and letters like `tall` no higher than `room`. */
  const largest = (lines: string[], from: number, tall = lines) => {
    for (let s = from; s > MIN; s -= 0.25) {
      set(s);
      if (widest(lines) <= maxW && measured(ctx, tall).height <= room) return s;
    }
    return MIN;
  };
  let lines = v.split('\n');
  let size = largest(lines, lines.length > 1 ? Math.max(today, MIN) : Math.min(cap, Math.max(today, MIN)));
  const words = v.split(' ').filter(Boolean);
  if (lines.length === 1 && words.length > 1) {
    set(MIN);
    const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
    let two = splits.reduce((a, b) => (widest(b) < widest(a) ? b : a));
    // not even the best two hold at the smallest size: fill the first line, and the second is cut
    if (widest(two) > maxW) two = splits.filter(([a]) => ctx.measureText(a).width <= maxW).pop() ?? splits[0];
    const plain = two.map((l) => (isDevanagari(l) ? 'कौंकू' : 'H'));
    const s2 = largest(two, cap, plain);
    set(MIN);
    // the letters typed can still only make the two lines smaller: whatever they are, they stay in the room
    if (s2 >= size || widest(lines) > maxW) [lines, size] = [two, largest(two, s2)];
  }
  set(size);
  return { lines: lines.map((l) => ellipsize(ctx, l, maxW)), size };
}

/** Tells the editor these words were made smaller to fit, so it can say so under the field. */
function shrunk(key: string, size: number) {
  fitRuns.n++;
  shrinkLog.push(`ticket-${key}: ${size.toFixed(1)}`);
}

export const ticketTpl: Template = {
  id: 'ticket',
  name: 'Boarding pass',
  nameHi: 'बोर्डिंग पास',
  categories: ['travel', 'trending'],
  slots: 2,
  duration: 7,
  accents: ['#D7FF3D', '#FF8A3D', '#8FD3FF', '#FF6FB5'],
  samples: ['friends-beach-backs', 'sunset-tall'],
  // The date is today's (see datecopy.ts), so the words are a getter.
  get fields() {
    return fields();
  },
  copy: { hinglish: { name: 'TUM + 3' } },
  draw({ ctx, t, photos, text, accent }) {
    // Blurred-feel backdrop from the second photo, darkened.
    cover(ctx, photos[1] ?? photos[0], 0, 0, 360, 640, 1.3);
    ctx.fillStyle = 'rgba(11,11,12,0.78)';
    ctx.fillRect(0, 0, 360, 640);

    const p = prog(t, 0, 0.9);
    const y0 = 56 + (1 - p) * 640;
    const x0 = 28;
    const w = 304;
    const h = 528;

    ctx.save();
    ctx.translate(0, y0);
    // Card with notches at the tear line.
    const tear = 330;
    ctx.fillStyle = '#F4F1EA';
    rrect(ctx, x0, 0, w, h, 18);
    ctx.fill();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    ctx.arc(x0, tear, 12, 0, Math.PI * 2);
    ctx.arc(x0 + w, tear, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    // Re-fill the notches with the background so they read as holes.
    ctx.save();
    ctx.beginPath();
    ctx.arc(x0, tear, 12, 0, Math.PI * 2);
    ctx.arc(x0 + w, tear, 12, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(0, -y0);
    cover(ctx, photos[1] ?? photos[0], 0, 0, 360, 640, 1.3);
    ctx.fillStyle = 'rgba(11,11,12,0.78)';
    ctx.fillRect(0, 0, 360, 640);
    ctx.restore();

    // Photo window, slowly panning.
    photoIn(
      ctx,
      photos[0],
      () => rrect(ctx, x0 + 12, 12, w - 24, 196, 10),
      x0 + 12 - Math.min(t, 7) * 2,
      12,
      w - 24 + 14,
      196,
    );
    // Airline strip
    ctx.fillStyle = accent;
    rrect(ctx, x0 + 22, 22, 92, 20, 10);
    ctx.fill();
    ctx.fillStyle = '#0B0B0C';
    ctx.font = f(700, 9, MONO);
    ctx.fillText('BOARDING PASS', x0 + 30, 36);

    // Route
    ctx.fillStyle = '#0B0B0C';
    // Both ends share one size, small enough that long place names stay on their own side.
    const route = (s: number) => f(700, s, MONO);
    const rs = Math.min(
      fitFont(ctx, route, text.from || '', 118, 26, 10),
      fitFont(ctx, route, text.to || '', 118, 26, 10),
    );
    ctx.font = route(rs);
    const ends = [text.from || '', text.to || ''];
    let lines = ends.map((v) => [v]);
    // A name too long for its end takes a second line above, where the ticket is free. Both ends still share one size.
    if (ends.some((v) => runsOver(ctx, v, 118))) {
      const px = (size: number) => {
        ctx.font = route(100);
        ctx.font = route((size * 100) / fontPx(ctx.font));
      };
      const fit = ends.map((v) => {
        ctx.font = route(rs);
        // the shared size must not take a long name under `MIN` because the other end's short one stopped lower
        const least = Math.max(fontPx(ctx.font), MIN);
        px(least);
        const long = runsOver(ctx, v, 118);
        ctx.font = route(rs);
        return long ? { ...longLines(ctx, route, v, 118, 12, 30), long } : { lines: [v], size: Math.min(12, least), long };
      });
      const size = Math.min(...fit.map((e) => e.size));
      px(size);
      lines = fit.map((e) => e.lines);
      fit.forEach((e, i) => e.long && shrunk(i ? 'to' : 'from', size));
    }
    // With two lines, the flight path runs only between the two names.
    const stacked = lines.some((l) => l.length > 1);
    let [path0, path1] = [x0 + 92, x0 + w - 92];
    if (stacked) {
      const [a, b] = lines.map((l) => Math.max(...l.map((s) => ctx.measureText(s).width)));
      path0 = Math.max(path0, x0 + 18 + a + 6);
      path1 = Math.min(path1, x0 + w - 18 - b - 6);
    }
    const up = measured(ctx, ['A', 'A']).leads[0];
    lines.forEach((l, end) => {
      ctx.textAlign = end ? 'right' : 'left';
      l.forEach((s, i) => fillLines(ctx, s, end ? x0 + w - 18 : x0 + 18, 242 - (l.length - 1 - i) * (stacked ? Math.max(up, fontPx(ctx.font) * 1.2) : 0)));
    });
    ctx.textAlign = 'left';
    // Plane flying along the dashed line
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(path0, 233);
    ctx.lineTo(path1, 233);
    ctx.stroke();
    ctx.setLineDash([]);
    const fp = prog(t, 0.8, 1.6);
    ctx.font = f(400, 16, SANS);
    ctx.fillText('✈', path0 + fp * (stacked ? Math.max(0, path1 - path0 - 15) : w - 200), 239);

    // Destination, huge
    // Hindi stands taller, so it starts smaller to stay clear of the route above and the tear line below.
    const dest = (text.dest || '').toUpperCase();
    const big = (s: number) => f(400, s, ANTON);
    fitFont(ctx, big, dest, w - 36, isDevanagari(dest) ? 58 : 72, 30);
    // free up to the ticket's edge: the words start 16 in
    if (runsOver(ctx, dest, w - 16)) {
      const fit = longLines(ctx, big, dest, w - 36, 34, 68);
      const { leads, below } = measured(ctx, fit.lines);
      let y = Math.min(318, 327 - below) - leads.reduce((a, b) => a + b, 0);
      fit.lines.forEach((l, i) => paintText(ctx, l, x0 + 16, (y += leads[i - 1] ?? 0), { t, start: 0.5 }));
      shrunk('dest', fit.size);
    } else paintText(ctx, dest, x0 + 16, 318, { t, start: 0.5 });

    // Tear line
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x0 + 18, tear);
    ctx.lineTo(x0 + w - 18, tear);
    ctx.stroke();
    ctx.setLineDash([]);

    // Details grid
    const rows: [string, string][] = [
      ['PASSENGER', text.name || ''],
      ['DATE', text.date || ''],
      ['SEAT', text.seat || ''],
      ['GATE', '07'],
    ];
    rows.forEach(([k, v], i) => {
      const cx = x0 + 18 + (i % 2) * 150;
      const cy = tear + 32 + Math.floor(i / 2) * 50;
      const rp = prog(t, 1 + i * 0.12, 0.5);
      ctx.globalAlpha = rp;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.font = f(700, 8, MONO);
      spaced(ctx, k, cx, cy, 1);
      ctx.fillStyle = '#0B0B0C';
      const small = (s: number) => f(700, s, SANS);
      fitFont(ctx, small, v, 130, 18, 10);
      // free up to the ticket's edge, or in the left column up to 6 short of the next one, 150 further on
      if (runsOver(ctx, v, i % 2 ? x0 + w - cx : 144)) {
        // two lines sit where the template already puts a typed second line, clear of the label below
        const fit = longLines(ctx, small, v, 130, 14, 36);
        const { leads } = measured(ctx, fit.lines);
        let y = cy + (fit.lines.length > 1 ? 17 : 22);
        fit.lines.forEach((l, j) => ctx.fillText(l, cx, (y += leads[j - 1] ?? 0)));
        shrunk(['name', 'date', 'seat'][i], fit.size);
      } else fillLines(ctx, v, cx, cy + (v.includes('\n') ? 17 : 22), { lead: 14 });
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0B0B0C';
    barcode(ctx, x0 + 18, h - 50, w - 36, 34, 11);
    ctx.restore();
    grain(ctx, 0.08);
  },
};
