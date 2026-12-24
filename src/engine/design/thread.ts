/*
 * The thread of a design: a cord, road, ribbon or stitch that runs through every slide.
 * Its points are one slide's worth and are repeated, so it meets itself at every join, however many slides there are.
 * The line is a cubic spline that closes on itself: same height, slope and bend on both sides of a join.
 * All of its pattern (twist, dashes, stitches) fits a whole number of times in one slide. So one slide's piece is painted, on a canvas of its own
 * that is a little wider than the slide, and stamped on every slide: slide 7 has the pixels of slide 2. Painted as one long line it did not: the
 * canvas's own edge and the smoothing far along the strip changed single pixels at the joins.
 * It is stamped after the grounds and sheets and before the first print.
 */
import { areaOf, meet } from './pull';
import type { FreePart, Light, PhotoPart, Thread } from './types';
import { drawWire, wireAt } from './wire';

const W = 360;
/** Points of the drawn line per slide. */
const STEPS = 120;
/** How far a hung photo's top edge stands above the thread, so the thread runs behind it. */
const LAPS = 4;

/** To a 64th of a unit: far along the strip a canvas keeps fewer decimals, and the same line would be rounded otherwise on slide 9 than on slide 1. */
const fine = (v: number) => Math.round(v * 64) / 64;

type Curve = { y: (x: number) => number; slope: (x: number) => number };
type Point = { x: number; y: number; /** Length along the line from the slide's left edge. */ s: number; nx: number; ny: number };
type Line = Curve & { pts: Point[]; long: number };

/** The bend at each point of a cubic spline that closes on itself (small and full: a slide has a handful of points). */
function bends(xs: number[], ys: number[]) {
  const n = xs.length - 1;
  const h = (i: number) => xs[((i + n) % n) + 1] - xs[(i + n) % n];
  const d = (i: number) => (ys[((i + n) % n) + 1] - ys[(i + n) % n]) / h(i);
  const m = Array.from({ length: n }, (_, i) => {
    const row = Array.from({ length: n + 1 }, () => 0);
    row[(i - 1 + n) % n] += h(i - 1);
    row[i] += 2 * (h(i - 1) + h(i));
    row[(i + 1) % n] += h(i);
    row[n] = 6 * (d(i) - d(i - 1));
    return row;
  });
  for (let c = 0; c < n; c++)
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const k = m[r][c] / m[c][c];
      for (let j = c; j <= n; j++) m[r][j] -= k * m[c][j];
    }
  const out = m.map((row, i) => row[n] / row[i]);
  return [...out, out[0]];
}

function curveOf(points: Thread['points']): Curve {
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const b = bends(xs, ys);
  const at = (x: number) => {
    const u = ((x % W) + W) % W;
    let i = 0;
    while (i < xs.length - 2 && u > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i];
    return { i, h, l: xs[i + 1] - u, r: u - xs[i] };
  };
  return {
    y: (x) => {
      const { i, h, l, r } = at(x);
      return (b[i] * l ** 3 + b[i + 1] * r ** 3) / (6 * h) + (ys[i] / h - (b[i] * h) / 6) * l + (ys[i + 1] / h - (b[i + 1] * h) / 6) * r;
    },
    slope: (x) => {
      const { i, h, l, r } = at(x);
      return (b[i + 1] * r ** 2 - b[i] * l ** 2) / (2 * h) - (ys[i] / h - (b[i] * h) / 6) + (ys[i + 1] / h - (b[i + 1] * h) / 6);
    },
  };
}

const lines = new WeakMap<Thread, Line>();
export function lineOf(t: Thread): Line {
  let l = lines.get(t);
  if (l) return l;
  const c = t.kind === 'wire' ? wireAt(t) : curveOf(t.points);
  let s = 0;
  const pts = Array.from({ length: STEPS + 1 }, (_, i): Point => {
    const x = (i * W) / STEPS;
    const y = c.y(x);
    if (i) s += Math.hypot(W / STEPS, y - c.y(x - W / STEPS));
    const k = c.slope(x);
    const n = Math.hypot(1, k);
    return { x, y, s, nx: -k / n, ny: 1 / n };
  });
  lines.set(t, (l = { ...c, pts, long: s }));
  return l;
}

