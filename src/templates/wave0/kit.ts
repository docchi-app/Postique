/*
 * Wave 0 design kit: the few pieces the wave-0 templates share, so each one keeps the design bar the same way.
 *
 * Units: one carousel slide is 360 × 450 design units (saved at 3×, 1080 × 1350). Every position and gap is a
 * multiple of G = 8 units (24 px saved), so the layout sits on an 8-pt grid. Side margin M = 24 units: it clears the
 * 3:4 profile-grid crop of a 4:5 post (about 11 units each side) and keeps text off the carousel seams.
 */
import { cover, ellipsize, fitFont, photoIn, wrap } from '../../engine/draw';
import { isWrapped, MAX_LINES, multi, typedLines } from '../../engine/lines';
import { photoShape } from '../../engine/luma';
import type { Img } from '../../engine/types';
import { isDevanagari, lineScale, measure, paintText, type PaintOpts } from '../../engine/text';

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
/** How many times the fit code ran: a template that never bumps it does not report shrinking (the editor then shows no Fits / Shrinking). */
export const fitRuns = { n: 0 };

/** One line at `size`, shrunk (to no less than `min`) only if it does not fit `maxW`. Sets ctx.font; returns the size. */
export function fit(ctx: CanvasRenderingContext2D, make: (s: number) => string, text: string, maxW: number, size: number, min: number, tag: string) {
  fitRuns.n++;
  const s = fitFont(ctx, make, text, maxW, size, min);
  if (s < size) shrinkLog.push(`${tag}: ${size}→${s}`);
  return s;
}

export type Lines = { lines: string[]; size: number; lead: number; /** The words hold a typed line break. */ typed?: boolean };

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
  fitRuns.n++;
  // Typed lines raise the cap (never past 3), and are never cut with "…": the letters shrink instead.
  const typed = typedLines(text);
  if (typed > 1) maxLines = Math.max(maxLines, typed);
  let s = size;
  for (;;) {
    ctx.font = make(s);
    const lines = wrap(ctx, text, maxW);
    const widest = Math.max(0, ...lines.map((l) => ctx.measureText(l).width));
    // words with a wrap width get their size from outside (engine/placed.ts)
    const ok = isWrapped(text) || (lines.length <= maxLines && widest <= maxW);
    if (!ok && typed > 1 && s - 2 < min) {
      if (maxLines < MAX_LINES) {
        maxLines = MAX_LINES;
        s = size;
        continue;
      }
      if (s > 8) min = Math.max(8, s - 2);
    }
    if (ok || s - 2 < min) {
      if (s < size) shrinkLog.push(`${tag}: ${size}→${s}`);
      let out = ok ? balance(ctx, text, maxW, lines) : lines;
      if (!ok) {
        out = lines.slice(0, maxLines);
        // Words were dropped (more lines than allowed): the last kept line ends with "…" even if it fits on its own.
        const last = out[out.length - 1];
        out[out.length - 1] = lines.length > maxLines && !last.endsWith('…') ? ellipsize(ctx, last.trimEnd() + ' …', maxW).replace(/ …$/, '…') : ellipsize(ctx, last, maxW);
      }
      return { lines: out, size: s, lead: s * lead * lineScale(text), ...(typed > 1 ? { typed: true } : {}) };
    }
    s -= 2;
  }
}

/**
 * Evens out wrapped lines: the narrowest width that still gives the same number of lines, so a headline never ends
 * on one lonely word ("no hook on slide / 1" becomes "no hook on / slide 1").
 */
