/*
 * Plugin `ringStamp` (S2a, Restock): the round stamp with the ring text ("BACK IN STOCK · CITY ·") and the stamp word ("BACK", "3 LEFT", "सिर्फ़ 3 बचे") in the middle.
 * The one loud thing on a Restock post. args: { full?: boolean } (true on a full-bleed photo: the disc then takes the kit seed colour on Paper).
 * Ported 1:1 from templates/creator/restock.ts (D-A4 `templates2.js` TPL.restock). The ring is baked once per (label, size): the slice warp is ~600 draws.
 */
import { PX, markAll, type Mark } from '../../creator/contract';
import { warpRingText } from '../../engine/ring-text';
import type { Rt } from '../../engine/doc/draw';
import type { PBox } from '../../engine/doc/types';
import { fitSpec, fitWord } from '../creator/fitspecs';
import { INK, PAPER, face, isHi } from '../creator/paint';
import { addMark, txt } from '../creator/kitdraw';
import { moPart } from '../../engine/doc/motion';
import { layersOf, pickLayout, skipOf, slotsOf } from '../../engine/doc/layouts';
import { registerPlugin } from './index';

const fontsIn = () => !!document.fonts && document.fonts.check('600 20px "Inter Tight"') && document.fonts.check('700 20px Mukta', 'आ');
const rings = new Map<string, { cv: HTMLCanvasElement; marks: Mark[] }>();

function ringBitmap(label: string, hi: boolean, D: number, size: number) {
  const key = `${label}|${hi}|${D}|${size}|${fontsIn()}`; // baked in the fallback face if the fonts are not in yet: bake again once they are
  let r = rings.get(key);
  if (!r) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = D;
    const g = cv.getContext('2d')!;
    g.scale(PX, PX); // the canvas is in post px; warpRingText wants design units
    const rBase = D / 2 - size * 0.95;
    const res = warpRingText(g, label, {
      cx: D / 2 / PX,
      cy: D / 2 / PX,
      r: rBase / PX,
      size,
      font: (px) => (hi ? `700 ${px}px Mukta, "Anek Devanagari", sans-serif` : face('lab', px, false, 600)),
      color: PAPER,
      fill: 2 * Math.PI * rBase * 0.97,
    });
    r = { cv, marks: res.marks };
    if (rings.size > 12) rings.delete(rings.keys().next().value!);
    rings.set(key, r);
  }
  return r;
}

/** "BACK IN STOCK · CITY" twice round the disc; the city is the kit's own (nothing invented, X2). */
function ringLabel(rt: Rt, arc: number, size: number) {
  const city = rt.kit.city?.trim();
  const hiL = rt.hi || isHi(city || '');
  const dot = hiL ? ' • ' : ' · ';
  const unit = rt.cx.T.backInStock + (city ? dot + (hiL ? city : city.toUpperCase()) : '');
  // twice round the disc when two repeats set at their natural spacing (glyph advance ≥ 1.0×); on a small stamp ONE whole repeat, spread (never squeezed, never cut)
  const ctx = rt.cx.ctx;
  ctx.font = hiL ? `700 ${size}px Mukta, "Anek Devanagari", sans-serif` : face('lab', size, false, 600);
  const natural = ctx.measureText(unit + dot).width * 2 + (hiL ? 0 : (unit.length + dot.length) * 2 * size * 0.12);
  const twice = natural <= arc;
  return { s: twice ? `${unit}${dot}${unit}${dot}` : `${unit}${dot}`, hi: isHi(unit) };
}


type R = { x: number; y: number; w: number; h: number };
const hit = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
/**
 * R1 fix-3 (layouts on Restock): with a layout from the table the stamp sits on the first (hero) slot's top-right corner, centred on the corner then
 * nudged along the hero's top edge / down its right edge until its disc (+ tilt and shadow margin) is inside the canvas and clear of every name, price,
 * the wordmark and the headline. Returns the disc's top-left, or undefined (the doc's fixed spot: one-item hero, or a layout-less doc).
 */
