/** The Offer's extras (S2b): the ticket stub's date line and the small items (thumbs with a price) under the hero. */
import { fontOf } from '../../engine/doc/typeopts';
import { isDevanagari } from '../../engine/text';
import type { Rt, PageItem } from '../../engine/doc/draw';
import { addMark, frame, onAcc, pill, txt } from '../creator/kitdraw';
import { fitText } from '../../creator/fit';
import { coverPx } from '../creator/b2glue';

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

/**
 * The small items (≥ 2× the old size): a row that tucks over the hero's foot, each with its price pill on the photo and its name under it. Rounded squares
 * on a ticket/stamp card (its corner shape), circles otherwise. `d` is about a quarter of the frame's width, at most 240.
 */
export function smallItems(rt: Rt, small: PageItem[], R: Box, ticketLike: boolean, at: { mid: number; maxW: number; limit: number }) {
  const { cx, th } = rt;
  const n = small.length;
  const gap = 28;
  // never wider than the row allows (the Reel keeps clear of its side rail) and never so tall that the names run into the headline under them (`limit`)
  const d = Math.max(120, Math.min(240, Math.floor((at.maxW - (n - 1) * gap) / Math.max(n, 3)), Math.round(R.w * 0.42), Math.round(2 * (at.limit - 66 - (R.y + R.h)))));
  const y = R.y + R.h - Math.round(d * 0.5);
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
