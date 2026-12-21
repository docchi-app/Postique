/**
 * ticketStubSlots (R1 fix-3 O1): the Offer card with the shared layout table. The ticket stays the Offer's look (wordmark, kicker, headline, call to action) and the big
 * number sits in a disc ("ring") on the hero slot's top-right corner, slid until it is inside the canvas and clear of every name, price and header/foot line (the
 * rules of Restock's stamp). The photos are the table's slots inside the photo area below the kicker; any layout takes any frame. One item on `hero` keeps the
 * classic ticket (hero in its frame, number above it): `slotMode` is null then.
 */
import { slotPlan, drawSlotLayers, layoutIdOf, type Rt } from '../../engine/doc/draw';
import type { Layer, PBox } from '../../engine/doc/types';
import { fontOf } from '../../engine/doc/typeopts';
import { PAPER } from '../../creator/oklch';
import { addMark, onAcc, txt } from '../creator/kitdraw';
import { moPart } from '../../engine/doc/motion';
import { type OfferFmt, type OSize } from './ticketStubGeo';

type R = { x: number; y: number; w: number; h: number };
/** Per format: the photo area (table coords, x 72..1008; the Reel maps x onto 90..900, clear of the right rail), headline and CTA rows, disc diameter at size M, and the disc's right limit. */
export const LAY: Record<OfferFmt, { area: PBox; xm?: { x0: number; s: number }; title: number; cta: number; tl: number; D: number; right: number }> = {
  feed45: { area: { x: 72, y: 190, w: 936, h: 830 }, title: 1066, cta: 1222, tl: 2, D: 280, right: 1040 },
  status916: { area: { x: 72, y: 380, w: 936, h: 1000 }, title: 1396, cta: 1570, tl: 2, D: 340, right: 1040 },
  reel916: { area: { x: 72, y: 358, w: 936, h: 936 }, xm: { x0: 90, s: 810 / 936 }, title: 1338, cta: 1416, tl: 1, D: 300, right: 906 },
};
const SZ: Record<OSize, number> = { S: 0.86, M: 1, L: 1.14 };
export type Plan = ReturnType<typeof slotPlan> & { fmt: OfferFmt };

/** The plan for this page, or null when it keeps the classic ticket (no layouts on the doc, no items, or one item on `hero`). */
export function slotMode(rt: Rt, fmt: OfferFmt): Plan | null {
  const L = rt.doc.body.find((l) => l.k === 'items' && l.layouts);
  if (!L || L.k !== 'items' || !rt.page.items.length) return null;
  if (rt.page.items.length === 1 && layoutIdOf(rt) === 'hero') return null;
  return { ...slotPlan(rt, L, LAY[fmt].area, LAY[fmt].xm), fmt };
}

/** Draws the slots; the hero slot (first) takes the Reel's beat punch about its centre. */
export function drawSlots(rt: Rt, pl: Plan, punch: number) {
  const { ctx } = rt.cx;
  pl.layers.forEach((ls: Layer[], i: number) => {
    ctx.save();
    const s = pl.slots[i];
    if (i === 0 && punch !== 1 && s.p !== 'full') {
      const mx = pl.layers[0].find((l) => l.k === 'photo');
      const b = mx && mx.k === 'photo' && typeof mx.box === 'object' ? mx.box : s.p;
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
      ctx.scale(punch, punch);
      ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
    }
    drawSlotLayers(rt, ls);
    ctx.restore();
  });
}

