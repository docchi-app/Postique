import { multi, notePhoto, fillLines, isWrapped, typedLines } from './lines';
import type { Img } from './types';
import { fitted, ladder, resize } from './resize';
import { noteCover, noteMovable } from './luma';
import { cropFor, joinCrop } from './crop';
import type { Near } from './design/place';
import { noteSize, probe } from './probe';
import { drawPlaceholder } from './placeholder';
import { graphemes, isDevanagari, lineScale, words } from './text';
import { packActive } from './typestyle';
import { fontPx, logText, textLog } from './textlog';
import { intercept, moving } from './moved';
import { f as roleFont, HAND } from '../templates/fonts';

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const v = clamp(x);
  return 1 + c3 * Math.pow(v - 1, 3) + c1 * Math.pow(v - 1, 2);
};
/** Eased progress of an animation that starts at `start` seconds and lasts `dur`. */
export const prog = (t: number, start: number, dur: number, ease = easeOut) => ease((t - start) / dur);

export function rrect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
) {
  const [tl, tr, br, bl] = typeof r === 'number' ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
  ctx.lineTo(x + bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - bl);
  ctx.lineTo(x, y + tl);
  ctx.quadraticCurveTo(x, y, x + tl, y);
  ctx.closePath();
}

/** Draws a picture so it fills the box, cropping the overflow (like CSS object-fit: cover). */
export function cover(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  fy = 0.4,
  fx = 0.5,
  /** For photos that run across a join: the zoom once the photo has settled, the x that faces stay left of, and how much of the box's edge is hidden (torn paper). `near`: a design's photo, with what lies round it. `placed`: told the picture and where it was drawn. */
  own?: { rest?: number; to?: number; inset?: number; near?: Near; placed?: (el: CanvasImageSource, x: number, y: number, w: number, h: number) => void },
) {
  if (!img) {
    ctx.fillStyle = '#2A2A2E';
    ctx.fillRect(x, y, w, h);
    return;
  }
  if (img.ph) {
    noteCover(img, ctx.getTransform(), x, y, w, h);
    drawPlaceholder(ctx, x, y, w, h);
    return;
  }
  let s = Math.max(w / img.w, h / img.h) * (img.pan ? Math.max(zoom * img.pan.z, Math.min(1, zoom)) : zoom);
  // Pixels the photo really covers on this canvas, rotation and zoom included.
  const m = ctx.getTransform();
  const r = (own?.rest ?? zoom) / zoom;
  const jc = joinCrop(ctx, img, m, x, y, w, h, img.w * s * r, img.h * s * r, fy, fx, own?.to, own?.inset, own?.near);
  if (jc) s *= jc.z;
  const dw = img.w * s;
  const dh = img.h * s;
  if (probe.on) {
    noteSize(img, m, dw, dh, h);
    notePhoto(m, x, y, w, h);
    return;
  }
  const scale = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d));
  const pic = fitted(img, Math.max(dw, dh) * scale * (jc ? jc.size / jc.z : 1));
  // A dry run that only learns which sizes are wanted (see ladder.ts) draws nothing.
  if (ladder.rec) return;
  // Where the visible window sits on the photo: the template's own spot, moved only to keep faces in frame.
  let dx: number;
  let dy: number;
  if (jc) {
    dx = x + clamp(w / 2 - jc.cx * dw, w - dw, 0);
    dy = y + clamp(h / 2 - jc.cy * dh, h - dh, 0);
  } else {
    const c = cropFor(img, dw, dh, w, h, fy, fx, own?.near?.top);
    dx = x + (w - dw) * c.fx;
    dy = y + (h - dh) * c.fy;
  }
  noteCover(img, m, dx, dy, dw, dh, x, y, w, h);
  noteMovable(jc?.z, own?.near?.at);
  ctx.drawImage(pic.el, dx, dy, dw, dh);
  own?.placed?.(pic.el, dx, dy, dw, dh);
}

/** Draws a picture clipped to a path. */
export function photoIn(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  path: () => void,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
) {
  ctx.save();
  path();
  ctx.clip();
  cover(ctx, img, x, y, w, h, zoom);
  ctx.restore();
}

export function font(ctx: CanvasRenderingContext2D, spec: string) {
  ctx.font = spec;
}

/** Splits text into lines that fit `maxW`. Honours line breaks the user typed. */
export function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  if (isWrapped(text)) return text.split('\n');
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const words = para.split(' ');
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        out.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    out.push(line);
  }
  return out;
}