function layoutAnchor(rt: Rt, story: boolean, D: number): { x: number; y: number } | undefined {
  const it = rt.doc.body.find((l) => l.k === 'items' && l.layouts);
  const n = rt.page.items.length;
  if (!it || it.k !== 'items') return undefined;
  const id = pickLayout(rt.c.layout, n, story, skipOf(it));
  if (n === 1 && id === 'hero') return undefined;
  const area = it.area ?? (story ? { x: 72, y: 380, w: 936, h: 1160 } : { x: 72, y: 150, w: 936, h: 1000 });
  const slots = slotsOf(id, n, story, area);
  const hero = slots[0];
  if (!hero || hero.p === 'full') return undefined;
  const avoid: R[] = [];
  slots.forEach((s, i) =>
    layersOf(s, i, story, undefined, false).forEach((l) => {
      if (l.k === 'text' && typeof l.box === 'object') avoid.push(l.box);
      if (l.k === 'sticker' && l.at) avoid.push({ x: l.at.anchor === 'right' ? l.at.x - 300 : l.at.x, y: l.at.y, w: 300, h: (l.h ?? 64) + 8 });
    }),
  );
  for (const l of rt.doc.body) {
    if (l.k === 'wordmark') avoid.push({ x: l.x, y: l.y, w: l.maxW ?? 520, h: l.size * 1.5 });
    if (l.k === 'plugin' && l.name === 'defaultLine' && typeof l.args?.y === 'number') avoid.push({ x: 72, y: l.args.y, w: 936, h: 120 });
  }
  const M = 16; // tilt + shadow margin
  const top = story ? 290 : 60;
  const { p } = hero;
  const cx0 = p.x + p.w;
  const cy0 = p.y;
  const k = D * 0.5;
  // candidates: on the corner first, then slid left along the top edge, then down the right edge, then both
  const offs: [number, number][] = [];
  for (const dy of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.9]) for (const dx of [0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.9]) offs.push([-dx * D, dy * D]);
  for (const [ox, oy] of offs) {
    const x = Math.round(cx0 + ox - k);
    const y = Math.round(cy0 + oy - k);
    const b = { x: x - M, y: y - M, w: D + 2 * M, h: D + 2 * M };
    if (b.x < 40 || b.x + b.w > 1040 || b.y < top || b.y + b.h > rt.H - 40) continue;
    if (avoid.some((a) => hit(b, a))) continue;
    return { x, y };
  }
  return undefined;
}

function ringStamp(rt: Rt, _box: PBox, args: Record<string, string | number | boolean>) {
  const { cx, th, W } = rt;
  const { ctx } = cx;
  const story = rt.H > 1500;
  const full = args.full === true;
  const many = rt.page.items.length > 1; // several items on the frame: a smaller stamp so it never sits on their words
  const D1 = story ? 360 : 300;
  const D = many ? Math.round(D1 * 0.8) : D1; // several items: never below 0.8× the one-item stamp (the ring text and the word must stay whole)
  let sx = W - (many ? 114 : 100) - D; // the 4° tilt swings a big disc ~10 px past its box: keep the ring inside the safe zone
  let sy = story ? (many ? 264 : 330) : 120;
  const at = layoutAnchor(rt, story, D);
  if (at) (sx = at.x), (sy = at.y);
  const disc = th.dark && !full && rt.look.style === 'bold' ? INK : rt.kit.colour.seed;
  const word = (rt.page.shared.word ?? '').trim() || cx.T.back;
  const spec = fitSpec('cr-restock', 'word', { fmt: story ? 'status916' : 'feed45', look: rt.look, hi: rt.hi, text: word })!;
  // the word sits INSIDE the inner circle (Ø 0.66 D) with a pad: box 0.54 D when the stamp is small; a short word keeps its size down to 28 px before words are cut
  const sp = many ? { ...spec, box: { w: D * 0.54 }, opts: { ...spec.opts, min: 28 } } : spec;
  const f = fitWord(ctx, word, sp);
  const cxm = sx + D / 2;
  const cym = sy + D / 2;
  moPart(rt, 'stamp', { x: sx - 10, y: sy - 10, w: D + 20, h: D + 20 }, () => {
    ctx.translate(cxm, cym);
    ctx.rotate((-4 * Math.PI) / 180);
    ctx.translate(-cxm, -cym);
    // the disc: Paper ring 6 px, soft shadow
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.25)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = PAPER;
    ctx.beginPath();
    ctx.arc(cxm, cym, D / 2 + 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = disc;
    ctx.beginPath();
    ctx.arc(cxm, cym, D / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(246,241,233,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cxm, cym, D / 2 - D * 0.17 - 1, 0, Math.PI * 2);
    ctx.stroke();
    addMark(cx, { kind: 'opaque', x: sx, y: sy, w: D, h: D, loud: true, tag: 'stamp' });
    const rsz = story && !many ? 32 : 26;
    const ring = ringLabel(rt, 2 * Math.PI * (D / 2 - rsz * 0.95) * 0.97, rsz);
    const rr = ringBitmap(ring.s, ring.hi || rt.hi, D, rsz);
    ctx.drawImage(rr.cv, sx, sy, D, D);
    markAll(rr.marks, cx.ox + sx, sy);
    // the word, centred in the disc
    const wHi = isHi(word);
    const lh = (wHi ? 1.15 : 0.9) * f.res.size;
    txt(cx, '', cxm, cym - (f.res.lines.length * lh) / 2, { role: wHi ? 'body' : 'disp', size: f.res.size, lines: f.res.lines, col: PAPER, align: 'center', lead: wHi ? 1.15 : 0.9, weight: wHi ? 700 : undefined, pill: true, hi: wHi, tag: 'stamp word' });
  });
}

registerPlugin('ringStamp', ringStamp);
