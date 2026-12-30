import { inShape, type PhotoShape } from './shapes';
import { resize } from './resize';
import type { Img, Pan } from './types';

/*
 * How bright is the photo behind a piece of text? Every picture gets a 16×16 grid of brightness
 * values, worked out once from its (preview) copy. Each frame, `cover()` notes where it put a
 * picture, and text asks: "what is under this box?". That is a few array reads, never a
 * getImageData on the live canvas.
 */

const GRID = 16;
const SAMPLE = GRID * 8;
const grids = new WeakMap<object, Float32Array>();

const lin = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

let tiny: HTMLCanvasElement | null = null;

/** Relative luminance (0 dark … 1 white) of each cell of a 16×16 grid over the picture. */
export function lumaGrid(img: Img): Float32Array {
  // A sample photo knows its own brightness before it has loaded, so text colour never flips when it arrives.
  if (img.sample?.luma) return img.sample.luma;
  const key = img.el as object;
  const hit = grids.get(key);
  if (hit) return hit;
  const out = new Float32Array(GRID * GRID).fill(0.2);
  try {
    // The preview and the saved file hold different sizes of one photo. Halve to a middle size first and average the cells here: one big step
    // down samples each size differently, and a mid-grey photo then got black letters on screen and white ones in the file.
    const el = img.el as { width?: number; height?: number };
    const small = resize(img.el, el.width || img.w, el.height || img.h, SAMPLE);
    const c = (tiny ??= Object.assign(document.createElement('canvas'), { width: SAMPLE, height: SAMPLE }));
    const g = c.getContext('2d', { willReadFrequently: true });
    if (g) {
      g.imageSmoothingQuality = 'high';
      g.clearRect(0, 0, SAMPLE, SAMPLE);
      g.drawImage(small.el, 0, 0, SAMPLE, SAMPLE);
      const d = g.getImageData(0, 0, SAMPLE, SAMPLE).data;
      const step = SAMPLE / GRID;
      for (let i = 0; i < GRID * GRID; i++) {
        const sum = [0, 0, 0];
        for (let y = 0; y < step; y++)
          for (let x = 0; x < step; x++) {
            const at = ((Math.floor(i / GRID) * step + y) * SAMPLE + (i % GRID) * step + x) * 4;
            for (let k = 0; k < 3; k++) sum[k] += d[at + k];
          }
        const [r, gr, b] = sum.map((v) => lin(v / (step * step)));
        out[i] = 0.2126 * r + 0.7152 * gr + 0.0722 * b;
      }
    }
  } catch {
    // A tainted or closed image: keep the neutral grid.
  }
  grids.set(key, out);
  return out;
}

/** Forgets the brightness grid of a picture whose pixels changed (a sample cartoon becoming its photo). */
export function forgetLuma(el: object) {
  grids.delete(el);
}

type Rec = {
  img: Img | null;
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  /** The whole picture rectangle (it can be larger than what shows). */
  x: number;
  y: number;
  w: number;
  h: number;
  /** The box the picture was fitted into: what is really visible. */
  bx: number;
  by: number;
  bw: number;
  bh: number;
  /** Which photo slot this is, or -1 when it is not one of the template's photos. */
  slot: number;
  /** STUDY: a softened copy was drawn, not the photo itself. */
  soft?: boolean;
  /** What the picture is cut to: a tap outside that shape (a circle's or an arch's empty corners) is not on it. */
  shape: PhotoShape;
  movable: boolean;
  /** How far the photo was zoomed to keep faces clear of a join (1 = not). */
  joinZ: number;
  /** A design's print: the moves it has made to keep faces clear of a join. */
  at?: Pan['at'];
};
const MAX = 40;
const recs: Rec[] = Array.from({ length: MAX }, () => ({ img: null, a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, x: 0, y: 0, w: 0, h: 0, bx: 0, by: 0, bw: 0, bh: 0, slot: -1, shape: 'rect', movable: false, joinZ: 1 }));
let count = 0;
let slotList: Img[] | null = null;

export type { PhotoShape };
let shapeNow: PhotoShape = 'rect';
/**
 * A template drawing a photo cut to a circle or an arch calls `photoShape(…)` before the `cover()` and `photoShape('rect')` after it,
 * so a tap on a corner of the box that is empty paper or background (outside the circle, above the arch's curve) does not count as a tap on the photo.
 * It only changes where taps land; the picture is drawn as before.
 */
