/**
 * Creator Price list: the canvas drawing, export px at 1080 wide. Port of TPL.prices (design/business-templates @ 4f8ec81, `_renderer/templates2.js`):
 * a printed menu, masthead + rule + label, dotted leaders and tabular ₹ prices; the photo band takes the shop's frame and steps down by itself
 * (L → M → none) when the rows would set under 30 px. 8 rows a frame; a longer list goes on to more frames (see pricesLayout.ts).
 */
import type { FrameId } from '../../creator/contract';
import { INK, line, measure, pill, resetPen, roundRect, setPen, type Pen } from './b2draw';
import { fit, frame, markRect, markText, type Photo } from './b2glue';
import type { ThemeX } from './b2theme';
import { bandFor, MIN_ROW_PX, paginate, rowMetrics, type BandSize, type PriceFrame, type PriceRow, type PricesFmt } from './pricesLayout';

export type PricesCopy = {
  name: string;
  /** "Menu · December". */
  label: string;
  /** The shop's city (the note line), "" when not given. */
  city: string;
  /** "98765 43210", "" until given. */
  wa: string;
  waWord: string;
  addOrders: string;
  addPrices: string;
  rows: PriceRow[];
};

export type PricesArgs = {
  fmt: PricesFmt;
  /** Which frame of the list to draw (0-based). */
  page: number;
  size: BandSize;
  frame: FrameId;
  theme: ThemeX;
  hi: boolean;
  copy: PricesCopy;
  photo: Photo;
};

/** ₹ amounts the way a menu sets them: digits get Indian grouping, anything else (450 / box) is kept as typed. */
export function priceText(raw: string): { sym: boolean; v: string } {
  const s = raw.replace(/^\s*(₹|rs\.?|inr)\s*/i, '').trim();
  if (/^\d+$/.test(s)) return { sym: true, v: Number(s).toLocaleString('en-IN') };
  if (/^[\d,]+$/.test(s)) return { sym: true, v: s };
  return { sym: /^\d/.test(s), v: s };
}

export const framesOf = (rows: PriceRow[]): PriceFrame[] => paginate([{ head: '', rows }]);

/** The band size every frame of this list uses (the fullest frame decides). */
export const bandOf = (fmt: PricesFmt, hi: boolean, asked: BandSize, rows: PriceRow[]): BandSize => bandFor({ fmt, hi }, asked, framesOf(rows));

