/**
 * Drawing kit shared by the Creator templates. A post is drawn in POST PX (1080 wide) inside `post()`, which scales a design-unit
 * canvas (360 wide) by 1/PX: so a number from `_renderer/templates2.js` is the number here. Frames are the one exception: they take design
 * units, so `frame()` steps back out to them. Every piece of text and every box tells the checker what it is through `mark()`.
 */
import { drawSignature, signatureGap, signatureMark } from '../../creator/signature';
import { PX, mark, markLog, markAll, type CreatorDraw, type FrameId, type Mark, type Size, type Theme } from '../../creator/contract';
import { drawFrame } from '../../engine/frames/creator';
import { grain, rrect } from '../../engine/draw';
import { textLog } from '../../engine/textlog';
import { breakLines } from '../../creator/fit';
import { dateCopy } from '../datecopy';
import type { Img } from '../../engine/types';
import { onColour } from '../wave0/kit';
import { COPY_B, LOOK_STR } from '../../creator/strings-b';
import { face, isHi, LEAD, INK, PAPER, type Role } from './paint';

export type Cx = {
  ctx: CanvasRenderingContext2D;
  c: CreatorDraw;
  th: Theme;
  /** The kit speaks Hindi: its posts use the mockups' Hindi sizes (`L(S)`). Each run of text still picks its font by its own script. */
  hi: boolean;
  /** Design-unit x of this slide in the strip, and the same in post px (marks are post px of the whole strip). */
  dx: number;
  ox: number;
  text: Record<string, string>;
  photo: Img | undefined;
  sharp: boolean;
  /** Copy strings in the kit's language. */
  T: (typeof COPY_B)['en'];
};

export const alpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
export const ink2 = (th: Theme) => alpha(th.ink, th.dark ? 0.66 : 0.62);
export const rule = (th: Theme) => alpha(th.ink, th.dark ? 0.28 : 0.22);
/** Ink on the accent (a pill, the stamp): whichever of Ink and Paper reads better. */
export const onAcc = (th: Theme) => onColour(th.acc, INK, PAPER);

export function makeCx(ctx: CanvasRenderingContext2D, c: CreatorDraw, text: Record<string, string>, photo: Img | undefined, th: Theme, slide = 0): Cx {
  return { ctx, c, th, hi: c.kit.lang === 'hi', dx: slide * 360, ox: slide * 1080, text, photo, sharp: !!c.sharp[0], T: COPY_B[c.kit.lang === 'hi' ? 'hi' : 'en'] };
}

/** Run `draw` in post px for the slide at `cx.dx`. */
export function post(cx: Cx, h: number, draw: () => void) {
  const { ctx } = cx;
  ctx.save();
  ctx.translate(cx.dx, 0);
  ctx.beginPath();
  ctx.rect(0, 0, 360, h / PX);
  ctx.clip();
  ctx.scale(1 / PX, 1 / PX);
  draw();
  ctx.restore();
}

export const fill = (cx: Cx, x: number, y: number, w: number, h: number, col: string) => {
  cx.ctx.fillStyle = col;
  cx.ctx.fillRect(x, y, w, h);
};

export const addMark = (cx: Cx, m: Mark) => {
  const P = markLog.pose;
  if (!P) return mark({ ...m, x: m.x + cx.ox });
  // inside a motion part: the box of the posed (moved, scaled, rotated) box
  const pts = [P.transformPoint(new DOMPoint(m.x, m.y)), P.transformPoint(new DOMPoint(m.x + m.w, m.y)), P.transformPoint(new DOMPoint(m.x, m.y + m.h)), P.transformPoint(new DOMPoint(m.x + m.w, m.y + m.h))];
  const x = Math.min(...pts.map((q) => q.x));
  const y = Math.min(...pts.map((q) => q.y));
  mark({ ...m, x: x + cx.ox, y, w: Math.max(...pts.map((q) => q.x)) - x, h: Math.max(...pts.map((q) => q.y)) - y });
};

/** The paper grain of every post (engine grain() works in design units). */
export function paperGrain(cx: Cx, w: number, h: number) {
  const { ctx } = cx;
  ctx.save();
  ctx.scale(PX, PX);
  grain(ctx, cx.th.dark ? 0.08 : 0.055, w / PX, h / PX);
  ctx.restore();
}

/* ------------------------------------------------------------------ text */