/* ── Hanging ───────────────────────────────────────────────────────────────────────────────────────────── */

const turn = (x: number, y: number, r: number): [number, number] => [x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)];
/** The middle of a photo's top edge, where it hangs: the same before and after hanging, so a photo can be hung again. */
function gripOf(p: PhotoPart) {
  const [dx, dy] = turn(0, LAPS - p.h / 2, p.rot ?? 0);
  return { x: p.x + p.w / 2 + dx, y: p.y + p.h / 2 + dy };
}
/** Half the way between a photo's two pegs; 0 for a small photo on one. */
const spanOf = (p: PhotoPart) => (p.w < 130 ? 0 : p.w * 0.36);

function hangOne(p: PhotoPart, line: Line): PhotoPart {
  const { x } = gripOf(p);
  const d = spanOf(p);
  let r = Math.atan(line.slope(x));
  let mid = line.y(x);
  // Two pegs: both must sit on the line, so the turn is that of the chord between them.
  for (let i = 0; d && i < 8; i++) {
    const c = d * Math.cos(r);
    const [a, b] = [line.y(x - c), line.y(x + c)];
    [r, mid] = [Math.atan2(b - a, 2 * c), (a + b) / 2];
  }
  const [dx, dy] = turn(0, p.h / 2 - LAPS, r);
  return { ...p, x: x + dx - p.w / 2, y: mid + dy - p.h / 2, rot: r };
}

/** A part that lies on a hung photo goes where the photo goes. */
function ride(q: FreePart, from: PhotoPart, to: PhotoPart): FreePart {
  const r = (to.rot ?? 0) - (from.rot ?? 0);
  const [fx, fy, tx, ty] = [from.x + from.w / 2, from.y + from.h / 2, to.x + to.w / 2, to.y + to.h / 2];
  const go = (x: number, y: number) => {
    const [dx, dy] = turn(x - fx, y - fy, r);
    return [tx + dx, ty + dy];
  };
  if (q.kind === 'line') {
    const [[x1, y1], [x2, y2]] = [go(q.x1, q.y1), go(q.x2, q.y2)];
    return { ...q, x1, y1, x2, y2 };
  }
  if (q.kind === 'word') {
    const [x, y] = go(q.x, q.y);
    return { ...q, x, y, rot: (q.rot ?? 0) + r };
  }
  const [x, y] = go(q.x + q.w / 2, q.y + q.h / 2);
  return { ...q, x: x - q.w / 2, y: y - q.h / 2, rot: (q.rot ?? 0) + r };
}

const hung = new WeakMap<FreePart[], { t: Thread; out: FreePart[] }>();
/**
 * Photos with `hang` get their top and turn from the thread; what lies on them (a caption on the paper, a tape) goes along.
 * Asked again after a photo was moved for a new neighbour or a face. The same list in, the same list out: later steps keep their answers by it.
 */
export function hang(parts: FreePart[], t?: Thread): FreePart[] {
  if (!t || !parts.some((p) => p.kind === 'photo' && p.hang)) return parts;
  const had = hung.get(parts);
  if (had?.t === t) return had.out;
  const line = lineOf(t);
  const out = [...parts];
  parts.forEach((p, i) => {
    if (p.kind !== 'photo' || !p.hang) return;
    out[i] = hangOne(p, line);
    const a = areaOf(p);
    parts.forEach((q, j) => {
      if (j === i || (q.kind === 'photo' && q.hang) || (q.kind !== 'word' && j < i)) return;
      const b = areaOf(q);
      if (meet(a, b) > Math.max(1e-6, (b.x1 - b.x0) * (b.y1 - b.y0)) * 0.6) out[j] = ride(q, p, out[i] as PhotoPart);
    });
  });
  hung.set(parts, { t, out });
  return out;
}