export function drawPrices(ctx: CanvasRenderingContext2D, a: PricesArgs) {
  const { fmt, theme: th, hi, copy: c } = a;
  const story = fmt === 'status916';
  const W = 1080;
  const H = story ? 1920 : 1350;
  const frames = framesOf(c.rows);
  const fr = frames[Math.max(0, Math.min(frames.length - 1, a.page))];
  const sz = bandOf(fmt, hi, a.size, c.rows);
  const nRows = fr.rows;
  const m = rowMetrics({ fmt, hi }, sz, nRows, 0, 0);
  const lh = hi ? 1.22 : 0.95;

  ctx.fillStyle = th.bg;
  ctx.fillRect(0, 0, W, H);

  let y = story ? 270 : 72;
  const bh = sz === 'S' ? 0 : story ? { M: 360, L: 500 }[sz] : { M: 300, L: 410 }[sz];
  if (sz !== 'S') {
    const R = a.frame === 'scallop' ? { x: 60, y: y - 12, w: 960, h: bh + 24 } : a.frame === 'print' ? { x: 72, y, w: 936, h: bh } : { x: 66, y: y - 6, w: 948, h: bh + 12 };
    frame(ctx, a.frame, R, a.photo, sz, th, { zoom: 1.05, rot: 0, seed: 8 });
    y += bh + (story ? 50 : 44);
  } else {
    // text-only: three small accent dots where the photo would be (no logo mark on day 1, nothing invented)
    ctx.fillStyle = th.acc;
    for (const dx of [-26, 0, 26]) {
      ctx.beginPath();
      ctx.arc(W / 2 + dx, y + 32, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    y += 84;
  }
  // masthead: the shop's name, one line, steps down for a long name
  const msz = sz !== 'S' ? (story ? 96 : 84) : 96;
  const nm = fit(ctx, c.name, W - 144, { lines: 1, size: msz, min: 44, role: 'disp', hi });
  markText(line(ctx, nm.lines[0], W / 2, y + (msz * lh - nm.size * lh) / 2, { role: 'disp', size: nm.size, hi, color: th.ink, spacing: hi ? 0 : -0.01 }, 'center'), { tag: 'masthead' });
  y += msz * lh + 20;
  // the rule (the one loud thing) and the label
  ctx.fillStyle = th.acc;
  ctx.fillRect(W / 2 - 120, y, 240, 4);
  markRect({ x: W / 2 - 120, y, w: 240, h: 4 }, 'opaque', 'rule', true);
  y += 24;
  markText(line(ctx, c.label, W / 2, y, { role: 'lab', size: hi ? 30 : 26, hi, color: th.ink2, spacing: 0.12, upper: true }, 'center'), { tag: 'label' });
  y += 64;

  if (nRows === 0) {
    // day 1: no list yet: an add pill where the rows go
    const pen: Pen = { role: 'body', size: 40, hi, color: th.acc, weight: 600 };
    const w = measure(ctx, c.addPrices, pen) + 80;
    ctx.save();
    ctx.strokeStyle = th.acc;
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 10]);
    roundRect(ctx, W / 2 - w / 2, y + 40, w, 96, 48);
    ctx.stroke();
    ctx.restore();
    markText(line(ctx, c.addPrices, W / 2, y + 40 + (96 - 40 * 1.3) / 2, pen, 'center'), { tag: 'add-prices' });
  }

  // rows
  const fs = Math.max(m.fs, 0);
  const dotCol = th.dark ? 'rgba(246,241,233,.35)' : 'rgba(27,23,20,.28)';
  fr.sections.forEach((sec) =>
    sec.rows.forEach((r) => {
      const top = y + (m.pitch - fs * (hi ? 1.45 : 1.3)) / 2;
      const pt = priceText(r.price);
      const symPx = Math.max(26, Math.round(fs * 0.8));
      const pen: Pen = { role: 'num', size: fs, hi: false, color: th.ink };
      const symPen: Pen = { role: 'num', size: symPx, hi: false, color: th.ink };
      const wVal = measure(ctx, pt.v, pen);
      const wSym = pt.sym ? measure(ctx, '₹', symPen) + 4 : 0;
      const wPrice = wVal + wSym;
      const room = 888 - wPrice - 28 - 36; // name | ≥36 px of leader | price
      const nmFit = fit(ctx, r.name, room, { lines: 1, size: fs, min: MIN_ROW_PX, role: 'body', hi });
      let label = nmFit.lines[0];
      if (nmFit.state === 'long') {
        setPen(ctx, { role: 'body', size: nmFit.size, hi, color: th.ink });
        while (label.length > 1 && ctx.measureText(label + '…').width > room) label = label.slice(0, -1).trimEnd();
        label += '…';
        resetPen(ctx);
      }
      const namePen: Pen = { role: 'body', size: nmFit.size, hi, color: th.ink };
      const ink = line(ctx, label, 96, y + (m.pitch - nmFit.size * (hi ? 1.45 : 1.3)) / 2, namePen, 'left');
      markText(ink, { tag: 'row' });
      const base = ink.y + ink.h; // approximate baseline for the leader (ink bottom)
      void top;
      // price, right-aligned at x 984; its baseline is the name's
      const px = 984 - wPrice;
      setPen(ctx, pen);
      const nameBase = lineTopBase(ctx, y + (m.pitch - nmFit.size * (hi ? 1.45 : 1.3)) / 2, nmFit.size, hi ? 1.45 : 1.3, namePen);
      resetPen(ctx);
      if (pt.sym) {
        setPen(ctx, symPen);
        ctx.fillText('₹', px, nameBase);
        resetPen(ctx);
      }
      setPen(ctx, pen);
      ctx.fillText(pt.v, px + wSym, nameBase);
      const pm = ctx.measureText(pt.v);
      resetPen(ctx);
      markText({ x: px, y: nameBase - pm.actualBoundingBoxAscent, w: wPrice, h: pm.actualBoundingBoxAscent + pm.actualBoundingBoxDescent, s: (pt.sym ? '₹' : '') + pt.v, px: Math.min(fs, symPx) }, { tag: 'price' });
      // dotted leader between them
      ctx.fillStyle = dotCol;
      const x0 = 96 + ink.w + 14 + 6;
      const x1 = px - 14;
      for (let x = x0; x < x1; x += 12) {
        ctx.beginPath();
        ctx.arc(x, nameBase - fs * 0.25, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      void base;
      y += m.pitch;
    }),
  );

  // the foot: city + WhatsApp (4:5) / note + the call to action (Status)
  const wa = c.wa ? `${c.waWord}  ${c.wa}` : '';
  if (!story) {
    const note = [c.city, wa].filter(Boolean).join('  ·  ');
    if (note) markText(line(ctx, note, W / 2, 1278 - 40, { role: 'body', size: hi ? 30 : 28, hi, color: th.ink2 }, 'center'), { tag: 'note' });
    else addOrders(ctx, a, 1278 - 56, 64, 28);
  } else {
    if (c.city) markText(line(ctx, c.city, W / 2, 1470, { role: 'body', size: hi ? 32 : 30, hi, color: th.ink2 }, 'center'), { tag: 'note' });
    if (c.wa) {
      const res = pill(ctx, W / 2, 1560, 76, th.acc, [
        { s: c.waWord + '\u00A0\u00A0', pen: { role: 'num', size: 34, hi: false, color: th.onAcc, weight: 600 } },
        { s: c.wa, pen: { role: 'num', size: 34, hi: false, color: th.onAcc, weight: 600 } },
      ], { anchor: 'center' });
      markRect(res.box, 'opaque', 'cta');
      res.ink.forEach((k) => markText(k, { pill: true, tag: 'cta' }));
    } else addOrders(ctx, a, 1560, 76, 34);
    if (frames.length > 1) markText(line(ctx, `${a.page + 1}/${frames.length}`, 1008, 1582, { role: 'num', size: 30, hi: false, color: th.ink2 }, 'right'), { tag: 'count' });
  }
  void INK;
}

/** "Taking orders?" as a dashed add pill (the number is not given yet). */
function addOrders(ctx: CanvasRenderingContext2D, a: PricesArgs, y: number, h: number, size: number) {
  const pen: Pen = { role: 'body', size, hi: a.hi, color: a.theme.acc, weight: 600 };
  const bw = measure(ctx, a.copy.addOrders, pen) + h;
  ctx.save();
  ctx.strokeStyle = a.theme.acc;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  roundRect(ctx, 540 - bw / 2, y, bw, h, h / 2);
  ctx.stroke();
  ctx.restore();
  markText(line(ctx, a.copy.addOrders, 540, y + (h - size * (a.hi ? 1.45 : 1.3)) / 2, pen, 'center'), { tag: 'add-orders' });
}

/** The baseline `line()` used for a pen at a box top (so a price can share its row name's baseline). */
function lineTopBase(ctx: CanvasRenderingContext2D, top: number, size: number, lh: number, pen: Pen): number {
  setPen(ctx, pen);
  const mt = ctx.measureText('Hg');
  const asc = mt.fontBoundingBoxAscent ?? size * 0.8;
  const desc = mt.fontBoundingBoxDescent ?? size * 0.2;
  resetPen(ctx);
  return top + (size * lh - (asc + desc)) / 2 + asc;
}