export function photoShape(shape: PhotoShape) {
  shapeNow = shape;
}

/** Called at the start of every frame. `photos` lets each drawn picture be tied to its slot. */
export function resetCovers(photos?: Img[]) {
  count = 0;
  shapeNow = 'rect';
  slotList = photos ?? null;
}

/**
 * Runs `fn`, a draw that is not the live preview (a draft's snapshot), and puts back what the live frame noted for taps and text
 * contrast, so the editor's "tap a word or photo" keeps working while the preview holds still.
 */
export function keepCovers<T>(fn: () => T): T {
  const n = count;
  const saved = recs.slice(0, n).map((r) => ({ ...r }));
  const [sh, sl] = [shapeNow, slotList];
  try {
    return fn();
  } finally {
    saved.forEach((r, i) => Object.assign(recs[i], r));
    [count, shapeNow, slotList] = [n, sh, sl];
  }
}

/** `cover()` tells us where it drew a picture: the full picture rectangle, and the box it fills, in the current transform. */
export function noteCover(img: Img, m: DOMMatrix, x: number, y: number, w: number, h: number, bx = x, by = y, bw = w, bh = h) {
  if (count >= MAX) return;
  const r = recs[count++];
  r.img = img.of ?? img;
  r.soft = !!img.of;
  r.slot = slotList ? slotList.indexOf(r.img) : -1;
  r.bx = bx;
  r.by = by;
  r.bw = bw;
  r.bh = bh;
  r.shape = shapeNow;
  r.a = m.a;
  r.b = m.b;
  r.c = m.c;
  r.d = m.d;
  r.e = m.e;
  r.f = m.f;
  r.x = x;
  r.y = y;
  r.w = w;
  r.h = h;
  r.movable = false;
  r.at = undefined;
}

/** Called right after `noteCover` by `cover()`: this picture can be dragged and zoomed. Other painters place their own. */
export function noteMovable(joinZ = 1, at?: Pan['at']) {
  if (count === 0) return;
  recs[count - 1].movable = true;
  recs[count - 1].joinZ = joinZ;
  recs[count - 1].at = at;
}

/** The last picture drawn stays put (a spot that frames itself). */
export function noteFixed() {
  if (count > 0) recs[count - 1].movable = false;
}

/** Result of the last `lumaBehind` call. */
export const behind = { found: false, mean: 0, sd: 0 };

/**
 * Brightness of the topmost picture under the box (x0,y0)-(x1,y1), given in the drawing's current
 * coordinates (`m` is the transform text is being drawn with). Result goes in `behind`.
 */
export function lumaBehind(m: DOMMatrix, x0: number, y0: number, x1: number, y1: number) {
  behind.found = false;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  // Box centre and corners in device pixels.
  const dx = m.a * cx + m.c * cy + m.e;
  const dy = m.b * cx + m.d * cy + m.f;
  for (let i = count - 1; i >= 0; i--) {
    const r = recs[i];
    const det = r.a * r.d - r.b * r.c;
    if (Math.abs(det) < 1e-9 || !r.img) continue;
    inverse(r, det, dx, dy);
    if (P[0] < r.x || P[0] > r.x + r.w || P[1] < r.y || P[1] > r.y + r.h) continue;
    let u0 = 1;
    let u1 = 0;
    let v0 = 1;
    let v1 = 0;
    for (let k = 0; k < 4; k++) {
      const qx = k & 1 ? x1 : x0;
      const qy = k & 2 ? y1 : y0;
      inverse(r, det, m.a * qx + m.c * qy + m.e, m.b * qx + m.d * qy + m.f);
      const u = (P[0] - r.x) / r.w;
      const v = (P[1] - r.y) / r.h;
      if (u < u0) u0 = u;
      if (u > u1) u1 = u;
      if (v < v0) v0 = v;
      if (v > v1) v1 = v;
    }
    const g = lumaGrid(r.img);
    const i0 = Math.max(0, Math.min(GRID - 1, Math.floor(u0 * GRID)));
    const i1 = Math.max(i0, Math.min(GRID - 1, Math.ceil(u1 * GRID) - 1));
    const j0 = Math.max(0, Math.min(GRID - 1, Math.floor(v0 * GRID)));
    const j1 = Math.max(j0, Math.min(GRID - 1, Math.ceil(v1 * GRID) - 1));
    let sum = 0;
    let sq = 0;
    let n = 0;
    for (let j = j0; j <= j1; j++)
      for (let i2 = i0; i2 <= i1; i2++) {
        const v = g[j * GRID + i2];
        sum += v;
        sq += v * v;
        n++;
      }
    const mean = sum / n;
    behind.mean = mean;
    behind.sd = Math.sqrt(Math.max(0, sq / n - mean * mean));
    behind.found = true;
    return;
  }
}
const P = [0, 0];