/** Where a word's room is crossed by the thread: for the validator. */
export function crosses(t: Thread, r: { x0: number; y0: number; x1: number; y1: number }, hidden: (x: number, y: number) => boolean, place: 'cover' | 'mid' | 'end' = 'mid') {
  const { y } = t.kind === 'wire' ? wireAt(t, place) : lineOf(t);
  for (let x = Math.max(0, r.x0); x <= Math.min(W, r.x1); x += 4) {
    const v = y(x);
    if (v + t.width / 2 > r.y0 && v - t.width / 2 < r.y1 && !hidden(x, v)) return true;
  }
  return false;
}

/* ── Painting ──────────────────────────────────────────────────────────────────────────────────────────── */

type Ink = { /** The thread's own colour. */ col: string; lamp?: Light };

const rgb = (col: string): [number, number, number] => {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(col)?.[1];
  if (!hex) return (col.match(/[\d.]+/g)?.slice(0, 3).map(Number) as [number, number, number]) ?? [120, 100, 80];
  const full = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
};
/** The colour moved towards white (k > 0) or towards a warm dark (k < 0). */
const tone = (col: string, k: number) => {
  const to = k > 0 ? [255, 252, 244] : [28, 18, 14];
  return `rgb(${rgb(col).map((c, i) => Math.round(c + (to[i] - c) * Math.abs(k))).join(',')})`;
};

/** The line moved sideways by `off` (down is positive), as one path over slides `from` to `to`. */
function along(ctx: CanvasRenderingContext2D, line: Line, [from, to]: number[], off = 0, dx = 0, dy = 0) {
  ctx.beginPath();
  for (let i = from; i <= to; i++)
    line.pts.forEach((p, j) => {
      if (j === 0 && i > from) return;
      const [x, y] = [i * W + fine(p.x + p.nx * off + dx), fine(p.y + p.ny * off + dy)];
      if (i === from && !j) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
}
const stroke = (ctx: CanvasRenderingContext2D, width: number, col: string) => {
  ctx.lineWidth = width;
  ctx.strokeStyle = col;
  ctx.stroke();
};

/** The point `s` along the slide's line. */
function pointAt({ pts, long }: Line, s: number): Point & { i: number } {
  const i = Math.floor(s / long);
  const u = s - i * long;
  let [lo, hi] = [0, pts.length - 1];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid].s <= u) lo = mid;
    else hi = mid;
  }
  const [a, b] = [pts[lo], pts[hi]];
  const k = (u - a.s) / (b.s - a.s || 1);
  const mix = (f: 'x' | 'y' | 'nx' | 'ny') => a[f] + (b[f] - a[f]) * k;
  return { i, x: i * W + mix('x'), y: mix('y'), nx: mix('nx'), ny: mix('ny'), s: u };
}
/** A place beside the line: `s` along it, `v` across it. */
const put = (line: Line, s: number, v: number): [number, number] => {
  const p = pointAt(line, s);
  return [p.i * W + fine(p.x - p.i * W + p.nx * v), fine(p.y + p.ny * v)];
};
/** How many pieces of about this length fill one slide: a whole number, so the pattern meets itself. */
const whole = (long: number, step: number) => Math.max(1, Math.round(long / step));

/** Several wide, faint strokes on top of each other: a soft edge with no filter, the same at every size. */
function castShadow(ctx: CanvasRenderingContext2D, line: Line, span: number[], t: Thread, lamp?: Light) {
  const { dx, dy, soft } = lamp ?? { dx: 0, dy: 3, soft: 1 };
  const flat = t.kind === 'road' || t.kind === 'stitch';
  // A cord hangs clear of the wall; a road and a seam lie on it.
  const far = flat ? 0.3 : Math.min(2.2, 0.7 + t.width * 0.14);
  const spread = (flat ? 2 : 3 + t.width * 0.35) * soft;
  const N = 7;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
  if (t.kind === 'ribbon') {
    ctx.fillStyle = 'rgba(40,28,16,0.055)';
    for (let i = 0; i < N; i++) {
      band(ctx, line, span, -t.width / 2, t.width / 2, -spread / 2 + (spread * (i + 0.5)) / N, dx * far, dy * far);
      ctx.fill();
    }
    return;
  }
  along(ctx, line, span, 0, dx * far, dy * far);
  for (let i = 0; i < N; i++) stroke(ctx, Math.max(0.5, t.width * 0.9 - spread + (2 * spread * (i + 0.5)) / N), `rgba(40,28,16,${flat ? 0.05 : 0.055})`);
}

