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

/** Draws the slots; the hero slot's photo (not its words or price) takes the Reel's beat punch about its centre. */
export function drawSlots(rt: Rt, pl: Plan, punch: number) {
  const { ctx } = rt.cx;
  pl.layers.forEach((ls: Layer[], i: number) => {
    const s = pl.slots[i];
    ls.forEach((l) => {
      ctx.save();
      if (i === 0 && punch !== 1 && s.p !== 'full' && l.k === 'photo') {
        const b = typeof l.box === 'object' ? l.box : s.p;
        ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
        ctx.scale(punch, punch);
        ctx.translate(-(b.x + b.w / 2), -(b.y + b.h / 2));
      }
      drawSlotLayers(rt, [l]);
      ctx.restore();
    });
  });
}

const hit = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** The pulse's peak scale (beat hit 1.035 x opening settle 1.04, ticketStubReel.poseOf), with a hair to spare. */
export const PEAK = 1.08;
/** The most of any one photo the disc (ring and peak size included) may cover; discAt aims at 16 % (the frame mat shrinks the drawn photo a little), the lint allows 25 %. */
export const COVER_MAX = 0.16;
/** Disc sizes tried in turn (x the size-M diameter): the full disc first, smaller before it would cover a photo. */
const STEPS = [1, 0.88, 0.76, 0.66, 0.58];

/** Share of rect `p` the circle (c, r) covers, by 4 px columns. */
export function coverOf(p: R, c: { x: number; y: number }, r: number): number {
  const x0 = Math.max(p.x, c.x - r);
  const x1 = Math.min(p.x + p.w, c.x + r);
  let a = 0;
  for (let x = x0 + 2; x < x1; x += 4) {
    const h = Math.sqrt(Math.max(0, r * r - (x - c.x) ** 2));
    a += 4 * Math.max(0, Math.min(p.y + p.h, c.y + h) - Math.max(p.y, c.y - h));
  }
  return a / (p.w * p.h);
}

const memo = new Map<string, { x: number; y: number; D: number }>();

/**
 * Where the disc goes, and how big (D, in its size M x a step): every spot on a 16 px grid inside the canvas and clear (peak ring + 16 px) of every word, the header and
 * the foot, covering at most COVER_MAX of any photo (peak ring included). Nearest the hero photo's top-right corner wins (the badge spot), the lower the cover the better.
 * No spot at a size: the next smaller disc. Nothing at the smallest: the spot that covers the least.
 */