/** Cuts text with an ellipsis so it fits `maxW` (`extra` is letter spacing per character). */
export function ellipsize(ctx: CanvasRenderingContext2D, text: string, maxW: number, extra = 0) {
  const fits = (s: string) => ctx.measureText(s).width + s.length * extra <= maxW;
  if (fits(text) || isWrapped(text)) return text;
  if (isDevanagari(text)) {
    // Cut between letter clusters, never inside one, so no matra is left hanging.
    const g = graphemes(text);
    let n = g.length;
    while (n > 1 && !fits(g.slice(0, n).join('').trimEnd() + '…')) n--;
    return g.slice(0, n).join('').trimEnd() + '…';
  }
  let s = text;
  while (s.length > 1 && !fits(s.trimEnd() + '…')) s = s.slice(0, -1);
  return s.trimEnd() + '…';
}

/** Writes wrapped text and returns the height used. */
export function textBlock(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
  lineH: number,
  align: CanvasTextAlign = 'left',
) {
  const lines = wrap(ctx, text, maxW);
  // Hindi lines need more air for the marks above and below.
  const lh = lineH * lineScale(text);
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lh));
  ctx.textAlign = 'left';
  return lines.length * lh;
}

/** Shrinks the font size until one line fits, sets it on ctx, and returns the size. */
export function fitFont(
  ctx: CanvasRenderingContext2D,
  make: (size: number) => string,
  text: string,
  maxW: number,
  size: number,
  min = 10,
) {
  let s = size;
  ctx.font = make(s);
  // A type style with wider letters may need to go below the size a template was drawn for.
  const floor = packActive() ? Math.max(6, min * 0.5) : min;
  // typed lines: the widest one has to fit
  const lines = text.includes('\n') ? text.split('\n') : null;
  while (s > floor && (lines ? Math.max(...lines.map((l) => ctx.measureText(l).width)) : ctx.measureText(text).width) > maxW) {
    s -= 2;
    ctx.font = make(s);
  }
  return s;
}

/**
 * Letter-spaced single line (canvas letterSpacing is not everywhere yet). Hindi is never pulled
 * apart: with Devanagari the spacing goes between whole words, not letters.
 */
export function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number, align: 'left' | 'right' | 'center' = 'left'): number {
  if (text.includes('\n')) {
    const width = (l: string) => {
      const parts = isDevanagari(l) ? words(l).map((w) => w.trimEnd()) : graphemes(l);
      const gap = isDevanagari(l) ? ctx.measureText(' ').width : 0;
      return parts.reduce((a, c) => a + ctx.measureText(c).width, 0) + (spacing + gap) * (parts.length - 1);
    };
    return multi(ctx, text, x, y, align, width, (l, ly) => spaced(ctx, l, x, ly, spacing, align));
  }
  const dev = isDevanagari(text);
  const chars = dev ? words(text).map((w) => w.trimEnd()) : graphemes(text);
  const gap = dev ? ctx.measureText(' ').width : 0;
  const ws = chars.map((c) => ctx.measureText(c).width);
  const total = ws.reduce((a, b) => a + b, 0) + (spacing + gap) * (chars.length - 1);
  let cx = align === 'left' ? x : align === 'right' ? x - total : x - total / 2;
  if (moving(ctx)) {
    intercept(ctx, text, cx, y, total, () => void spaced(ctx, text, x, y, spacing, align));
    ctx.textAlign = 'left';
    return total;
  }
  // A dry run (safe-zone check) writes down the whole line once, not every letter.
  if (textLog.on) {
    logText(ctx, text, cx, y, total, fontPx(ctx.font), dev, false, align);
    ctx.textAlign = 'left';
    return total;
  }
  ctx.textAlign = 'left';
  chars.forEach((c, i) => {
    ctx.fillText(c, cx, y);
    cx += ws[i] + spacing + gap;
  });
  return total;
}

export function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r);
  ctx.closePath();
}

export function barcode(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed = 7) {
  let cx = x;
  let n = seed;
  while (cx < x + w) {
    n = (n * 9301 + 49297) % 233280;
    const bw = 1 + (n % 3);
    if (n % 5 !== 0) ctx.fillRect(cx, y, bw, h);
    cx += bw + 1 + ((n >> 3) % 2);
  }
}