export type TxtOpts = {
  role: Role;
  size: number;
  col: string;
  align?: CanvasTextAlign;
  /** Wrap width (post px); ignored when `lines` is given. */
  w?: number;
  lines?: string[];
  /** Line height as a multiple of size (default: the role's own). */
  lead?: number;
  weight?: number;
  /** Letter spacing in em (Latin only: Hindi is never pulled apart). */
  track?: number;
  upper?: boolean;
  pill?: boolean;
  loud?: boolean;
  tag?: string;
  /** Force the font script (default: by the text itself). */
  hi?: boolean;
  /** A ready CSS font (the engine's type pairs); overrides role/weight. */
  font?: string;
  /** A second showing of a word typed elsewhere: Words must not point here (engine textlog `decor`). */
  decor?: boolean;
};

/** Text with its top at `top` (a CSS box top), like the mockups' HTML. Returns the ink extent. */
export function txt(cx: Cx, s: string, x: number, top: number, o: TxtOpts) {
  const { ctx } = cx;
  const hi = o.hi ?? isHi(o.lines ? o.lines.join(' ') : s);
  const text = o.upper && !hi ? s.toUpperCase() : s;
  ctx.font = o.font ?? face(o.role, o.size, hi, o.weight);
  ctx.fillStyle = o.col;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = o.align ?? 'left';
  const track = !hi && o.track ? o.track * o.size : 0;
  const L = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  if (track && 'letterSpacing' in L) L.letterSpacing = track + 'px';
  const lines = o.lines ?? (o.w ? breakLines(ctx, text, o.w).lines : text.split('\n'));
  const lh = (o.lead ?? LEAD[o.role](hi)) * o.size;
  const m0 = ctx.measureText('Hg');
  const A = m0.fontBoundingBoxAscent ?? o.size * 0.9;
  const D = m0.fontBoundingBoxDescent ?? o.size * 0.25;
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  if (o.decor) textLog.decor++;
  lines.forEach((ln, i) => {
    const base = top + i * lh + (lh - (A + D)) / 2 + A;
    ctx.fillText(ln, x, base);
    const m = ctx.measureText(ln);
    const w = m.width;
    const lx = o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x;
    x0 = Math.min(x0, lx);
    x1 = Math.max(x1, lx + w);
    y0 = Math.min(y0, base - m.actualBoundingBoxAscent);
    y1 = Math.max(y1, base + m.actualBoundingBoxDescent);
  });
  if (o.decor) textLog.decor--;
  if (track && 'letterSpacing' in L) L.letterSpacing = '0px';
  ctx.textAlign = 'left';
  if (lines.length && x1 > x0) addMark(cx, { kind: 'text', x: x0, y: y0, w: x1 - x0, h: y1 - y0, text: lines.join(' '), px: o.size, pill: o.pill, loud: o.loud, tag: o.tag });
  return { x0, x1, y0, y1, lh, n: lines.length };
}

/* ------------------------------------------------------------------ price + pills */

/** "₹1,100 / kg" → the number and the unit, or the raw words when it is not a price. */
export function parsePrice(s: string): { num: string; unit: string } | { raw: string } | null {
  const t = s.trim();
  if (!t) return null;
  const m = /^(?:₹|rs\.?|inr)?\s*(\d[\d,.]*)\s*(.*)$/i.exec(t);
  // "2 for ₹300" is words about a price, not a price: a second ₹ in the rest means the whole line is set as typed
  return m && !m[2].includes('₹') ? { num: m[1], unit: m[2].trim() } : { raw: t };
}

/** Width of a price pill's content at `size`: the ₹ at max(26, .8em), the number, the unit at max(26, .78em) after 10 px. */
export function priceParts(p: NonNullable<ReturnType<typeof parsePrice>>, size: number) {
  const parts: { s: string; font: string; gap: number }[] = [];
  if ('raw' in p) return [{ s: p.raw, font: face('num', size, false), gap: 0 }];
  parts.push({ s: '₹', font: face('num', Math.max(26, size * 0.8), false), gap: 4 });
  parts.push({ s: p.num, font: face('num', size, false), gap: p.unit ? 10 : 0 });
  if (p.unit) parts.push({ s: p.unit, font: face('body', Math.max(26, size * 0.78), isHi(p.unit), 500), gap: 10 });
  return parts;
}

