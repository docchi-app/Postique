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
  /** Devanagari label: scale the size to fill instead of spacing the letters. */
  hi?: boolean;
  /** Where the label starts, radians clockwise from 3 o'clock (default π = 9 o'clock, as the mockup's path). */
  start?: number;
};
export type RingResult = { size: number; arc: number; marks: Mark[] };

const DEVA = /[ऀ-ॿ]/;
const glyphs = (s: string) => (typeof Intl !== 'undefined' && 'Segmenter' in Intl ? [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : [...s]);

/** Width of the label drawn straight at `size`, with letter-spacing `sp` px between glyphs (Latin). */
function straight(ctx: CanvasRenderingContext2D, s: string, o: RingOpts, size: number, extra: number) {
  ctx.font = o.font(size);
  if (o.hi || DEVA.test(s)) return { gl: [s], w: ctx.measureText(s).width };
  const gl = glyphs(s);
  const w = gl.reduce((n, g) => n + ctx.measureText(g).width + extra, 0);
  return { gl, w };
}

export function ringText(ctx: CanvasRenderingContext2D, label: string, o: RingOpts): RingResult {
  const hi = !!o.hi || DEVA.test(label);
  const rr = o.r * PX;
  const circ = 2 * Math.PI * rr;
  const fill = o.fill ?? 0;
  const sp = o.spacing ?? 0.12;
  const meas = document.createElement('canvas').getContext('2d')!;
  let size = o.size;
  let extra = hi ? 0 : size * sp;
  let { gl, w } = straight(meas, label, o, size, extra);
  if (w <= 0) return { size, arc: 0, marks: [] };
  if (fill > 0) {
    if (hi) {
      size = Math.max(26, Math.min(o.size * 1.25, (o.size * fill) / w));
      ({ gl, w } = straight(meas, label, o, size, 0));
    } else {
      // textLength: spread the difference between the target and the natural width evenly over the gaps.
      extra = (fill - (w - gl.length * extra)) / gl.length;
      w = fill;
    }
  }
  // The straight raster: height covers ascenders and a Devanagari matra below the baseline.
  const up = size * 1.1;
  const down = size * 0.55;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(w * SS) + 2;
  cv.height = Math.ceil((up + down) * SS);
  const g = cv.getContext('2d')!;
  g.scale(SS, SS);
  g.font = o.font(size);
  g.fillStyle = o.color;
  g.textBaseline = 'alphabetic';
  if (gl.length === 1) g.fillText(gl[0], 0, up);
  else {
    let x = 0;
    for (const ch of gl) {
      g.fillText(ch, x, up);
      x += g.measureText(ch).width + extra;
    }
  }
  const a0 = o.start ?? Math.PI;
  ctx.save();
  ctx.translate(o.cx, o.cy);
  ctx.scale(1 / PX, 1 / PX);
  ctx.imageSmoothingQuality = 'high';
  const arc = Math.min(w, circ);
  for (let u = 0; u < arc; u += SLICE) {
    const sw = Math.min(SLICE, arc - u);
    const th = a0 + (u + sw / 2) / rr;
    ctx.save();
    ctx.rotate(th + Math.PI / 2);
    // After rotating, +y points toward the centre: the baseline sits at y = −rr, the letters rise to −(rr + up).
    ctx.drawImage(cv, u * SS, 0, sw * SS + 1, cv.height, -sw / 2 - 0.25, -rr - up, sw + 0.5, up + down);
    ctx.restore();
  }
  ctx.restore();
  // For the checker: the ring's bounding square (the mockup checker takes the svg text's bounding box; ring text is exempt from collision tests).
  const R = rr + up;
  const m: Mark = { kind: 'text', text: label, px: size, ring: true, x: o.cx * PX - R, y: o.cy * PX - R, w: 2 * R, h: 2 * R, tag: 'ring' };
  return { size, arc, marks: [m] };
}
