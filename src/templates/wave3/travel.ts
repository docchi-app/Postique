/**
 * Travelling-object Reels (season 1, W-B; Ek Dor first, Airmail and Year Line later): a small kit for a beat Reel whose object follows a path
 * across a world wider than the screen while a spring camera follows it.
 *
 * Rules that keep it cheap and exact (Plan DA MUST 4):
 *  - no panorama bitmap: a template draws only what is in view each frame (`layer`, `visibleX`, `TPath.trace`), and caches small things only;
 *  - the camera is precomputed once per BeatTiming at 240 Hz (`cached` + `springTrack`) and READ at the frame (`sample`), so draw() stays a pure
 *    function of t (scrub, export, frozen frames and qa/same.mjs all agree);
 *  - times come from the plan (`beatSec`), so the show follows the music's beat times, or the fixed 0.8 s grid with none.
 * Units are design units (a 360×640 story); a template keeps its own world in them.
 */
import { FPS, type BeatTiming } from '../../engine/beat/types';

export type Pt = [number, number];
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth = (u: number) => (u = clamp01(u)) * u * (3 - 2 * u);

/** Time in seconds of beat position `b` (a fraction is a point between two beats), from the plan's own beat frames. */
export function beatSec(timing: BeatTiming, b: number) {
  const bf = timing.beatFrames;
  const last = bf.length - 1;
  const i = Math.max(0, Math.min(last - 1, Math.floor(b)));
  return lerp(bf[i], bf[i + 1], Math.max(0, b - i)) / FPS;
}

// ---- colour -----------------------------------------------------------------------------------------------------------------------------

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const isHex = (c: string) => /^#[0-9a-f]{6}$/i.test(c);
export const mix = (a: string, b: string, u: number) => {
  if (!isHex(a) || !isHex(b)) return a;
  const A = hex(a);
  const B = hex(b);
  const v = clamp01(u);
  return '#' + A.map((c, i) => Math.round(lerp(c, B[i], v)).toString(16).padStart(2, '0')).join('');
};
export const rgba = (h: string, a: number) => {
  const c = isHex(h) ? hex(h) : [0, 0, 0];
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
};
/** A colour along a ramp of [position 0..1, '#rrggbb'] stops, eased a little between them. */
export function ramp(stops: [number, string][], u: number) {
  u = clamp01(u);
  for (let i = 0; i < stops.length - 1; i++) {
    const [a, ca] = stops[i];
    const [b, cb] = stops[i + 1];
    if (u <= b) return mix(ca, cb, smooth((u - a) / (b - a || 1)) * 0.5 + ((u - a) / (b - a || 1)) * 0.5);
  }
  return stops[stops.length - 1][1];
}
/** Repeatable random numbers from a seed (the same roofs on every device). */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---- motion -----------------------------------------------------------------------------------------------------------------------------

/** A damped settle that starts at `from`, ends at 1 and overshoots a little on the way. */
export const settle = (dt: number, from = 0.88, w = 15, z = 0.42) => (dt <= 0 ? from : 1 + (from - 1) * Math.exp(-z * w * dt) * Math.cos(w * Math.sqrt(1 - z * z) * dt));
/** A hanging thing swinging once and coming to rest. */
export const swing = (dt: number, amp: number, w = 9, decay = 3.6) => (dt <= 0 ? 0 : amp * Math.exp(-decay * dt) * Math.sin(w * dt));