function cord(ctx: CanvasRenderingContext2D, line: Line, span: number[], t: Thread, col: string) {
  const w = t.width;
  along(ctx, line, span);
  stroke(ctx, w, tone(col, -0.5));
  stroke(ctx, w * 0.86, col);
  // The strands: slanting, fat in the middle, each with a light back and a dark groove behind it.
  const n = whole(line.long, Math.max(2.6, w * 0.82));
  const step = line.long / n;
  const h = w * 0.46;
  const [from, to] = [span[0] * n, (span[1] + 1) * n];
  const strand = (a: number, lean: number, back: number) => {
    const at = (s: number, v: number) => put(line, a + s, v);
    ctx.moveTo(...at(-lean, h));
    ctx.quadraticCurveTo(...at(-lean * 0.1 - back, h * 0.15), ...at(lean, -h));
  };
  ctx.lineCap = 'round';
  for (const [shift, width, ink] of [[0, 0.24, tone(col, -0.55)], [step * 0.5, 0.26, tone(col, 0.42)]] as const) {
    ctx.beginPath();
    for (let i = from; i < to; i++) strand(i * step + shift, step * 0.72, step * 0.12);
    stroke(ctx, step * width, ink);
  }
  // Round: the lower side is in its own shade, the upper one catches the light.
  ctx.lineCap = 'butt';
  along(ctx, line, span, w * 0.3);
  stroke(ctx, w * 0.36, 'rgba(24,14,8,0.26)');
  along(ctx, line, span, -w * 0.24);
  stroke(ctx, w * 0.16, 'rgba(255,250,236,0.2)');
}

function road(ctx: CanvasRenderingContext2D, line: Line, span: number[], t: Thread, col: string) {
  const w = t.width;
  along(ctx, line, span);
  // Kerb, tar, a worn middle, then the paint.
  stroke(ctx, w, tone(col, 0.62));
  stroke(ctx, w * 0.93, tone(col, -0.3));
  stroke(ctx, w * 0.9, col);
  for (const v of [-0.22, 0.22]) {
    along(ctx, line, span, v * w);
    stroke(ctx, w * 0.17, 'rgba(255,255,255,0.045)');
  }
  for (const v of [-0.4, 0.4]) {
    along(ctx, line, span, v * w);
    stroke(ctx, Math.max(0.7, w * 0.028), 'rgba(250,246,234,0.82)');
  }
  const n = whole(line.long, Math.max(16, w * 0.85));
  const step = line.long / n;
  const half = Math.max(0.6, w * 0.026);
  ctx.fillStyle = 'rgba(250,246,234,0.94)';
  ctx.beginPath();
  for (let i = span[0] * n; i < (span[1] + 1) * n; i++) {
    const s = (i + 0.25) * step;
    const e = s + step * 0.5;
    // Bent with the road: a few points on each side.
    for (let k = 0; k <= 4; k++) ctx[k ? 'lineTo' : 'moveTo'](...put(line, s + ((e - s) * k) / 4, -half));
    for (let k = 4; k >= 0; k--) ctx.lineTo(...put(line, s + ((e - s) * k) / 4, half));
    ctx.closePath();
  }
  ctx.fill();
}