function discAt(rt: Rt, pl: Plan, D0: number, rows: { wm: number; kick: number }): { x: number; y: number; D: number } {
  const story = pl.fmt !== 'feed45';
  const L = LAY[pl.fmt];
  const avoid: R[] = [{ x: 72, y: rows.wm - 6, w: 936, h: 72 }, { x: 72, y: rows.kick - 8, w: 936, h: 52 }, { x: 72, y: L.title - 6, w: 936, h: 170 }, { x: 72, y: L.cta - 6, w: 936, h: 100 }];
  const photos: R[] = [];
  pl.layers.forEach((ls) =>
    ls.forEach((l) => {
      if (l.k === 'text' && typeof l.box === 'object') avoid.push(l.box);
      if (l.k === 'sticker' && l.at) avoid.push({ x: l.at.anchor === 'right' ? l.at.x - 300 : l.at.x, y: l.at.y, w: 300, h: (l.h ?? 64) + 8 });
      if (l.k === 'photo' && typeof l.box === 'object') photos.push(l.box);
    }),
  );
  const key = JSON.stringify([pl.fmt, D0, rt.H, rows, avoid, photos]);
  const hitM = memo.get(key);
  if (hitM) return hitM;
  const p = photos[0] ?? { x: 72, y: L.area.y, w: 936, h: 600 };
  const ax = p.x + p.w;
  const ay = p.y;
  const top = story ? 290 : 60;
  const bot = pl.fmt === 'reel916' ? 1470 : rt.H - 40; // the Reel's caption line is at 1482
  const M = 16;
  let best: { x: number; y: number; D: number; sc: number } | null = null; // the least-covering spot, for when nothing fits
  for (const f of STEPS) {
    const D = Math.round(D0 * f);
    const E = Math.ceil((D / 2 + 6) * PEAK);
    let pick: { x: number; y: number; sc: number } | null = null;
    for (let cy = top + E; cy <= bot - E; cy += 16)
      for (let cx = 40 + E; cx <= L.right - E; cx += 16) {
        const b = { x: cx - E - M, y: cy - E - M, w: 2 * (E + M), h: 2 * (E + M) };
        if (avoid.some((a) => hit(b, a))) continue;
        const cov = Math.max(0, ...photos.map((q) => coverOf(q, { x: cx, y: cy }, E)));
        const sc = Math.hypot(cx - ax, cy - ay) + 900 * cov;
        if (cov <= COVER_MAX) {
          if (!pick || sc < pick.sc) pick = { x: cx, y: cy, sc };
        } else if (!best || cov < best.sc) best = { x: cx - D / 2, y: cy - D / 2, D, sc: cov };
      }
    if (pick) {
      const r = { x: Math.round(pick.x - D / 2), y: Math.round(pick.y - D / 2), D };
      memo.set(key, r);
      return r;
    }
  }
  const D = Math.round(D0 * STEPS[STEPS.length - 1]);
  const r = best ? { x: Math.round(best.x), y: Math.round(best.y), D: best.D } : { x: Math.max(56, Math.min(L.right - 56 - D, Math.round(ax - D))), y: Math.max(top + 16, Math.min(bot - D - 16, Math.round(ay))), D };
  memo.set(key, r);
  return r;
}

/** The big number in its disc: accent disc, paper ring, "20%" and "OFF" (Hindi "छूट") stacked; the one loud thing. */
export function numberDisc(rt: Rt, pl: Plan, o: { n: number; off: string; hi: boolean; pulse: number; rows: { wm: number; kick: number } }) {
  const { cx, th } = rt;
  const { ctx } = cx;
  const at = discAt(rt, pl, Math.round(LAY[pl.fmt].D * SZ[rt.look.size]), o.rows);
  const D = at.D;
  const cxm = at.x + D / 2;
  const cym = at.y + D / 2;
  const s0 = Math.max(40, Math.round(D * 0.46 * (rt.opt.scale < 1 ? 0.9 : 1)));
  ctx.font = fontOf(rt.opt.pair, 'display', s0, false);
  const w0 = ctx.measureText(`${o.n}%`).width;
  const numS = Math.max(26, Math.min(s0, Math.floor((s0 * D * 0.62) / Math.max(1, w0))));
  const offPx = Math.max(26, Math.round(D * (o.hi ? 0.13 : 0.1)));
  const numH = numS * 0.82;
  const top = cym - (numH + 0.04 * D + offPx) / 2;
  moPart(rt, 'stamp', { x: at.x - 8, y: at.y - 8, w: D + 16, h: D + 16 }, () => {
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
    addMark(cx, { kind: 'opaque', x: at.x - 6, y: at.y - 6, w: D + 12, h: D + 12, loud: true, tag: 'number disc' });
    const col = onAcc(th);
    txt(cx, `${o.n}%`, cxm, top, { role: 'disp', size: numS, font: fontOf(rt.opt.pair, 'display', numS, false), col, align: 'center', lead: 0.82, track: -0.03, pill: true, tag: 'number', hi: false });
    txt(cx, o.hi ? o.off : o.off.toUpperCase(), cxm, top + numH + 0.04 * D, { role: 'lab', size: offPx, font: fontOf(rt.opt.pair, 'label', offPx, o.hi), col, align: 'center', lead: 0.82, track: o.hi ? 0 : 0.12, pill: true, tag: 'number', hi: o.hi });
    ctx.restore();
  });
}