/** Progress along a path over time: a cubic Hermite through keys [seconds, distance, tangent factor] (0 = stop, 1 = cruise), never going back. */
export type Key = [t: number, d: number, k?: number];
export function makeProgress(keys: Key[]): (t: number) => number {
  const n = keys.length;
  const m = keys.map((k, i) => {
    if (i === 0) return (k[2] ?? 0) * ((keys[1][1] - k[1]) / (keys[1][0] - k[0]));
    if (i === n - 1) return (k[2] ?? 0) * ((k[1] - keys[i - 1][1]) / (k[0] - keys[i - 1][0]));
    return (k[2] ?? 0.5) * ((keys[i + 1][1] - keys[i - 1][1]) / (keys[i + 1][0] - keys[i - 1][0]));
  });
  // Never going back: a tangent may be at most 3 times the slope of either segment it touches (the monotone cubic Hermite condition).
  const slope = (i: number) => (keys[i + 1][1] - keys[i][1]) / Math.max(1e-6, keys[i + 1][0] - keys[i][0]);
  for (let i = 0; i < n; i++) {
    const lim = Math.min(i > 0 ? slope(i - 1) : Infinity, i < n - 1 ? slope(i) : Infinity) * 3;
    if (lim >= 0) m[i] = Math.max(0, Math.min(m[i], lim));
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1] + m[n - 1] * (t - keys[n - 1][0]);
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const [t0, d0] = keys[i];
    const [t1, d1] = keys[i + 1];
    const h = Math.max(1e-6, t1 - t0);
    const u = (t - t0) / h;
    const u2 = u * u;
    const u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * d0 + (u3 - 2 * u2 + u) * h * m[i] + (-2 * u3 + 3 * u2) * d1 + (u3 - u2) * h * m[i + 1];
  };
}

// ---- the path ---------------------------------------------------------------------------------------------------------------------------

export type PathPoint = { x: number; y: number; ang: number };
export type TPath = {
  /** Total length. */
  len: number;
  /** The point at arc length `d`, and the heading there (radians). */
  at(d: number): PathPoint;
  /** First arc length at or after `from` where the path reaches x. */
  dAtX(x: number, from?: number): number;
  /** Height of the path at x (the first crossing). */
  yAtX(x: number): number;
  /** Adds the part between arc lengths d0 and d1 to the current path, leaving out what is farther than `m` outside [x0, x1] (no stroke here). */
  trace(ctx: CanvasRenderingContext2D, d0: number, d1: number, x0: number, x1: number): void;
};

/** A Catmull-Rom curve through the points with an arc-length table (about one sample per unit). Built once; `at` is a binary search. */
export function makePath(pts: Pt[]): TPath {
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  const xs: number[] = [];
  const ys: number[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    const n = Math.max(12, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.2));
    for (let j = 0; j < n; j++) {
      const u = j / n;
      const u2 = u * u;
      const u3 = u2 * u;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (-a + 3 * b - 3 * c + d) * u3);
      xs.push(f(p0[0], p1[0], p2[0], p3[0]));
      ys.push(f(p0[1], p1[1], p2[1], p3[1]));
    }
  }
  xs.push(pts[pts.length - 1][0]);
  ys.push(pts[pts.length - 1][1]);
  const n = xs.length;
  const L = new Float32Array(n);
  for (let i = 1; i < n; i++) L[i] = L[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]);
  const len = L[n - 1];
  const idx = (d: number) => {
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (L[mid] < d) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const at = (d: number): PathPoint => {
    d = Math.max(0, Math.min(len, d));
    const i = idx(d);
    const j = Math.min(i + 1, n - 1);
    const u = (d - L[i]) / (L[j] - L[i] || 1);
    const k = Math.max(0, i - 3);
    const m = Math.min(n - 1, j + 3);
    return { x: lerp(xs[i], xs[j], u), y: lerp(ys[i], ys[j], u), ang: Math.atan2(ys[m] - ys[k], xs[m] - xs[k]) };
  };
  return {
    len,
    at,
    dAtX(x, from = 0) {
      for (let i = idx(from); i < n; i++) if (L[i] >= from && xs[i] >= x) return L[i];
      return len;
    },
    yAtX(x) {
      for (let i = 1; i < n; i++)
        if (xs[i] >= x) return lerp(ys[i - 1], ys[i], clamp01((x - xs[i - 1]) / (xs[i] - xs[i - 1] || 1)));
      return ys[n - 1];
    },
    trace(ctx, d0, d1, x0, x1) {
      const i0 = idx(Math.max(0, d0));
      const i1 = idx(Math.min(len, d1));
      const a = at(d0);
      const b = at(d1);
      const m = 6;
      const near = (x: number) => x >= x0 - m && x <= x1 + m;
      let pen = false;
      const put = (x: number, y: number) => (pen ? ctx.lineTo(x, y) : (ctx.moveTo(x, y), (pen = true)));
      if (near(a.x)) put(a.x, a.y);
      for (let i = i0 + 1; i <= i1; i++) {
        // A sample is drawn when it, or a neighbour, is in view; out of view the pen lifts, so a long path costs only what is on screen.
        if (near(xs[i]) || near(xs[i - 1]) || (i < n - 1 && near(xs[i + 1]))) put(xs[i], ys[i]);
        else pen = false;
      }
      if (near(b.x)) put(b.x, b.y);
    },
  };
}