let grainCanvas: HTMLCanvasElement | null = null;
/** Film grain over the whole frame. */
export function grain(ctx: CanvasRenderingContext2D, alpha: number, w = 360, h = 640) {
  if (!grainCanvas) {
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = grainCanvas.height = 256;
    const g = grainCanvas.getContext('2d')!;
    const d = g.createImageData(256, 256);
    // seeded, so a post is the same bytes every time the app is opened (not only within one session)
    let seed = 12345;
    for (let i = 0; i < d.data.length; i += 4) {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      const v = (seed / 4294967296) * 255;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
      d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  }
  ctx.save();
  // Soft-light at a low strength adds texture without washing out the blacks.
  ctx.globalAlpha = alpha * 0.45;
  ctx.globalCompositeOperation = 'soft-light';
  const pat = ctx.createPattern(grainCanvas, 'repeat');
  if (pat) {
    // Grain stays fine-grained whatever the canvas scale.
    const m = ctx.getTransform();
    pat.setTransform(new DOMMatrix([1 / m.a, 0, 0, 1 / m.d, 0, 0]));
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

export function watermark(ctx: CanvasRenderingContext2D, dark: boolean, w = 360, h = 640) {
  ctx.save();
  ctx.font = '600 9px Geist, system-ui, sans-serif';
  ctx.fillStyle = dark ? 'rgba(20,20,20,0.55)' : 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'right';
  ctx.fillText('Made with Postique', w - 8, h - 8);
  ctx.restore();
}

/** Repeatable pseudo-random number in 0..1 for a given seed. */
export function rand(seed: number) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export const easeInOut = (x: number) => {
  const v = clamp(x);
  return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
};

const softCache = new WeakMap<object, Img>();
/** A blurred copy: drawn tiny and stretched back up. Cheap, and works in every browser. */
export function soft(img: Img | undefined): Img | undefined {
  if (!img) return img;
  const hit = softCache.get(img.el as object);
  if (hit) return hit;
  const s = 28 / Math.max(img.w, img.h);
  const c = document.createElement('canvas');
  c.width = Math.max(2, Math.round(img.w * s));
  c.height = Math.max(2, Math.round(img.h * s));
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  // halved first, so the preview's copy and the full-size photo give the same soft picture (and the same letter colour over it)
  const el = img.el as { width?: number; height?: number };
  g.drawImage(resize(img.el, el.width || img.w, el.height || img.h, 112).el, 0, 0, c.width, c.height);
  const out = { el: c, w: img.w, h: img.h };
  softCache.set(img.el as object, out);
  return out;
}

const chanCache = new WeakMap<object, Img[]>();
/** Red, green and blue parts of a picture. Added back together they make the original. */
export function channels(img: Img): Img[] {
  const hit = chanCache.get(img.el as object);
  if (hit) return hit;
  const s = Math.min(1, 900 / Math.max(img.w, img.h));
  const out = ['#ff0000', '#00ff00', '#0000ff'].map((col) => {
    const c = document.createElement('canvas');
    c.width = Math.round(img.w * s);
    c.height = Math.round(img.h * s);
    const g = c.getContext('2d')!;
    g.drawImage(img.el, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = col;
    g.fillRect(0, 0, c.width, c.height);
    return { el: c, w: img.w, h: img.h };
  });
  chanCache.set(img.el as object, out);
  return out;
}

const palCache = new WeakMap<object, string[]>();
/** Forgets the blurred, split and palette copies of a picture whose pixels changed. */
export function forgetDerived(el: object) {
  softCache.delete(el);
  chanCache.delete(el);
  palCache.delete(el);
}
/** Four colours taken from a picture, from dark to light. */
export function palette(img: Img | undefined): string[] {
  if (!img) return ['#333', '#666', '#999', '#ccc'];
  const hit = palCache.get(img.el as object);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = c.height = 12;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.drawImage(img.el, 0, 0, 12, 12);
  const d = g.getImageData(0, 0, 12, 12).data;
  const px: [number, number, number][] = [];
  for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
  px.sort((a, b) => a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11 - (b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11));
  const out = [0.12, 0.38, 0.62, 0.88].map((q) => {
    const chunk = px.slice(Math.floor(px.length * (q - 0.1)), Math.floor(px.length * (q + 0.1)));
    const avg = [0, 1, 2].map((k) => Math.round(chunk.reduce((a, p) => a + p[k], 0) / chunk.length));
    return '#' + avg.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
  });
  palCache.set(img.el as object, out);
  return out;
}

/** Film sprocket holes along a strip. */
export function sprockets(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, offset = 0, color = '#F2EEE6') {
  ctx.fillStyle = color;
  const step = 18;
  for (let x = x0 - (offset % step); x < x1; x += step) {
    rrect(ctx, x + 4, y, 10, 7, 1.5);
    ctx.fill();
  }
}

export function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y - s * 0.1, x - s * 0.5, y + s * 0.25);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.55, x, y + s * 0.75, x, y + s * 0.9);
  ctx.bezierCurveTo(x, y + s * 0.75, x + s * 0.5, y + s * 0.55, x + s * 0.5, y + s * 0.25);
  ctx.bezierCurveTo(x + s * 0.5, y - s * 0.1, x, y, x, y + s * 0.3);
  ctx.closePath();
}

/** A strip of washi tape. */
export function tape(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, rot: number, color = 'rgba(240,226,180,0.8)') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -8);
  for (let i = 0; i <= 4; i++) ctx.lineTo(-w / 2 + (w * i) / 4, -8 + (i % 2) * 1.5);
  ctx.lineTo(w / 2, 8);
  for (let i = 4; i >= 0; i--) ctx.lineTo(-w / 2 + (w * i) / 4, 8 - (i % 2) * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

type PrintOpts = {
  /** White border; the bottom is deeper, like an instant photo. */
  border?: number;
  bottom?: number;
  caption?: string;
  captionFont?: string;
  tapeColor?: string | null;
  zoom?: number;
};

/**
 * A printed photo with a white border and a soft shadow, centred on (cx, cy).
 * Used for polaroids, prints and scrapbook pieces.
 */
export function print(
  ctx: CanvasRenderingContext2D,
  img: Img | undefined,
  cx: number,
  cy: number,
  w: number,
  h: number,
  rot: number,
  o: PrintOpts = {},
) {
  const b = o.border ?? 7;
  const bottom = o.bottom ?? b;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.shadowColor = 'rgba(0,0,0,0.22)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.shadowColor = 'transparent';
  const pw = w - b * 2;
  const ph = h - b - bottom;
  photoIn(ctx, img, () => (ctx.beginPath(), ctx.rect(-w / 2 + b, -h / 2 + b, pw, ph)), -w / 2 + b, -h / 2 + b, pw, ph, o.zoom ?? 1);
  if (o.caption) {
    ctx.fillStyle = '#222';
    ctx.textAlign = 'center';
    // typed lines that would not fit on the card's foot get smaller letters and sit lower, so they stay on the card
    const n = typedLines(o.caption);
    const one = Math.min(22, bottom * 0.7);
    const tight = n > 1 && n * one * 1.14 > bottom * 1.15;
    const size = tight ? bottom / (n * (isDevanagari(o.caption) ? 1.6 : 1.3)) : one;
    fitFont(ctx, (s) => (o.captionFont ? o.captionFont.replace('{s}', String(s)) : roleFont(700, s, HAND)), o.caption, w - 14, size, Math.min(10, size));
    fillLines(ctx, o.caption, 0, h / 2 - bottom * (tight ? 0.14 : 0.32), { up: true });
    ctx.textAlign = 'left';
  }
  if (o.tapeColor !== null) tape(ctx, 0, -h / 2, Math.min(64, w * 0.4), -0.08, o.tapeColor);
  ctx.restore();
}

/** Hand-drawn style squiggle arrow from (x1, y1) to (x2, y2). */
export function doodleArrow(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, p = 1) {
  const mx = (x1 + x2) / 2 + (y2 - y1) * 0.3;
  const my = (y1 + y2) / 2 - (x2 - x1) * 0.3;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  const steps = Math.max(2, Math.round(24 * clamp(p)));
  ctx.moveTo(x1, y1);
  let ex = x1;
  let ey = y1;
  let px = x1;
  let py = y1;
  for (let i = 1; i <= steps; i++) {
    const t = (i / 24) * 1;
    px = ex;
    py = ey;
    ex = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * mx + t * t * x2;
    ey = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * my + t * t * y2;
    ctx.lineTo(ex, ey);
  }
  ctx.stroke();
  if (p >= 1) {
    const a = Math.atan2(ey - py, ex - px);
    ctx.beginPath();
    ctx.moveTo(ex - Math.cos(a - 0.5) * 9, ey - Math.sin(a - 0.5) * 9);
    ctx.lineTo(ex, ey);
    ctx.lineTo(ex - Math.cos(a + 0.5) * 9, ey - Math.sin(a + 0.5) * 9);
    ctx.stroke();
  }
  ctx.restore();
}

/** A loose hand-drawn underline. */
export function scribble(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, color: string, p = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  const n = 20;
  for (let i = 1; i <= Math.round(n * clamp(p)); i++) ctx.lineTo(x + (w * i) / n, y + Math.sin(i * 1.3) * 2.2);
  ctx.stroke();
  ctx.restore();
}
