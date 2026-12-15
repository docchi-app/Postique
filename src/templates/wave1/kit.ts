/*
 * Wave 1 design kit (copied from the approved wave-0 kit, design/wave0; merge with src/templates/wave0/kit.ts once
 * feat/wave0 lands): the few pieces the wave-0 and wave-1 templates share, so each one keeps the design bar the same way.
 *
 * Units: one carousel slide is 360 × 450 design units (saved at 3×, 1080 × 1350). Every position and gap is a
 * multiple of G = 8 units (24 px saved), so the layout sits on an 8-pt grid. Side margin M = 24 units: it clears the
 * 3:4 profile-grid crop of a 4:5 post (about 11 units each side) and keeps text off the carousel seams.
 */
import { ellipsize, fitFont, photoIn, rrect, wrap } from '../../engine/draw';
import type { Img } from '../../engine/types';
import { isDevanagari, lineScale, paintText, type PaintOpts } from '../../engine/text';

export const G = 8;
export const M = 24;
export const SW = 360;
export const SH = 450;
export const TAU = Math.PI * 2;

/**
 * Default copy that had to shrink to fit. The design bar says default copy fits at its designed size; QA reads this
 * after drawing the defaults (qa/wave0.mjs) and the list must stay empty. Long user text may still shrink.
 */
export const shrinkLog: string[] = [];

/** One line at `size`, shrunk (to no less than `min`) only if it does not fit `maxW`. Sets ctx.font; returns the size. */
export function fit(ctx: CanvasRenderingContext2D, make: (s: number) => string, text: string, maxW: number, size: number, min: number, tag: string) {
  const s = fitFont(ctx, make, text, maxW, size, min);
  if (s < size) shrinkLog.push(`${tag}: ${size}→${s}`);
  return s;
}

export type Lines = { lines: string[]; size: number; lead: number };

/**
 * Wraps text into at most `maxLines` lines of `maxW`, starting at `size` and stepping down by 2 to `min`. Below `min`
 * the last line is cut with "…" rather than shrinking further. Sets ctx.font. `lead` is the line step for this text
 * (Hindi gets more air for its marks).
 */
export function fitLines(
  ctx: CanvasRenderingContext2D,
  make: (s: number) => string,
  text: string,
  maxW: number,
  maxLines: number,
  size: number,
  min: number,
  lead: number,
  tag: string,
): Lines {
  let s = size;
  for (;;) {
    ctx.font = make(s);
    const lines = wrap(ctx, text, maxW);
    const widest = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
    const ok = lines.length <= maxLines && widest <= maxW;
    if (ok || s - 2 < min) {
      if (s < size) shrinkLog.push(`${tag}: ${size}→${s}`);
      let out = ok ? balance(ctx, text, maxW, lines) : lines;
      if (!ok) {
        out = lines.slice(0, maxLines);
        out[out.length - 1] = ellipsize(ctx, out[out.length - 1], maxW);
      }
      return { lines: out, size: s, lead: s * lead * lineScale(text) };
    }
    s -= 2;
  }
}

/**
 * Evens out wrapped lines: the narrowest width that still gives the same number of lines, so a headline never ends
 * on one lonely word ("no hook on slide / 1" becomes "no hook on / slide 1").
 */
function balance(ctx: CanvasRenderingContext2D, text: string, maxW: number, lines: string[]) {
  if (lines.length < 2 || text.includes('\n')) return lines;
  let lo = maxW * 0.5;
  let hi = maxW;
  let best = lines;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    const l = wrap(ctx, text, mid);
    if (l.length === lines.length && Math.max(...l.map((x) => ctx.measureText(x).width)) <= mid) {
      best = l;
      hi = mid;
    } else lo = mid;
  }
  return best;
}

/** Paints wrapped lines from a first baseline. Returns the baseline of the last line. */
export function paintLines(ctx: CanvasRenderingContext2D, l: Lines, x: number, y: number, o: PaintOpts = {}) {
  l.lines.forEach((line, i) => paintText(ctx, line, x, y + i * l.lead, o));
  return y + (l.lines.length - 1) * l.lead;
}

/** How far the drawn text reaches above its baseline with the current font (real glyphs; Hindi reaches higher). */
export function ascent(ctx: CanvasRenderingContext2D, s: string) {
  const m = ctx.measureText(s || 'H');
  return m.actualBoundingBoxAscent || parseFloat(/([\d.]+)px/.exec(ctx.font)?.[1] ?? '16') * (isDevanagari(s) ? 1.05 : 0.75);
}