/** How wide a ribbon looks there: it is flat and always held the same way up, so it narrows where it runs down and is full where it climbs. */
const face = (p: { nx: number; ny: number }) => Math.max(0.3, p.ny + p.nx * 0.5);
/** The strip of ribbon from `v0` to `v1` across it, `grow` units wider on both sides. */
function band(ctx: CanvasRenderingContext2D, line: Line, [from, to]: number[], v0: number, v1: number, grow = 0, dx = 0, dy = 0) {
  const side = (i: number, p: Point, v: number, g: number) => ctx.lineTo(i * W + fine(p.x + p.nx * (v * face(p) + g) + dx), fine(p.y + p.ny * (v * face(p) + g) + dy));
  ctx.beginPath();
  for (let i = from; i <= to; i++) for (const p of line.pts) side(i, p, v0, -grow);
  for (let i = to; i >= from; i--) for (let j = line.pts.length - 1; j >= 0; j--) side(i, line.pts[j], v1, grow);
  ctx.closePath();
}

function ribbon(ctx: CanvasRenderingContext2D, line: Line, span: number[], t: Thread, col: string) {
  const w = t.width;
  band(ctx, line, span, -w / 2, w / 2);
  ctx.fillStyle = col;
  ctx.fill();
  // Satin: bright where it is turned to the light, deep where it turns away. The shade fades along it, one slide's worth at a time.
  for (let i = span[0]; i <= span[1]; i++) {
    const g = ctx.createLinearGradient(i * W, 0, (i + 1) * W, 0);
    for (let j = 0; j <= 24; j++) {
      const k = (face(line.pts[j * 5]) - 0.85) * 1.1;
      g.addColorStop(j / 24, k > 0 ? `rgba(255,246,236,${Math.min(0.3, k).toFixed(3)})` : `rgba(40,6,12,${Math.min(0.42, -k).toFixed(3)})`);
    }
    band(ctx, line, [i, i], -w / 2, w / 2);
    ctx.fillStyle = g;
    ctx.fill();
  }
  // Woven edges, and the fine ribs of the cloth.
  for (const [v0, v1, ink] of [[-0.5, -0.43, tone(col, 0.3)], [0.44, 0.5, tone(col, -0.4)], [-0.4, -0.37, 'rgba(40,6,12,0.22)'], [0.37, 0.4, 'rgba(255,246,236,0.16)']] as const) {
    band(ctx, line, span, v0 * w, v1 * w);
    ctx.fillStyle = ink;
    ctx.fill();
  }
}

function stitch(ctx: CanvasRenderingContext2D, line: Line, span: number[], t: Thread, col: string, lamp?: Light) {
  const w = t.width;
  // The cloth is drawn in along the seam.
  along(ctx, line, span);
  stroke(ctx, w * 2.6, 'rgba(40,26,14,0.05)');
  stroke(ctx, w * 1.3, 'rgba(40,26,14,0.08)');
  const n = whole(line.long, Math.max(9, w * 4.6) * 2) * 2;
  const step = line.long / n;
  const [s0, s1] = [step * 0.17, step * 0.83];
  const every = (draw: (a: number) => void) => {
    ctx.beginPath();
    for (let i = span[0] * n; i < (span[1] + 1) * n; i++) draw(i * step);
  };
  // Every other stitch leans a little: sewn by hand. An even number per slide, so this too goes on over the join.
  const lean = (a: number) => (Math.round(a / step) % 2 ? 0.16 : -0.12) * w;
  const bar = (dx: number, dy: number, up: number) => (a: number) => {
    const l = lean(a);
    const [x0, y0] = put(line, a + s0, l + up);
    const [mx, my] = put(line, a + (s0 + s1) / 2, up * 1.6);
    const [x1, y1] = put(line, a + s1, -l + up);
    ctx.moveTo(x0 + dx, y0 + dy);
    ctx.quadraticCurveTo(mx + dx, my + dy, x1 + dx, y1 + dy);
  };
  // The holes it goes through.
  ctx.fillStyle = 'rgba(30,18,10,0.5)';
  every((a) => {
    for (const s of [s0 - w * 0.25, s1 + w * 0.25]) {
      const [x, y] = put(line, a + s, 0);
      ctx.moveTo(x + w * 0.42, y);
      ctx.arc(x, y, w * 0.42, 0, Math.PI * 2);
    }
  });
  ctx.fill();
  ctx.lineCap = 'round';
  const { dx, dy, soft } = lamp ?? { dx: 0, dy: 3, soft: 1 };
  every(bar(dx * w * 0.14, dy * w * 0.14, 0));
  for (const k of [0.7, 1, 1.3]) stroke(ctx, w * (1 + (k - 0.7) * soft), 'rgba(40,26,14,0.13)');
  every(bar(0, 0, 0));
  stroke(ctx, w, tone(col, -0.42));
  stroke(ctx, w * 0.82, col);
  every(bar(0, 0, -w * 0.18));
  stroke(ctx, w * 0.24, tone(col, 0.45));
}

