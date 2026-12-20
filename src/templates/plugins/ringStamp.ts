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

function ringStamp(rt: Rt, _box: PBox, args: Record<string, string | number | boolean>) {
  const { cx, th, W } = rt;
  const { ctx } = cx;
  const story = rt.H > 1500;
  const full = args.full === true;
  const many = rt.page.items.length > 1; // several items on the frame: a smaller stamp so it never sits on their words
  const D1 = story ? 360 : 300;
  const D = many ? Math.round(D1 * 0.8) : D1; // several items: never below 0.8× the one-item stamp (the ring text and the word must stay whole)
  const sx = W - (many ? 114 : 100) - D; // the 4° tilt swings a big disc ~10 px past its box: keep the ring inside the safe zone
  const sy = story ? (many ? 264 : 330) : 120;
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
