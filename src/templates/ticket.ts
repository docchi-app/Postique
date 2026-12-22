import { fillLines } from '../engine/lines';
import { barcode, cover, fitFont, grain, photoIn, prog, rrect, spaced } from '../engine/draw';
import { isDevanagari, paintText } from '../engine/text';
import type { Template } from '../engine/types';
import { byDate } from './datecopy';
import { ANTON, MONO, SANS, f } from './fonts';

const fields = byDate((c) => [
  { key: 'dest', label: 'Place', labelHi: 'जगह', value: 'GOA' },
  { key: 'from', label: 'From', labelHi: 'कहाँ से', value: 'BOM' },
  { key: 'to', label: 'To', labelHi: 'कहाँ तक', value: 'GOI' },
  { key: 'name', label: 'Name', labelHi: 'नाम', value: 'YOU + 3' },
  { key: 'date', label: 'Date', labelHi: 'तारीख़', value: `${c.day} ${c.monthShort}` },
  { key: 'seat', label: 'Seat', labelHi: 'सीट', value: '1A' },
]);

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
    const rs = Math.min(
      fitFont(ctx, (s) => f(700, s, MONO), text.from || '', 118, 26, 10),
      fitFont(ctx, (s) => f(700, s, MONO), text.to || '', 118, 26, 10),
    );
    ctx.font = f(700, rs, MONO);
    ctx.fillText(text.from || '', x0 + 18, 242);
    ctx.textAlign = 'right';
    ctx.fillText(text.to || '', x0 + w - 18, 242);
    ctx.textAlign = 'left';
    // Plane flying along the dashed line
    ctx.strokeStyle = 'rgba(0,0,0,0.3)';
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.moveTo(x0 + 92, 233);
    ctx.lineTo(x0 + w - 92, 233);
    ctx.stroke();
    ctx.setLineDash([]);
    const fp = prog(t, 0.8, 1.6);
    ctx.font = f(400, 16, SANS);
    ctx.fillText('✈', x0 + 92 + fp * (w - 200), 239);

    // Destination, huge
    // Hindi stands taller, so it starts smaller to stay clear of the route above and the tear line below.
    const dest = (text.dest || '').toUpperCase();
    fitFont(ctx, (s) => f(400, s, ANTON), dest, w - 36, isDevanagari(dest) ? 58 : 72, 30);
    paintText(ctx, dest, x0 + 16, 318, { t, start: 0.5 });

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
      fitFont(ctx, (s) => f(700, s, SANS), v, 130, 18, 10);
      fillLines(ctx, v, cx, cy + (v.includes('\n') ? 17 : 22), { lead: 14 });
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0B0B0C';
    barcode(ctx, x0 + 18, h - 50, w - 36, 34, 11);
    ctx.restore();
    grain(ctx, 0.08);
  },
};