const KINDS = { cord, road, ribbon, stitch };

type Layer = 'shadow' | 'body';
type Tile = { cv: HTMLCanvasElement; /** Where its top stands, in pixels from the slide's. */ top: number };
/** Pixels painted past the slide on each side, so no edge of the canvas lies on a join. */
const PAST = 16;
const tiles = new WeakMap<Thread, Map<string, Tile>>();

/** One slide's piece of the thread at `k` by `ky` pixels per unit. `at`, `low`: how far its left and top edge stand from a whole pixel, 0 to 1. */
function tileOf(t: Thread, layer: Layer, ink: Ink, [k, ky]: [number, number], at: number, low: number): Tile {
  let had = tiles.get(t);
  if (!had) tiles.set(t, (had = new Map()));
  const key = [layer, ink.col, ink.lamp?.dx, ink.lamp?.dy, ink.lamp?.soft, k, ky, at, low].join();
  const old = had.get(key);
  if (old) return old;
  const line = lineOf(t);
  const ys = line.pts.map((p) => p.y);
  const room = t.width * 1.6 + 30;
  const top = Math.floor((Math.min(...ys) - room) * ky);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(W * k) + 1 + 2 * PAST;
  cv.height = Math.ceil((Math.max(...ys) + room) * ky) + 1 - top;
  const g = cv.getContext('2d')!;
  g.setTransform(k, 0, 0, ky, PAST + at, low - top);
  g.lineCap = 'butt';
  g.lineJoin = 'round';
  // One slide more on each side: a line that starts at the join would have an end there.
  if (layer === 'body') KINDS[t.kind as keyof typeof KINDS](g, line, [-1, 1], t, ink.col, ink.lamp);
  else castShadow(g, line, [-1, 1], t, ink.lamp);
  // A few sizes are in use at once (the preview, the slide row, a saved picture); a slide that is not a whole number of pixels wide needs more.
  if (had.size > 11) {
    const [first, { cv: gone }] = had.entries().next().value!;
    had.delete(first);
    // Its memory goes back at once, not when the browser gets round to it.
    gone.width = gone.height = 0;
  }
  const tile = { cv, top };
  had.set(key, tile);
  return tile;
}

/** One layer of the thread on slides `from` to `to`, as far as the canvas shows them. The canvas is only ever moved and scaled, never turned, here. */
function stamp(ctx: CanvasRenderingContext2D, t: Thread, layer: Layer, ink: Ink, m: DOMMatrix, from: number, to: number) {
  const k = m.a;
  /** Finer than a thousandth of a pixel is only rounding. */
  const tidy = (v: number) => Math.round(v * 1024) / 1024;
  const edge = (i: number) => tidy(m.e + i * W * k);
  const down = Math.floor(tidy(m.f));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let i = from; i <= to; i++) {
    const x = Math.floor(edge(i));
    const w = Math.floor(edge(i + 1)) - x;
    if (x >= ctx.canvas.width || x + w <= 0) continue;
    const { cv, top } = tileOf(t, layer, ink, [k, m.d], edge(i) - x, tidy(m.f) - down);
    ctx.drawImage(cv, PAST, 0, w, cv.height, x, down + top, w, cv.height);
  }
  ctx.restore();
}

