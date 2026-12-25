/*
 * Text round a circle (the Restock stamp, AC-C3). The mockup uses SVG `textPath`; canvas has no such thing and drawing glyph by glyph would
 * break Devanagari (a matra must stay joined to its letter, the shirorekha must stay one line). So: draw the label STRAIGHT on an offscreen
 * canvas (shaped normally, by the browser), then warp it onto the arc in 1.5 px slices, each slice rotated to the tangent.
 *
 * Like the mockup: the label starts at 9 o'clock and runs clockwise, its baseline on radius `r`, the letters standing outward.
 * Latin: letter-spaced and stretched to fill `fill` px of arc (`textLength` with lengthAdjust=spacing). Devanagari: never spaced; the SIZE scales to fill
 * (at most 1.25×), floor 26 px.
 */
import { PX, type Mark } from '../creator/contract';
import { graphemes, isDevanagari } from './text';

const SLICE = 1.5;
const SS = 2; // supersample of the straight raster

export type RingOpts = {
  /** Centre and radius of the baseline circle, in the caller's units (design units). */
  cx: number;
  cy: number;
  r: number;
  /** Font size in post px (1080 wide). */
  size: number;
  font: (px: number) => string;
  color: string;
  /** Arc length to fill, post px (the mockup: 97 % of the circumference). Omit = natural width. */
  fill?: number;
  /** Letter-spacing in em (Latin only; default .12). */
  spacing?: number;
  /** Where the label starts, radians clockwise from 3 o'clock (default π = 9 o'clock, as the mockup's path). */
  start?: number;
};
export type RingResult = { size: number; arc: number; marks: Mark[] };

let measurer: CanvasRenderingContext2D | null = null;

/** Width of the label drawn straight at `size`, with letter-spacing `sp` px between glyphs (Latin). */
function straight(ctx: CanvasRenderingContext2D, s: string, o: RingOpts, hi: boolean, size: number, extra: number) {
  ctx.font = o.font(size);
  if (hi) return { gl: [s], w: ctx.measureText(s).width };
  const gl = graphemes(s);
  const w = gl.reduce((n, g) => n + ctx.measureText(g).width + extra, 0);
  return { gl, w };
}

/** One warped ring, baked: the square that holds the circle's text, at `k` canvas px per post px. Keyed by everything that changes a pixel of it. */
type Baked = { cv: HTMLCanvasElement; R: number; size: number; arc: number };
const baked = new Map<string, Baked>();
// rings baked before their font arrived must be baked again
if (typeof document !== 'undefined') document.fonts?.addEventListener('loadingdone', () => baked.clear());
const BAKED_MAX = 16;

/** Canvas px per post px at the caller's current transform (design units → canvas), in steps of 1/8, at most 1. */
function pxScale(ctx: CanvasRenderingContext2D) {
  const m = ctx.getTransform();
  return Math.min(1, Math.max(0.1, Math.round((Math.hypot(m.a, m.b) / PX) * 8) / 8));
}

function bake(label: string, o: RingOpts, k: number): Baked | null {
  const hi = isDevanagari(label);
  const rr = o.r * PX;
  const circ = 2 * Math.PI * rr;
  const fill = o.fill ?? 0;
  const sp = o.spacing ?? 0.12;
  const meas = (measurer ??= document.createElement('canvas').getContext('2d')!);
  let size = o.size;
  let extra = hi ? 0 : size * sp;
  let { gl, w } = straight(meas, label, o, hi, size, extra);
  if (w <= 0) return null;
  if (fill > 0) {
    if (hi) {
      size = Math.max(26, Math.min(o.size * 1.25, (o.size * fill) / w));
      ({ gl, w } = straight(meas, label, o, hi, size, 0));
    } else {
      // textLength: spread the difference between the target and the natural width evenly over the gaps.
      extra = (fill - (w - gl.length * extra)) / gl.length;
      w = fill;
    }
  }
  // The straight raster: height covers ascenders and a Devanagari matra below the baseline.
  const up = size * 1.1;
  const down = size * 0.55;
  const straightCv = document.createElement('canvas');
  straightCv.width = Math.ceil(w * SS) + 2;
  straightCv.height = Math.ceil((up + down) * SS);
  const g = straightCv.getContext('2d')!;
  g.scale(SS, SS);
  g.font = o.font(size);
  g.fillStyle = o.color;
  g.textBaseline = 'alphabetic';
  let gx = 0;
  for (const ch of gl) {
    g.fillText(ch, gx, up);
    gx += g.measureText(ch).width + extra;
  }
  // The warp: one square canvas, centre = the circle's centre.
  const R = rr + up;
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.max(2, Math.ceil(2 * R * k));
  const c = cv.getContext('2d')!;
  c.scale(k, k);
  c.translate(R, R);
  c.imageSmoothingQuality = 'high';
  const a0 = o.start ?? Math.PI;
  const arc = Math.min(w, circ);
  // Coarser slices at thumbnail scale: 1.5 px of post at full size, up to 3 px when the canvas has half the pixels.
  const slice = SLICE / Math.min(1, k * 1.5);
  for (let u = 0; u < arc; u += slice) {
    const sw = Math.min(slice, arc - u);
    c.save();
    c.rotate(a0 + (u + sw / 2) / rr + Math.PI / 2);
    // After rotating, +y points toward the centre: the baseline sits at y = −rr, the letters rise to −(rr + up).
    c.drawImage(straightCv, u * SS, 0, sw * SS + 1, straightCv.height, -sw / 2 - 0.25, -rr - up, sw + 0.5, up + down);
    c.restore();
  }
  return { cv, R, size, arc };
}

export function warpRingText(ctx: CanvasRenderingContext2D, label: string, o: RingOpts): RingResult {
  const k = pxScale(ctx);
  const key = [label, o.font(o.size), o.color, o.size, o.r, o.fill ?? 0, o.spacing ?? 0.12, o.start ?? Math.PI, k].join('|');
  let b = baked.get(key);
  if (b) {
    baked.delete(key); // most recently used goes last
    baked.set(key, b);
  } else {
    const made = bake(label, o, k);
    if (!made) return { size: o.size, arc: 0, marks: [] };
    if (baked.size >= BAKED_MAX) {
      const old = baked.keys().next().value!;
      baked.get(old)!.cv.width = 0; // give the canvas memory back now
      baked.delete(old);
    }
    baked.set(key, (b = made));
  }
  ctx.drawImage(b.cv, o.cx - b.R / PX, o.cy - b.R / PX, (2 * b.R) / PX, (2 * b.R) / PX);
  // For the checker: the ring's bounding square (the mockup checker takes the svg text's bounding box; ring text is exempt from collision tests).
  const m: Mark = { kind: 'text', text: label, px: b.size, ring: true, x: o.cx * PX - b.R, y: o.cy * PX - b.R, w: 2 * b.R, h: 2 * b.R, tag: 'ring' };
  return { size: b.size, arc: b.arc, marks: [m] };
}