/** "02 / 05": the slide counter every wave-0 slide carries, so the post says how long it is. */
export const counter = (i: number, n: number) => `${String(i).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;

/** Fades and lifts whatever `draw` paints, from `start` seconds over `dur`. */
export function rise(ctx: CanvasRenderingContext2D, p: number, lift: number, draw: () => void) {
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha *= Math.min(1, p);
  ctx.translate(0, (1 - p) * lift);
  draw();
  ctx.restore();
}

/** A seeded random stream, so paper fibres and dot jitter look the same every frame. */
export function seeded(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Darkens or lightens a #RRGGBB colour: k < 0 darker, k > 0 lighter (−1…1). */
export function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  const ch = (v: number) => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

/** Relative brightness 0…1 of a #RRGGBB colour (sRGB luminance). */
export function lum(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

/* ── Wave 1 additions ─────────────────────────────────────────────────────────────────────────────────────────── */

/**
 * The slide header every wave-1 slide shares: a label at the left margin and the "02 / 05" counter at the right, both
 * on the 40 baseline. A one-slide post (n = 1) has no counter. `font` is the template's label face.
 */
export function header(ctx: CanvasRenderingContext2D, x: number, label: string, i: number, n: number, col: string, font: string) {
  ctx.fillStyle = col;
  ctx.font = font;
  ctx.textAlign = 'left';
  if (label) ctx.fillText(label, x + M, 40);
  if (n > 1) {
    ctx.textAlign = 'right';
    ctx.fillText(counter(i, n), x + SW - M, 40);
  }
  ctx.textAlign = 'left';
}

export type PrintBox = {
  cx: number;
  cy: number;
  w: number;
  h: number;
  rot: number;
  /** White border (same on every side unless `bottom` is set, as on an instant print). */
  border?: number;
  bottom?: number;
  paper?: string;
  shadow?: string;
};

/**
 * A printed photo, centred on (cx, cy), dropped in with a little bounce from `start` seconds. The border frames any
 * photo (dark, busy, wrong shape) so the print still reads as a print. `after` draws on top in the print's own
 * rotated space (origin at its centre): tape, stickers, numbers.
 */
export function printAt(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  p: PrintBox,
  k: number,
  after?: (w: number, h: number) => void,
) {
  if (k <= 0) return;
  const b = p.border ?? 8;
  const bb = p.bottom ?? b;
  ctx.save();
  ctx.translate(p.cx, p.cy - (1 - k) * 24);
  ctx.rotate(p.rot);
  ctx.globalAlpha *= Math.min(1, k * 1.6);
  ctx.shadowColor = p.shadow ?? 'rgba(40,30,10,0.26)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = p.paper ?? '#FFFFFF';
  ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  ctx.shadowColor = 'transparent';
  const iw = p.w - b * 2;
  const ih = p.h - b - bb;
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.rect(-p.w / 2 + b, -p.h / 2 + b, iw, ih)), -p.w / 2 + b, -p.h / 2 + b, iw, ih);
  after?.(p.w, p.h);
  ctx.restore();
}

/** A rounded pill of colour `bg` with a one-line label centred in it; returns its width. Font is set by the caller. */
export function pill(ctx: CanvasRenderingContext2D, label: string, x: number, y: number, h: number, bg: string, fg: string, padX = 12, align: 'left' | 'center' | 'right' = 'left') {
  const w = ctx.measureText(label).width + padX * 2;
  const left = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w;
  ctx.fillStyle = bg;
  rrect(ctx, left, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  paintText(ctx, label, left + w / 2, y + h / 2 + ascent(ctx, label) / 2 - 0.5, { keep: true });
  ctx.textAlign = 'left';
  return w;
}

/** Widest line of a wrapped block, with the font of that block. */
export function widest(ctx: CanvasRenderingContext2D, l: Lines, font: (s: number) => string) {
  ctx.font = font(l.size);
  return Math.max(0, ...l.lines.map((s) => ctx.measureText(s).width));
}

/** A slide-local fill: the slide at `x` painted `col`. */
export function ground(ctx: CanvasRenderingContext2D, x: number, col: string) {
  ctx.fillStyle = col;
  ctx.fillRect(x, 0, SW, SH);
}

/**
 * Size for a handwritten (Caveat) line: Devanagari falls back to Anek Devanagari, which stands much taller and
 * heavier at the same size, so Hindi starts at 80% to keep the same visual weight and line count.
 */
export const handSize = (text: string, size: number) => (isDevanagari(text) ? Math.round(size * 0.8) : size);