/** The whole thread as far as the canvas shows it, on a strip of `n` slides. */
export function drawThread(ctx: CanvasRenderingContext2D, t: Thread, n: number, ink: Ink) {
  if (t.kind === 'wire') return drawWire(ctx, t, n, ink.col);
  const m = ctx.getTransform();
  if (t.kind !== 'stitch') stamp(ctx, t, 'shadow', ink, m, 0, n - 1);
  stamp(ctx, t, 'body', ink, m, 0, n - 1);
}

/** The thread again, on top of this photo only (`over`). `x`: where its slide starts. */
export function drawOver(ctx: CanvasRenderingContext2D, t: Thread, n: number, p: PhotoPart, x: number, ink: Ink, shape: (g: CanvasRenderingContext2D, grow: number) => void) {
  const m = ctx.getTransform();
  const inside = (grow: number, layer: Layer) => {
    ctx.save();
    ctx.translate(x + p.x + p.w / 2, p.y + p.h / 2);
    ctx.rotate(p.rot ?? 0);
    ctx.beginPath();
    shape(ctx, grow);
    ctx.clip();
    stamp(ctx, t, layer, ink, m, 0, n - 1);
    ctx.restore();
  };
  if (t.kind !== 'stitch') inside(0, 'shadow');
  // A little past the photo's edge, or the edge would show through as a hairline. The thread there is the same thread.
  inside(1.5, 'body');
}

/* ── Pegs ──────────────────────────────────────────────────────────────────────────────────────────────── */

/** What holds a hung photo: wooden pegs on a cord, steel clips on a ribbon. `x`: where its slide starts. */
export function drawPegs(ctx: CanvasRenderingContext2D, t: Thread, p: PhotoPart, x: number, lamp?: Light) {
  const d = spanOf(p);
  const k = Math.max(0.8, Math.min(1.35, p.w / 150));
  ctx.save();
  ctx.translate(x + p.x + p.w / 2, p.y + p.h / 2);
  ctx.rotate(p.rot ?? 0);
  for (const at of d ? [-d, d] : [0]) {
    ctx.save();
    ctx.translate(at, LAPS - p.h / 2);
    // No two pegs sit quite straight.
    ctx.rotate(Math.sin(p.w * 1.7 + at * 3.1) * 0.05);
    ctx.scale(k, k);
    (t.kind === 'ribbon' ? clip : peg)(ctx, t.width / k, p.rot ?? 0, lamp);
    ctx.restore();
  }
  ctx.restore();
}

/** The shadow of a small hard thing: `path` drawn a few times, each a little wider. */
function under(ctx: CanvasRenderingContext2D, path: () => void, rot: number, lamp?: Light) {
  const { dx, dy, soft } = lamp ?? { dx: 0, dy: 3, soft: 1 };
  const [ox, oy] = turn(dx * 0.5, dy * 0.5, -rot);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.beginPath();
  path();
  ctx.fillStyle = 'rgba(40,28,16,0.14)';
  ctx.fill();
  ctx.lineJoin = 'round';
  for (const w of [1.2, 2.6, 4.2]) stroke(ctx, w * soft, 'rgba(40,28,16,0.07)');
  ctx.restore();
}