/** Result of the last `hitSlot` call: the slot, and whether it is an empty spot. */
export const hit = { slot: -1, empty: false };

/**
 * Which photo slot is under a point, given in device pixels of the canvas that was drawn last?
 * Topmost wins, like what the eye sees. Result goes in `hit`; slot is -1 when nothing is there.
 */
export function hitSlot(px: number, py: number) {
  hit.slot = -1;
  hit.empty = false;
  for (let i = count - 1; i >= 0; i--) {
    const r = recs[i];
    if (r.slot < 0 || !r.img) continue;
    const det = r.a * r.d - r.b * r.c;
    if (Math.abs(det) < 1e-9) continue;
    inverse(r, det, px, py);
    if (P[0] < r.bx || P[0] > r.bx + r.bw || P[1] < r.by || P[1] > r.by + r.bh) continue;
    if (r.shape !== 'rect' && !inShape(r.shape, (P[0] - r.bx) / r.bw, (P[1] - r.by) / r.bh)) continue;
    hit.slot = r.slot;
    hit.empty = !!r.img.ph;
    return;
  }
}

/**
 * Where photo slot `slot` was drawn last frame: the top-right corner of its visible box, in device pixels
 * of the canvas (rotation and zoom included). Returns false when that slot was not drawn.
 */
export function slotCorner(slot: number, out: { x: number; y: number }) {
  for (let i = count - 1; i >= 0; i--) {
    const r = recs[i];
    if (r.slot !== slot || !r.img || r.img.ph) continue;
    const qx = r.bx + r.bw;
    const qy = r.by;
    out.x = r.a * qx + r.c * qy + r.e;
    out.y = r.b * qx + r.d * qy + r.f;
    return true;
  }
  return false;
}

/** Bounding boxes (device pixels of the canvas) of the photo spots drawn last frame, topmost per spot: for the editor's "tap me" hint. */
export function slotBoxes() {
  const out = new Map<number, { x0: number; y0: number; x1: number; y1: number }>();
  for (let i = count - 1; i >= 0; i--) {
    const r = recs[i];
    if (r.slot < 0 || !r.img || out.has(r.slot)) continue;
    const xs: number[] = [];
    const ys: number[] = [];
    for (const [qx, qy] of [[r.bx, r.by], [r.bx + r.bw, r.by], [r.bx, r.by + r.bh], [r.bx + r.bw, r.by + r.bh]]) {
      xs.push(r.a * qx + r.c * qy + r.e);
      ys.push(r.b * qx + r.d * qy + r.f);
    }
    out.set(r.slot, { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) });
  }
  return [...out.values()];
}

/** Brightness (0..1) of the topmost picture under a thin box, or -1 when no picture is there. Used to pick a seam line colour. */
export function lumaAt(m: DOMMatrix, x0: number, y0: number, x1: number, y1: number) {
  lumaBehind(m, x0, y0, x1, y1);
  return behind.found ? behind.mean : -1;
}
/** Device pixel → the picture's own coordinates, into P. */
function inverse(r: Rec, det: number, px: number, py: number) {
  const qx = px - r.e;
  const qy = py - r.f;
  P[0] = (r.d * qx - r.c * qy) / det;
  P[1] = (-r.b * qx + r.a * qy) / det;
}

/** WCAG contrast ratio between two relative luminances. */
export const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

