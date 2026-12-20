/** The Offer's extras (S2b): the ticket stub's date line and the small items (thumbs with a price) under the hero. */
import { fontOf } from '../../engine/doc/typeopts';
import { isDevanagari } from '../../engine/text';
import type { Rt, PageItem } from '../../engine/doc/draw';
import { addMark, frame, onAcc, pill, txt } from '../creator/kitdraw';
import { fitText } from '../../creator/fit';
import { coverPx } from './b2glue';

type Box = { x: number; y: number; w: number; h: number };

/** `decorate` for the ticket frame: the end date on the stub, in letter-spaced capitals (Latin), ink on the card. */
export const stubOf = (rt: Rt, R: Box, ends: string) => (g: CanvasRenderingContext2D, l: { foot: Box | null }) => {
  if (!l.foot) return;
  const hi = isDevanagari(ends);
  const s = !hi ? ends.toUpperCase() : ends;
  const px = rt.hi ? 32 : 28;
  g.font = fontOf(rt.opt.pair, 'label', px, hi);
  g.fillStyle = '#1B1714';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = hi ? '0px' : `${0.12 * px}px`;
  g.fillText(s, l.foot.x + l.foot.w / 2, l.foot.y + l.foot.h / 2);
  const w = g.measureText(s).width;
  (g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '0px';
  addMark(rt.cx, { kind: 'text', x: R.x + l.foot.x + (l.foot.w - w) / 2, y: R.y + l.foot.y + l.foot.h / 2 - px / 2, w, h: px, text: s, px, tag: 'stub' });
};

/** The room under the hero for the small items: the hero steps in (never below 62 %) so a row of thumbs, 16 px clear of it, fits above the headline. */
export function planSmall(R0: Box, n: number, hasNames: boolean, at: { maxW: number; limit: number }) {
  const gap = 28;
  const avail = at.limit - 14 - R0.y - 16 - (hasNames ? 46 : 0);
  const k = Math.max(0.62, Math.min(0.8, (avail - 190) / R0.h));
  const d = Math.max(96, Math.min(240, Math.floor(avail - R0.h * k), Math.floor((at.maxW - (n - 1) * gap) / Math.max(n, 3))));
  return { k, d };
}

/**
 * The small items: a row UNDER the hero (≥ 16 px clear of it), each with its price pill on the photo and its name under it. Rounded squares
 * on a ticket/stamp card (its corner shape), circles otherwise. `d` comes from `planSmall`.
 */
export function smallItems(rt: Rt, small: PageItem[], R: Box, ticketLike: boolean, at: { mid: number; d: number }) {
  const { cx, th } = rt;
  const n = small.length;
  const gap = 28;
  const d = at.d;
  const y = R.y + R.h + 16;
  small.forEach((it, i) => {
    const x = at.mid - (n * d + (n - 1) * gap) / 2 + i * (d + gap);
    if (ticketLike && it.photo) {
      const { ctx } = cx;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.18)';
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = th.mat;
      ctx.beginPath();
      ctx.roundRect(x - 6, y - 6, d + 12, d + 12, 26);
      ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, d, d, 20);
      ctx.clip();
      coverPx(ctx, { img: it.photo, sharp: it.sharp }, { x, y, w: d, h: d }, 1.06);
      ctx.restore();
      addMark(cx, { kind: 'photo', x, y, w: d, h: d, tag: 'item photo' });
    } else frame({ ...cx, photo: it.photo, sharp: it.sharp }, 'circle', { x, y, w: d, h: d }, 'S', { zoom: 1.06, seed: 9 + i });
    if (it.price) pill(cx, [{ s: it.price, font: fontOf(rt.opt.pair, 'num', 28, false), gap: 0 }], { x: x + d / 2, y: y + d - 52, h: 48, bg: th.acc, col: onAcc(th), anchor: 'center', tag: 'item price' });
    const nm = it.name.trim();
    if (nm) {
      const hi = isDevanagari(nm);
      const f = fitText(cx.ctx, nm, { w: d + gap - 8, h: 60 }, { lines: 1, size: hi ? 32 : 30, min: 26, lh: 1.2, font: (px) => fontOf(rt.opt.pair, 'body', px, hi) });
      txt(cx, f.lines[0], x + d / 2, y + d + 10, { role: 'body', size: f.size, font: fontOf(rt.opt.pair, 'body', f.size, hi), col: th.ink, align: 'center', tag: 'item name', hi });
    }
  });
}