function peg(ctx: CanvasRenderingContext2D, _w: number, rot: number, lamp?: Light) {
  const [top, foot] = [-13, 15];
  // One leg: wide jaws, a waist at the spring, and a thinner handle.
  const leg = (m: 1 | -1) => {
    ctx.moveTo(m * 0.35, top + 3.5);
    ctx.lineTo(m * 1.5, top);
    ctx.lineTo(m * 3.9, top + 0.3);
    ctx.quadraticCurveTo(m * 4.5, -4, m * 4.1, 0);
    ctx.quadraticCurveTo(m * 4.6, 6, m * 4, foot - 1);
    ctx.quadraticCurveTo(m * 3.7, foot, m * 3.1, foot);
    ctx.lineTo(m * 0.35, foot - 1.5);
    ctx.closePath();
  };
  under(ctx, () => ctx.rect(-4.2, top, 8.4, foot - top), rot, lamp);
  for (const m of [-1, 1] as const) {
    const g = ctx.createLinearGradient(m * 0.3, 0, m * 4.4, 0);
    const wood = m < 0 ? ['#C79A62', '#DDB681', '#E9C998'] : ['#D9B07A', '#CFA36B', '#A97C48'];
    wood.forEach((c, i) => g.addColorStop(i / 2, c));
    ctx.beginPath();
    leg(m);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Grain, and the end that is cut across.
    for (const [v, a] of [[1.2, 0.2], [2.3, 0.14], [3.3, 0.18]]) {
      ctx.beginPath();
      ctx.moveTo(m * v, top);
      ctx.quadraticCurveTo(m * (v + 0.35), 2, m * (v - 0.1), foot);
      stroke(ctx, 0.28, `rgba(110,70,30,${a})`);
    }
    ctx.fillStyle = 'rgba(80,48,18,0.2)';
    ctx.fillRect(-5, foot - 1.6, 10, 2);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.moveTo(0, top + 3);
  ctx.lineTo(0, foot - 1);
  stroke(ctx, 0.75, 'rgba(66,40,16,0.75)');
  // The steel spring: a coil through the waist with its two arms.
  ctx.lineCap = 'butt';
  for (const [y, a] of [[-1.5, 0.9], [0, 1], [1.5, 0.9]]) {
    ctx.beginPath();
    ctx.moveTo(-4.7, y + 0.35);
    ctx.lineTo(4.7, y - 0.35);
    stroke(ctx, 1.25, '#5E5F60');
    stroke(ctx, 0.75, `rgba(196,198,198,${a})`);
  }
}

function clip(ctx: CanvasRenderingContext2D, w: number, rot: number, lamp?: Light) {
  // Its jaws hold the ribbon and the photo's edge: as high as the ribbon is wide, within reason.
  const h = Math.max(9, Math.min(15, w * 0.62));
  const [x, y] = [8, -h / 2];
  const plate = () => {
    ctx.moveTo(-x + 1.5, y);
    ctx.lineTo(x - 1.5, y);
    ctx.lineTo(x, y + h - 1);
    ctx.quadraticCurveTo(x, y + h, x - 1, y + h);
    ctx.lineTo(-x + 1, y + h);
    ctx.quadraticCurveTo(-x, y + h, -x, y + h - 1);
    ctx.closePath();
  };
  under(ctx, plate, rot, lamp);
  // The wire loop that opens it stands up behind.
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.6, y + 1);
  ctx.bezierCurveTo(-3.2, y - 5, -4.6, y - 9, 0, y - 9);
  ctx.bezierCurveTo(4.6, y - 9, 3.2, y - 5, 3.6, y + 1);
  stroke(ctx, 1.7, '#6B6A66');
  stroke(ctx, 0.8, '#DAD8D0');
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  for (const [at, c] of [[0, '#F0DDA6'], [0.18, '#C9A655'], [0.55, '#B48C3B'], [0.8, '#D8BA6E'], [1, '#80601F']] as const) g.addColorStop(at, c);
  ctx.beginPath();
  plate();
  ctx.fillStyle = g;
  ctx.fill();
  stroke(ctx, 0.35, 'rgba(70,48,10,0.6)');
  ctx.beginPath();
  ctx.moveTo(-x + 2, y + 1.3);
  ctx.lineTo(x - 2, y + 1.3);
  stroke(ctx, 0.6, 'rgba(255,248,220,0.75)');
  // Rolled at the top, where the wire goes in.
  for (const m of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(m * 3.6, y + 1.4, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = '#7A5D22';
    ctx.fill();
  }
}