function balance(ctx: CanvasRenderingContext2D, text: string, maxW: number, lines: string[]) {
  if (lines.length < 2 || text.includes('\n') || isWrapped(text)) return lines;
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

/**
 * Paints wrapped lines from a first baseline. Returns the baseline of the last line. Lines of typed words are placed as
 * one block (engine/lines.ts), so an extra line never lands on the words around it; `up` says the last line is the one
 * the template anchored.
 */
export function paintLines(ctx: CanvasRenderingContext2D, l: Lines, x: number, y: number, o: PaintOpts = {}, up = false) {
  if (l.typed && l.lines.length > 1) multi(ctx, l.lines.join('\n'), x, y, ctx.textAlign, (s) => measure(ctx, s), (line, ly) => paintText(ctx, line, x, ly, o), { lead: l.lead, up });
  else l.lines.forEach((line, i) => paintText(ctx, line, x, y + i * l.lead, o));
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

/** WCAG contrast ratio of two #RRGGBB colours (1…21). */
export function contrast(a: string, b: string) {
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** `fg` laid over `bg` at `alpha`, as a solid #RRGGBB. */
export function blend(fg: string, bg: string, alpha: number) {
  const f = parseInt(fg.slice(1, 7), 16);
  const b = parseInt(bg.slice(1, 7), 16);
  const ch = (s: number) => Math.round(((f >> s) & 255) * alpha + ((b >> s) & 255) * (1 - alpha));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/** Whichever of two inks reads better on `bg` (the one with more contrast). */
export const onColour = (bg: string, dark: string, light: string) => (contrast(bg, dark) >= contrast(bg, light) ? dark : light);

/**
 * `fg` at `alpha` over `bg` as an rgba() string, with the alpha raised (in steps of 0.05) until the blended colour has at
 * least `min` contrast against `bg`. A designed soft grey keeps its look on the colours it was designed for and gets
 * firmer on the ones it would have faded into (a dark accent, a very light one).
 */
export function soften(fg: string, bg: string, alpha: number, min = 4.5) {
  let a = alpha;
  while (a < 1 && contrast(blend(fg, bg, a), bg) < min) a = Math.min(1, a + 0.05);
  const n = parseInt(fg.slice(1, 7), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${+a.toFixed(2)})`;
}

/**
 * An accent used as a colour of its own (big type, a swipe, a star) on `bg`. As picked when it has `min` contrast
 * with the ground; otherwise nudged lighter or darker (never past white or black) until it does, keeping its hue.
 */
export function accentOn(accent: string, bg: string, min = 3) {
  if (contrast(accent, bg) >= min) return accent;
  const dir = lum(bg) < 0.4 ? 1 : -1;
  for (let k = 1; k <= 10; k++) {
    const c = shade(accent, dir * k * 0.1);
    if (contrast(c, bg) >= min) return c;
  }
  return dir > 0 ? '#FFFFFF' : '#000000';
}

/**
 * A photo cropped to a circle (an avatar, a CD): `cover()` inside a circular clip, with the circle's bounding square as the
 * box (so taps and the empty "+" spot line up with it) and the corners of that square marked as not part of the photo.
 */
export function circlePhoto(ctx: CanvasRenderingContext2D, img: Img | undefined, cx: number, cy: number, r: number, clipR = r, zoom = 1, fy = 0.4) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, clipR, 0, TAU);
  ctx.clip();
  photoShape('round');
  cover(ctx, img, cx - r, cy - r, r * 2, r * 2, zoom, fy);
  photoShape('rect');
  ctx.restore();
}

/**
 * Is slide `i` of a strip (x = i × SW) close enough to the canvas to matter? The preview and the saved slide images draw one
 * slide at a time, but a template's draw() runs for the whole strip, so each slide's drawing is skipped when it is far off the
 * canvas (a margin of `pad` units keeps shadows, tape over the seams and rotated prints that reach into the next slide).
 */
export function onScreen(ctx: CanvasRenderingContext2D, i: number, pad = 48) {
  const m = ctx.getTransform();
  const a = m.a * (i * SW - pad) + m.e;
  const b = m.a * ((i + 1) * SW + pad) + m.e;
  return b > 0 && a < ctx.canvas.width;
}

const shadowSprites = new Map<string, HTMLCanvasElement>();
/** A custom shadow shape (an arch, a window): traces its outline into the box (x, y, w, h) without filling it. Same function = same sprite. */
export type ShadowTrace = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => void;
const traceIds = new WeakMap<ShadowTrace, number>();
let traceCount = 0;

/**
 * The soft shadow of a rectangle, rounded rectangle or circle at (x, y, w, h), blitted from a sprite that is blurred once and
 * reused, instead of asking the canvas to blur on every frame (the expensive part of a `shadowBlur`). Paint the shape itself
 * after it. `blur` and `dy` are in device pixels, exactly as `shadowBlur` / `shadowOffsetY` take them (they do not scale with
 * the canvas), so at every size the shadow is the one the plain properties would have drawn. The sprite is made for the current
 * scale and rotation (a tilted print or note gets its own, tilted once) and is placed on whole device pixels with no
 * resampling, which is what makes it cheap; the offset stays straight down on the screen, as a real shadow's does.
 * Draws through the current alpha, like a real shadow.
 */
export function softShadow(
  ctx: CanvasRenderingContext2D,
  shape: 'rect' | 'rrect' | 'circle' | ShadowTrace,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  blur: number,
  dy: number,
  color: string,
) {
  const m = ctx.getTransform();
  const S = Math.round(Math.hypot(m.a, m.b) * 100) / 100 || 1;
  const fn = typeof shape === 'function' ? shape : undefined;
  if (fn && !traceIds.has(fn)) traceIds.set(fn, ++traceCount);
  const rot = shape === 'circle' ? 0 : Math.round(Math.atan2(m.b, m.a) * 1000) / 1000;
  const key = [fn ? 'fn' + traceIds.get(fn) : shape, w, h, radius, blur, dy, color, S, rot].join('|');
  const padPx = Math.ceil(blur * 1.6 + Math.abs(dy)) + 2;
  const c = Math.abs(Math.cos(rot));
  const sn = Math.abs(Math.sin(rot));
  const wPx = Math.ceil((w * c + h * sn) * S) + padPx * 2;
  const hPx = Math.ceil((w * sn + h * c) * S) + padPx * 2;
  let sp = shadowSprites.get(key);
  if (!sp) {
    if (shadowSprites.size > 48) shadowSprites.clear();
    sp = document.createElement('canvas');
    sp.width = wPx;
    sp.height = hPx;
    const g = sp.getContext('2d')!;
    // The shape is drawn far to the left, off the sprite, and only its shadow (pushed back by shadowOffsetX) lands on it.
    const away = wPx + 16;
    g.shadowColor = color;
    g.shadowBlur = blur;
    g.shadowOffsetX = away;
    g.shadowOffsetY = dy;
    g.fillStyle = '#000';
    g.translate(wPx / 2 - away, hPx / 2);
    g.rotate(rot);
    g.scale(S, S);
    g.beginPath();
    if (fn) fn(g, -w / 2, -h / 2, w, h);
    else if (shape === 'circle') g.arc(0, 0, w / 2, 0, TAU);
    else if (shape === 'rrect') g.roundRect(-w / 2, -h / 2, w, h, radius);
    else g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    shadowSprites.set(key, sp);
  }
  // The shape's centre on the canvas, in device pixels; the sprite goes there with its own centre.
  const cx = x + w / 2;
  const cy = y + h / 2;
  const dxp = Math.round(m.a * cx + m.c * cy + m.e - wPx / 2);
  const dyp = Math.round(m.b * cx + m.d * cy + m.f - hPx / 2);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(sp, dxp, dyp);
  ctx.restore();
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
  softShadow(ctx, 'rect', -p.w / 2, -p.h / 2, p.w, p.h, 0, 14, 6, p.shadow ?? 'rgba(40,30,10,0.26)');
  ctx.fillStyle = p.paper ?? '#FFFFFF';
  ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
  const iw = p.w - b * 2;
  const ih = p.h - b - bb;
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.rect(-p.w / 2 + b, -p.h / 2 + b, iw, ih)), -p.w / 2 + b, -p.h / 2 + b, iw, ih);
  after?.(p.w, p.h);
  ctx.restore();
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
