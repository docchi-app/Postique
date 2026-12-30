/*
 * The crop of a tall slice: everybody in it when they fit, else one whole person, never an arm at the edge. Faces alone do not say
 * that: the finder misses people who are far away, turned or have a hand up. So the figures are looked for too, as what stands
 * apart from the edges of the photo: sky, hills and sand can all be reached from an edge without a jump in colour, a person cannot.
 */
import { onRepaint } from '../repaint';
import type { Face, Img } from '../types';

/** The size of the copy that is looked at. */
const SIDE = 120;
const kept = new WeakMap<object, Float32Array | null>();
onRepaint((el) => kept.delete(el));

/** How far each pixel stands apart from the edges of the picture (minimum barrier distance: the smallest jump in colour on any way there). */
export function apart(px: ArrayLike<number>, w: number, h: number): Float32Array {
  const out = new Float32Array(w * h);
  for (let c = 0; c < 3; c++) {
    const v = Float32Array.from({ length: w * h }, (_, i) => px[i * 4 + c]);
    const d = Float32Array.from(v, (_, i) => (i % w === 0 || i % w === w - 1 || i < w || i >= w * (h - 1) ? 0 : 1e9));
    const [hi, lo] = [v.slice(), v.slice()];
    const step = (i: number, j: number) => {
      const [up, down] = [Math.max(hi[j], v[i]), Math.min(lo[j], v[i])];
      if (up - down < d[i]) [d[i], hi[i], lo[i]] = [up - down, up, down];
    };
    for (let k = 0; k < 4; k++) {
      if (k % 2) for (let i = w * h - w - 2; i > w; i--) { step(i, i + 1); step(i, i + w); }
      else for (let i = w + 1; i < w * h - w - 1; i++) { step(i, i - 1); step(i, i - w); }
    }
    for (let i = 0; i < out.length; i++) out[i] += d[i];
  }
  return out;
}

/**
 * How much of a figure stands in each column of the photo, 1 = the fullest; null when nothing stands apart (a view, a dim or busy
 * room). Looked for once per photo, so preview and saved file agree.
 */
export function figureOf(img: Img): Float32Array | null {
  const key = (img.info ?? img.el) as object;
  const had = kept.get(key);
  if (had !== undefined) return had;
  let out: Float32Array | null = null;
  try {
    const src = img.of ?? img;
    const k = SIDE / Math.max(src.w, src.h);
    const [w, h] = [Math.max(8, Math.round(src.w * k)), Math.max(8, Math.round(src.h * k))];
    const c = document.createElement('canvas');
    [c.width, c.height] = [w, h];
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(src.el, 0, 0, w, h);
    const d = apart(g.getImageData(0, 0, w, h).data, w, h);
    c.width = 0;
    // The level that best parts the picture in two (Otsu), and never just noise.
    const cut = Math.max(LEAST, split(d));
    const cols = new Float32Array(w);
    for (let i = 0; i < d.length; i++) if (d[i] > cut) cols[i % w]++;
    const soft = cols.map((_, x) => (cols[Math.max(0, x - 1)] + cols[x] + cols[Math.min(w - 1, x + 1)]) / 3);
    const top = Math.max(...soft);
    if (top >= h * 0.08) out = soft.map((v) => v / top);
  } catch {
    // No pixels to read: faces alone decide.
  }
  kept.set(key, out);
  return out;
}
/** The share of the columns that hold four fifths of the figures. */
export function spread(cols: Float32Array): number {
  const all = cols.reduce((n, v) => n + v, 0);
  let [got, n] = [0, 0];
  for (const v of Float32Array.from(cols).sort().reverse()) if (got < all * 0.8) [got, n] = [got + v, n + 1];
  return n / cols.length;
}
/** Figures over more of the photo than this are the scene itself (a street, a cliff), not people: photos of people have 0.13 to 0.33, scenes 0.51 and up. */
const FEW = 0.42;
/** The figures a slice may go by. `alone`: no face was found, so they are trusted only when they fill few columns. */
export function figuresIn(img: Img, alone: boolean): Float32Array | null {
  const cols = figureOf(img);
  return cols && alone && spread(cols) > FEW ? null : cols;
}
/** Three channels added up: a jump this small is a shadow or a wave. */
const LEAST = 70;
function split(d: Float32Array): number {
  const count = new Float64Array(256);
  for (const v of d) count[Math.min(255, v / 3) | 0]++;
  let all = 0;
  count.forEach((n, v) => (all += n * v));
  let [n0, s0, best, at] = [0, 0, -1, 0];
  for (let v = 0; v < 255; v++) {
    n0 += count[v];
    s0 += count[v] * v;
    const n1 = d.length - n0;
    if (!n0 || !n1) continue;
    const gap = n0 * n1 * (s0 / n0 - (all - s0) / n1) ** 2;
    if (gap > best) [best, at] = [gap, v + 1];
  }
  return at * 3;
}