export type PillOpts = { x: number; y: number; h: number; bg: string; col: string; anchor?: 'left' | 'right' | 'center'; loud?: boolean; tag?: string; border?: string; size?: number };
/** A pill holding one line made of runs. Returns its box. */
export function pill(cx: Cx, runs: { s: string; font: string; gap: number; alpha?: number }[], o: PillOpts) {
  const { ctx } = cx;
  const widths = runs.map((r) => {
    ctx.font = r.font;
    return ctx.measureText(r.s).width;
  });
  const inner = widths.reduce((a, b) => a + b, 0) + runs.reduce((a, _r, i) => a + (i ? runs[i - 1].gap : 0), 0);
  const w = Math.round(inner + o.h);
  const x = o.anchor === 'right' ? o.x - w : o.anchor === 'center' ? o.x - w / 2 : o.x;
  ctx.save();
  rrect(ctx, x, o.y, w, o.h, o.h / 2);
  if (o.bg !== 'transparent') {
    ctx.fillStyle = o.bg;
    ctx.fill();
  }
  if (o.border) {
    ctx.strokeStyle = o.border;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
  addMark(cx, { kind: 'opaque', x, y: o.y, w, h: o.h, loud: o.loud, tag: o.tag ?? 'pill' });
  let cur = x + o.h / 2;
  // one baseline for the whole line: the biggest run (the number) sits centred, the ₹ and the unit share its baseline
  let big = 0;
  runs.forEach((r, i) => {
    ctx.font = r.font;
    if (widths[i] > widths[big]) big = i;
  });
  ctx.font = runs[big].font;
  const mb = ctx.measureText(runs[big].s);
  const base = o.y + o.h / 2 + (mb.actualBoundingBoxAscent - mb.actualBoundingBoxDescent) / 2;
  runs.forEach((r, i) => {
    ctx.font = r.font;
    ctx.fillStyle = o.col;
    ctx.globalAlpha = r.alpha ?? 1;
    const m = ctx.measureText(r.s);
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(r.s, cur, base);
    ctx.globalAlpha = 1;
    addMark(cx, { kind: 'text', x: cur, y: base - m.actualBoundingBoxAscent, w: widths[i], h: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, text: r.s, px: parseFloat(/([\d.]+)px/.exec(r.font)?.[1] ?? '0'), pill: true, tag: o.tag });
    cur += widths[i] + r.gap;
  });
  return { x, y: o.y, w, h: o.h };
}

export function pricePill(cx: Cx, price: string, o: Omit<PillOpts, 'bg' | 'col'> & { bg?: string; col?: string }) {
  const p = parsePrice(price);
  if (!p) return null;
  const size = o.size ?? Math.round(o.h * 0.52);
  const parts = priceParts(p, size);
  const runs = parts.map((r, i) => ({ s: r.s, font: r.font, gap: r.gap, alpha: i === parts.length - 1 && parts.length > 2 ? 0.85 : 1 }));
  return pill(cx, runs, { ...o, bg: o.bg ?? cx.th.acc, col: o.col ?? onAcc(cx.th), tag: o.tag ?? 'price' });
}

/** How wide `pricePill` will be at height `h` (0 = no price), so a name beside it can stop before it. */
export function priceWidth(cx: Cx, price: string, h: number): number {
  const p = parsePrice(price);
  if (!p) return 0;
  const { ctx } = cx;
  ctx.save();
  const w = priceParts(p, Math.round(h * 0.52)).reduce((sum, r, i, all) => {
    ctx.font = r.font;
    return sum + ctx.measureText(r.s).width + (i ? all[i - 1].gap : 0);
  }, h);
  ctx.restore();
  return Math.round(w);
}

/**
 * The kit's name set as a wordmark, with the shop's signature mark before it (R1 has no logo upload: the mark is the day-1 logo, Design DA M5). The name is
 * shrunk to fit `maxW` minus the mark. `size` is the mark's height, as in the mockup (tpl.js wordmark).
 */
export function wordmark(cx: Cx, x: number, top: number, size: number, col: string, o: { maxW?: number; align?: 'left' | 'center'; pill?: boolean; /** Exact font size (the header row's shared fit decided it). */ px?: number } = {}) {
  const name = cx.c.kit.name;
  // no shop (never made, or deleted): no wordmark and no signature mark, nothing invented
  if (!name.trim()) return null;
  const hi = isHi(name);
  let px = o.px ?? (hi ? size * 1.05 : size * 1.15);
  const { ctx } = cx;
  const gap = signatureGap(size);
  const lw = size + gap;
  const maxW = o.px ? Infinity : (o.maxW ?? 560) - lw;
  ctx.font = face('disp', px, hi);
  while (px > 26 && ctx.measureText(name).width > maxW) {
    px -= 2;
    ctx.font = face('disp', px, hi);
  }
  const w = ctx.measureText(name).width;
  const lh = LEAD.disp(hi) * px;
  const left = o.align === 'center' ? x - (w + lw) / 2 : x;
  if (o.pill) {
    const padL = 16;
    const padR = 22;
    const bh = Math.max(lh, size) + 20;
    ctx.save();
    rrect(ctx, left - padL, top - 10, w + lw + padL + padR, bh, 40);
    ctx.fillStyle = 'rgba(27,23,20,.62)';
    ctx.fill();
    ctx.restore();
    addMark(cx, { kind: 'opaque', x: left - padL, y: top - 10, w: w + lw + padL + padR, h: bh, tag: 'wordmark pill' });
  }
  // the mark, centred on the name's line
  const lg = drawSignature(ctx, cx.c.kit, left, top + (lh - size) / 2, size, col);
  addMark(cx, signatureMark(lg, !!o.pill));
  return txt(cx, name, left + lw, top, { role: 'disp', size: px, col, hi, pill: o.pill, tag: 'wordmark' });
}

/** Status button: "Order on WhatsApp <number>", only once the shop gave a number (X2: never an invented way to order). */
export function statusCta(cx: Cx, y: number) {
  const wa = cx.c.kit.wa?.number?.trim();
  if (!wa) return null;
  const lab = cx.T.orderOn;
  const hi = cx.hi;
  const runs = [
    { s: lab, font: face('body', 36, hi, 600), gap: 16 },
    { s: wa, font: face('num', 36, false, 500), gap: 0 },
  ];
  return pill(cx, runs, { x: 540, y, h: 88, bg: cx.th.acc, col: onAcc(cx.th), anchor: 'center', tag: 'cta' });
}

/* ------------------------------------------------------------------ frames */

/** Draw a frame for a post-px box (the mockup's R). Marks go to the checker; returns the frame result. */
export function frame(cx: Cx, id: FrameId, R: { x: number; y: number; w: number; h: number }, size: Size, o: Partial<Parameters<typeof drawFrame>[3]> = {}) {
  const { ctx } = cx;
  ctx.save();
  ctx.scale(PX, PX);
  const res = drawFrame(ctx, id, { x: R.x / PX, y: R.y / PX, w: R.w / PX, h: R.h / PX }, { size, theme: cx.th, photo: cx.photo, sharp: cx.sharp, ...o });
  ctx.restore();
  markAll(res.marks, cx.ox, 0);
  return res;
}

/** The month in India's calendar (datecopy: honours the QA clock), in the post's script. */
export const monthName = (hi: boolean) => (hi ? dateCopy().monthHi : dateCopy().monthName);
/** The same, as a word: "December" (the Words hint shows what the post shows, set in capitals there). */
export const monthTitle = (hi: boolean) => (hi ? dateCopy().monthHi : dateCopy().monthName[0] + dateCopy().monthName.slice(1).toLowerCase());

/** Preview-only: a dashed "add" pill where a fact is missing (X2: the saved post collapses it). Draws and logs nothing in an export (`c.preview` false). */
export function addPill(cx: Cx, label: string, x: number, y: number, h: number, anchor: 'left' | 'right' | 'center' = 'left') {
  if (!cx.c.preview) return;
  const { ctx } = cx;
  const font = face('body', 28, isHi(label), 600);
  ctx.font = font;
  const tw = ctx.measureText('+ ' + label).width;
  const w = Math.round(tw + h);
  const left = anchor === 'right' ? x - w : anchor === 'center' ? x - w / 2 : x;
  ctx.save();
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = ink2(cx.th);
  rrect(ctx, left, y, w, h, h / 2);
  ctx.stroke();
  ctx.restore();
  ctx.fillStyle = ink2(cx.th);
  ctx.textBaseline = 'middle';
  ctx.fillText('+ ' + label, left + h / 2, y + h / 2 + 1);
}

/** Preview-only chip: the frame asked for was swapped for the shop's own because the photo is soft. */
export function sharperChip(cx: Cx, x: number, y: number) {
  if (!cx.c.preview) return;
  pill(cx, [{ s: LOOK_STR[cx.hi ? 'hi' : 'en'].framedSharper, font: face('body', 26, cx.hi, 600), gap: 0 }], { x, y, h: 52, bg: 'rgba(27,23,20,.78)', col: PAPER, tag: 'sharper chip' });
}