// ---- the camera -------------------------------------------------------------------------------------------------------------------------

/** Samples per second of a precomputed camera. */
export const CAM_HZ = 240;

/**
 * A critically damped spring following `target(t)` (the object's x less its lead, plus a little velocity feed-forward, worked out by the
 * caller), for `T` seconds at CAM_HZ. `w` is the spring's stiffness (rad/s): the camera catches up in about 3/w seconds.
 */
export function springTrack(T: number, w: number, start: number, target: (t: number) => number): Float32Array {
  const dt = 1 / CAM_HZ;
  const N = Math.ceil(T * CAM_HZ) + 2;
  const out = new Float32Array(N);
  let x = start;
  let v = 0;
  for (let i = 0; i < N; i++) {
    const a = w * w * (target(i * dt) - x) - 2 * w * v;
    v += a * dt;
    x += v * dt;
    out[i] = x;
  }
  return out;
}
/** The track at time t (seconds), linear between samples. */
export function sample(track: Float32Array, t: number) {
  const f = Math.max(0, t) * CAM_HZ;
  const i = Math.min(track.length - 2, Math.floor(f));
  return lerp(track[i], track[i + 1], Math.min(1, f - i));
}

/** Memoises something built from a BeatTiming (a plan is the same object for the same template, length and song: `planFor` remembers it). */
export function cached<T>(build: (timing: BeatTiming) => T): (timing: BeatTiming) => T {
  const weak = new WeakMap<BeatTiming, T>();
  const byShape = new Map<string, T>();
  return (timing) => {
    let s = weak.get(timing);
    if (s) return s;
    // A plan rebuilt from the same beats is the same plan: look it up by shape before building again.
    const key = `${timing.len}:${timing.frames}:${timing.beatFrames.join(',')}`;
    s = byShape.get(key);
    if (!s) {
      if (byShape.size >= 8) byShape.clear();
      byShape.set(key, (s = build(timing)));
    }
    weak.set(timing, s);
    return s;
  };
}

// ---- the world on screen ----------------------------------------------------------------------------------------------------------------

/** Where the camera looks: the world point at the middle of the screen, and the scale. */
export type View = { cx: number; cy: number; s: number };

/**
 * Sets the transform of a layer that moves at `p` of the camera's speed (1 = the world itself; less is farther away), on top of the
 * canvas's own transform. Call between save() and restore(). Screen x = (x + (cx − W/2)(1 − p) − cx) · s + W/2.
 */
export function layer(ctx: CanvasRenderingContext2D, v: View, p: number, W = 360, H = 640) {
  const off = (v.cx - W / 2) * (1 - p);
  ctx.translate(W / 2 + (off - v.cx) * v.s, H / 2 - v.cy * v.s);
  ctx.scale(v.s, v.s);
}
/** The span of x a layer shows (plus `m` on each side), in the layer's own coordinates. */
export function visibleX(v: View, p: number, m = 0, W = 360): [number, number] {
  const off = (v.cx - W / 2) * (1 - p);
  const half = W / 2 / v.s;
  return [v.cx - off - half - m, v.cx - off + half + m];
}

/** A small canvas painted once (a sun's glow, a sky). Browser only, like the engine's grain. */
export function sprite(w: number, h: number, paint: (g: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d')!);
  return c;
}