const hit = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Where the disc goes: centred on the hero photo's top-right corner, then slid left / down until it clears every word, the header and the foot. */
function discAt(rt: Rt, pl: Plan, D: number, rows: { wm: number; kick: number }): { x: number; y: number } {
  const story = pl.fmt !== 'feed45';
  const L = LAY[pl.fmt];
  const avoid: R[] = [{ x: 72, y: rows.wm - 6, w: 936, h: 72 }, { x: 72, y: rows.kick - 8, w: 936, h: 52 }, { x: 72, y: L.title - 6, w: 936, h: 170 }, { x: 72, y: L.cta - 6, w: 936, h: 100 }];
  pl.layers.forEach((ls) =>
    ls.forEach((l) => {
      if (l.k === 'text' && typeof l.box === 'object') avoid.push(l.box);
      if (l.k === 'sticker' && l.at) avoid.push({ x: l.at.anchor === 'right' ? l.at.x - 300 : l.at.x, y: l.at.y, w: 300, h: (l.h ?? 64) + 8 });
    }),
  );
  const ph = pl.layers[0].find((l) => l.k === 'photo');
  const p = ph && ph.k === 'photo' && typeof ph.box === 'object' ? ph.box : { x: 72, y: L.area.y, w: 936, h: 600 };
  const M = 16;
  const top = story ? 290 : 60;
  const k = D / 2;
  const first: { x: number; y: number }[] = [];
  for (const dy of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.9, 1.1]) for (const dx of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.9, 1.1]) first.push({ x: Math.round(p.x + p.w - dx * D - k), y: Math.round(p.y - dy * 0 + dy * D - k) });
  for (const c of first) {
    const b = { x: c.x - M, y: c.y - M, w: D + 2 * M, h: D + 2 * M };
    if (b.x < 40 || b.x + b.w > L.right || b.y < top || b.y + b.h > rt.H - 40) continue;
    if (avoid.some((a) => hit(b, a))) continue;
    return c;
  }
  return { x: Math.max(40 + M, Math.min(L.right - M - D, Math.round(p.x + p.w - D))), y: Math.max(top + M, Math.round(p.y)) };
}

/** The big number in its disc: accent disc, paper ring, "20%" and "OFF" (Hindi "छूट") stacked; the one loud thing. */
export function numberDisc(rt: Rt, pl: Plan, o: { n: number; off: string; hi: boolean; pulse: number; rows: { wm: number; kick: number } }) {
  const { cx, th } = rt;
  const { ctx } = cx;
  const D = Math.round(LAY[pl.fmt].D * SZ[rt.look.size]);
  const at = discAt(rt, pl, D, o.rows);
  const cxm = at.x + D / 2;
  const cym = at.y + D / 2;
  const s0 = Math.max(40, Math.round(D * 0.46 * (rt.opt.scale < 1 ? 0.9 : 1)));
  ctx.font = fontOf(rt.opt.pair, 'display', s0, false);
  const w0 = ctx.measureText(`${o.n}%`).width;
  const numS = Math.max(26, Math.min(s0, Math.floor((s0 * D * 0.62) / Math.max(1, w0))));
  const offPx = Math.max(26, Math.round(D * (o.hi ? 0.13 : 0.1)));
  const numH = numS * 0.82;
  const top = cym - (numH + 0.04 * D + offPx) / 2;
  moPart(rt, 'stamp', { x: at.x - 10, y: at.y - 10, w: D + 20, h: D + 20 }, () => {
    ctx.save();
    ctx.translate(cxm, cym);
    ctx.scale(o.pulse, o.pulse);
    ctx.translate(-cxm, -cym);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.25)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.arc(cxm, cym, D / 2 + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = th.acc;
    ctx.beginPath();
    ctx.arc(cxm, cym, D / 2, 0, Math.PI * 2);
    ctx.fill();
    addMark(cx, { kind: 'opaque', x: at.x, y: at.y, w: D, h: D, loud: true, tag: 'number disc' });
    const col = onAcc(th);
    txt(cx, `${o.n}%`, cxm, top, { role: 'disp', size: numS, font: fontOf(rt.opt.pair, 'display', numS, false), col, align: 'center', lead: 0.82, track: -0.03, pill: true, tag: 'number', hi: false });
    txt(cx, o.hi ? o.off : o.off.toUpperCase(), cxm, top + numH + 0.04 * D, { role: 'lab', size: offPx, font: fontOf(rt.opt.pair, 'label', offPx, o.hi), col, align: 'center', lead: 0.82, track: o.hi ? 0 : 0.12, pill: true, tag: 'number', hi: o.hi });
    ctx.restore();
  });
}