const parsed = new Map<string, number>();
/** Relative luminance of a CSS colour string; -1 when it cannot be read (gradients, names). */
export function colourLuma(css: string): number {
  const hit = parsed.get(css);
  if (hit !== undefined) return hit;
  let v = -1;
  let m = /^#([0-9a-f]{3,8})$/i.exec(css);
  if (m) {
    let h = m[1];
    if (h.length === 3 || h.length === 4) h = h.replace(/./g, (c) => c + c);
    v = 0.2126 * lin(parseInt(h.slice(0, 2), 16)) + 0.7152 * lin(parseInt(h.slice(2, 4), 16)) + 0.0722 * lin(parseInt(h.slice(4, 6), 16));
  } else if ((m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/i.exec(css))) {
    v = 0.2126 * lin(+m[1]) + 0.7152 * lin(+m[2]) + 0.0722 * lin(+m[3]);
  }
  if (parsed.size > 200) parsed.clear();
  parsed.set(css, v);
  return v;
}

/** Topmost record of a slot, or -1. */
function topOf(slot: number) {
  for (let i = count - 1; i >= 0; i--) if (recs[i].slot === slot && recs[i].img) return i;
  return -1;
}

/** Whether the slot's photo is on screen in a spot that cannot be moved. */
export function slotFixed(slot: number) {
  const i = topOf(slot);
  return i >= 0 && !recs[i].movable;
}

/**
 * What a drag needs about the photo under canvas point (px,py), if it is `slot` and can move: the picture and box as last
 * drawn, and a function from canvas pixels to the photo's own drawing units. `box`: anywhere in the photo's box will do, its shape and
 * what lies over it aside (the second finger of a pinch that missed the shape).
 */
export function panTarget(slot: number, px: number, py: number, box = false) {
  if (!box) {
    hitSlot(px, py);
    if (hit.slot !== slot || hit.empty) return null;
  }
  for (let i = count - 1; i >= 0; i--) {
    const r = recs[i];
    const det = r.a * r.d - r.b * r.c;
    if (r.slot !== slot || !r.img || r.img.ph || Math.abs(det) < 1e-9) continue;
    inverse(r, det, px, py);
    if (P[0] < r.bx || P[0] > r.bx + r.bw || P[1] < r.by || P[1] > r.by + r.bh) continue;
    if (!r.movable) return null;
    const m = { ...r };
    return {
      img: r.img,
      x: r.x,
      y: r.y,
      w: r.w,
      h: r.h,
      /** The zoom the photo is drawn at now, so a drag starts from what is on screen. */
      z: (r.img.pan?.z ?? 1) * r.joinZ,
      /** The moves of every print that shows the photo: they stay as they are from now on. */
      at: recs.slice(0, count).reduce<Pan['at']>((all, q) => (q.slot === slot && q.at ? { ...all, ...q.at } : all), undefined),
      bx: r.bx,
      by: r.by,
      bw: r.bw,
      bh: r.bh,
      local: (qx: number, qy: number): [number, number] => {
        inverse(m, det, qx, qy);
        return [P[0], P[1]];
      },
    };
  }
  return null;
}

/** The corners, in canvas pixels, of each spot the slot's photo was just drawn in: the spots it can be dragged in, else all. `every`: all. */
export function slotQuads(slot: number, every = false): [number, number][][] {
  const all = recs.slice(0, count).filter((r) => r.slot === slot && r.img && !r.img.ph);
  const movable = every ? [] : all.filter((r) => r.movable);
  return (movable.length ? movable : all).map((r) =>
    [[r.bx, r.by], [r.bx + r.bw, r.by], [r.bx + r.bw, r.by + r.bh], [r.bx, r.by + r.bh]].map(([x, y]): [number, number] => [r.a * x + r.c * y + r.e, r.b * x + r.d * y + r.f]),
  );
}

/** While a photo is dragged: the part of it outside its frame, faintly. Screen only. */
export function drawCutOff(ctx: CanvasRenderingContext2D, slot: number) {
  const i = topOf(slot);
  if (i < 0 || !recs[i].movable) return;
  const r = recs[i];
  ctx.save();
  ctx.setTransform(r.a, r.b, r.c, r.d, r.e, r.f);
  ctx.beginPath();
  ctx.rect(r.x, r.y, r.w, r.h);
  ctx.rect(r.bx, r.by, r.bw, r.bh);
  ctx.clip('evenodd');
  ctx.globalAlpha = 0.3;
  ctx.drawImage(r.img!.el, r.x, r.y, r.w, r.h);
  ctx.restore();
}

/** STUDY: every photo drawn last frame. */
export const studyRecs = () => recs.slice(0, count).map((r) => ({ ...r }));
