/** One centred, fitted word for the Offer plugins, in the post's type pair (S1.3: pair, size scale, Latin case). Returns the ink extent, or null for an empty word. */
import { fitText } from '../../creator/fit';
import { markFit } from '../../creator/marks';
import { isDevanagari } from '../../engine/text';
import { fontOf, leadOf, trackOf, FLOOR, type DocRole } from '../../engine/doc/typeopts';
import type { Rt } from '../../engine/doc/draw';
import { txt } from '../creator/kitdraw';

export type Say = { x: number; top: number; w: number; size: number; min?: number; lines?: number; role: DocRole; col: string; tag: string; upper?: boolean; track?: number; align?: CanvasTextAlign; balance?: boolean; loud?: boolean; pill?: boolean; maxH?: number; fixedSize?: boolean; alpha?: number };

export function say(rt: Rt, s: string, o: Say) {
  if (!s) return null;
  const hi = isDevanagari(s);
  const up = (o.upper || rt.opt.upper) && !hi;
  const t = up ? s.toUpperCase() : s;
  const size = o.fixedSize ? o.size : Math.max(FLOOR, Math.round(o.size * rt.opt.scale));
  const track = o.track ?? trackOf(rt.opt.pair, o.role, hi);
  const font = (px: number) => fontOf(rt.opt.pair, o.role, px, hi);
  const lead = o.role === 'label' ? 1.2 : leadOf(rt.opt.pair, o.role, hi); // a letter-spaced label keeps the mockup's tight box
  const r = fitText(rt.cx.ctx, t, { w: o.w }, { lines: o.lines ?? 1, size, min: Math.min(size, Math.max(FLOOR, o.min ?? FLOOR)), lh: lead, maxH: o.maxH, font, spacing: track || undefined, balance: o.balance });
  markFit(r, o.tag, t);
  const { ctx } = rt.cx;
  ctx.save();
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;
  const e = txt(rt.cx, '', o.x, o.top, { role: o.role === 'display' ? 'disp' : o.role === 'label' ? 'lab' : o.role, size: r.size, font: font(r.size), lines: r.lines, col: o.col, align: o.align ?? 'center', lead, track: track || undefined, pill: o.pill, loud: o.loud, tag: o.tag, hi });
  ctx.restore();
  return { ...e, size: r.size, state: r.state };
}