/** Hair and ears beside the face box, and shoulders, in shares of its width. */
const [HAIR, BODY] = [0.2, 0.85];

/**
 * Where a slice `win` wide (a share of the photo's width) starts, 0 … 1 - win; `at`: where it would start anyway, `joins`: the joins
 * inside it, in shares of the slice. Null when nothing says it should move.
 */
export function wholeAt(faces: readonly Face[], maybe: readonly Face[], cols: Float32Array | null, win: number, at: number, joins: readonly number[]): number | null {
  const room = 1 - win;
  if (room < 0.005) return null;
  const big = Math.max(0, ...[...faces, ...(faces.length ? [] : maybe)].map((f) => f.w * f.h));
  const heads = [...faces.map((f) => ({ f, w: 1 })), ...maybe.map((f) => ({ f, w: 0.3 }))].map(({ f, w }) => ({ sure: w, a: f.x, b: f.x + f.w, by: f.w, w: w * Math.min(1, (f.w * f.h) / big) }));
  const total = heads.reduce((s, q) => s + q.w, 0);
  if (!total && !cols) return null;
  const n = cols?.length ?? 1;
  const sum = new Float64Array(n + 1);
  cols?.forEach((v, i) => (sum[i + 1] = sum[i] + v));
  const upTo = (x: number) => {
    const p = Math.min(1, Math.max(0, x)) * n;
    const i = Math.min(n - 1, Math.floor(p));
    return sum[i] + (sum[i + 1] - sum[i]) * (p - i);
  };
  const mass = (a: number, b: number) => (sum[n] ? (upTo(b) - upTo(a)) / sum[n] : 0);
  /** How much of a figure stands at one place; at the photo's own edge the slice cuts nothing more. */
  const stands = (x: number) => (!cols || x < 0.004 || x > 0.996 ? 0 : cols[Math.min(n - 1, Math.floor(x * n))]);
  const trust = !cols ? 0 : heads.length && total >= 1 ? 0.4 : 1;
  /** The most of the figures one slice can hold. */
  let full = 0;
  if (trust) for (let i = 0; i <= 100; i++) full = Math.max(full, mass((room * i) / 100, (room * i) / 100 + win));
  const score = (a: number) => {
    const b = a + win;
    let s = 0;
    // The most of one face in sight: a slice with nobody whole in it still shows somebody, never the empty place beside them.
    let one = 0;
    for (const q of heads) {
      const cut = (pad: number) => {
        const [x0, x1] = [Math.max(0, q.a - pad * q.by), Math.min(1, q.b + pad * q.by)];
        return (Math.min(b, x1) - Math.max(a, x0)) / (x1 - x0);
      };
      const [head, body] = [cut(HAIR), cut(BODY)];
      const k = q.w / total;
      one = Math.max(one, head * q.sure);
      if (head >= 0.999) s += k * (1 - 0.8 * (1 - body));
      else if (head > 0) s -= k * 0.8;
      else if (body > 0) s -= k * 0.8 * body;
      if (joins.some((j) => a + j * win > q.a - HAIR * q.by && a + j * win < q.b + HAIR * q.by)) s -= k * 0.35;
    }
    if (heads.length) s += 1.5 * one;
    if (trust) {
      if (!heads.length && full) s -= 0.8 * (1 - mass(a, b) / full);
      s += trust * (mass(a, b) - 0.5 * (stands(a) + stands(b)) - 0.2 * Math.max(0, ...joins.map((j) => stands(a + j * win))));
      // In the middle of the slice when there is room to spare.
      s -= trust * 0.2 * Math.abs(mass(a, a + win / 2) - mass(a + win / 2, b));
    }
    return s - 0.05 * Math.abs(a - at);
  };
  let [best, top] = [at, score(at)];
  const from = top;
  for (let i = 0; i <= 100; i++) {
    const a = (room * i) / 100;
    const s = score(a);
    if (s > top + 1e-6) [best, top] = [a, s];
  }
  // A photo is not moved for next to nothing.
  return top > from + 0.04 ? best : null;
}
