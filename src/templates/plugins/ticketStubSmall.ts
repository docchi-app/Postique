/** The Offer's extras (S2b): the ticket stub's date line and the small items (thumbs with a price) under the hero. */
import { fontOf } from '../../engine/doc/typeopts';
import { isDevanagari } from '../../engine/text';
import type { Rt, PageItem } from '../../engine/doc/draw';
import { addMark, frame, onAcc, pill } from '../creator/kitdraw';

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

/** Thumbs in a row in the `room` under the hero (their price in a pill over the photo's foot). */
export function smallItems(rt: Rt, small: PageItem[], R: Box, room: number) {
  const { cx, th } = rt;
  const d = Math.min(200, Math.round(room - 36));
  small.forEach((it, i) => {
    const x = rt.W / 2 - (small.length * d + (small.length - 1) * 36) / 2 + i * (d + 36);
    const y = R.y + R.h + 24;
    frame({ ...cx, photo: it.photo, sharp: it.sharp }, 'circle', { x, y, w: d, h: d }, 'S', { zoom: 1.06, seed: 9 + i });
    if (it.price) pill(cx, [{ s: it.price, font: fontOf(rt.opt.pair, 'num', 26, false), gap: 0 }], { x: x + d / 2, y: y + d - 44, h: 44, bg: th.acc, col: onAcc(th), anchor: 'center', tag: 'item price' });
  });
}
