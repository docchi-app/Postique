/* Fogged glass over a photo: breath on a cold window, wiped clear by a finger. Pixels and blending only, as iPhones have no canvas filters. */
import { SLIDE_W } from '../types';
import { seeded } from '../../templates/wave0/kit';
import { rgb } from './ink';

/** One wipe, in units from the photo's top left corner: a smooth stroke through `points`, `width` wide, a round patch, or the whole pane but its corners, where the breath reaches `corners` far. */
export type Wipe = { /** A third number is the stroke's own width there. */ points: [x: number, y: number, wide?: number][]; width: number; /** Wiped by a palm or a sleeve: a face it touches is wiped whole. */ palm?: boolean } | { circle: [x: number, y: number]; r: number } | { corners: number; /** Fog left along the cold foot of the pane, this high. */ foot?: number };
/** Water running down from a wipe: it starts at the first fogged place under (x, y) and is `long`. */
export type Drip = [x: number, y: number, long: number];
/** `col`: the breath's colour, `k`: how much of it (0…1), `clear`: what is wiped, `drips`: 3 to 5 a slide look right. */
export type Fog = { col?: string; k?: number; clear?: Wipe[]; drips?: Drip[]; /** How far the fogged photo's own colours turn to the breath's, 0…1: a warm photo on a cold day. */ cool?: number; /** The stroke over the joins may stop on this pane, short of a side. Only with a window bar on the joins. */ stops?: boolean };
/** A head in the box, in units: its middle and half its width and height, hair and ears too. */
type Head = [x: number, y: number, rx: number, ry: number];
/** Where the sharp photo lies in its box (from the box's top left corner), and the picture it was drawn from. */
export type Placed = { el: CanvasImageSource; x: number; y: number; w: number; h: number };

/** The wiped glass is a little darker than the photo. */
export const WIPED = 0.26;
/** Pixels per unit of a kept layer; fixed from the photo's own corner, so a slide drawn alone gets the same layer. */
const S = 1.5;
/** The layer runs past the box, so no edge of it shows. */
const PAD = 4;
/** The blur, in units, and the longest side of the small copy it is done on. */
const BLUR = 9;
const SMALL = 176;
/** Units per pixel of the small picture the fog is made on: it holds nothing sharp. */
const COARSE = 2;
/** How soft a wiped edge is, in units to each side. */
const EDGE = 1.7;
/** How far inside a wiped edge a thin film of breath can stay, in units. */
const FILM = 13;
/** The map of how far each place is from a wiped edge: units per step, and as far as it looks. */
const STEP = 4;
const FAR = 15;
/** Clear glass left round a wiped head. */
const ROUND = 20;
/** How far inside a slide a crossing stroke stays level and even, so it meets the next one in a straight line. */
const LEVEL = 20;
/** Layers kept: the most slides a post has, and two more. */
const KEEP = 12;

const canvas = (w: number, h: number) => {
  const c = document.createElement('canvas');
  [c.width, c.height] = [Math.max(1, Math.round(w)), Math.max(1, Math.round(h))];
  return c;
};

/** Three box blurs (close to a true soft blur) in place; the edge pixels go on outside. */
function boxes(px: Uint8ClampedArray, w: number, h: number, sigma: number) {
  // The box whose three passes add up to this blur; a part of a pixel counts too.
  const r = (Math.sqrt(4 * sigma * sigma + 1) - 1) / 2;
  const [n, part] = [Math.floor(r), r - Math.floor(r)];
  let a = Float32Array.from(px);
  let b = new Float32Array(a.length);
  const pass = (len: number, step: number, lines: number, next: number) => {
    for (let l = 0; l < lines; l++)
      for (let c = 0; c < 3; c++) {
        const at = l * next + c;
        const v = (i: number) => a[at + Math.min(len - 1, Math.max(0, i)) * step];
        let sum = 0;
        for (let i = -n; i <= n; i++) sum += v(i);
        for (let i = 0; i < len; i++) {
          b[at + i * step] = (sum + part * (v(i - n - 1) + v(i + n + 1))) / (2 * r + 1);
          sum += v(i + n + 1) - v(i - n);
        }
      }
    [a, b] = [b, a];
  };
  for (let k = 0; k < 3; k++) {
    pass(w, 4, h, w * 4);
    pass(h, w * 4, w, 4);
  }
  for (let i = 0; i < px.length; i++) if (i % 4 < 3) px[i] = a[i];
}

const blurs = new WeakMap<object, Map<number, HTMLCanvasElement>>();
/** The photo blurred by `BLUR` units, small: `wide` is how many units its long side covers. */
function blurOf(el: CanvasImageSource, wide: number): HTMLCanvasElement {
  // In steps of a fiftieth: a zoom that is still easing does not make a new copy each frame.
  const step = Math.round(Math.log(wide) * 50);
  let m = blurs.get(el as object);
  if (!m) blurs.set(el as object, (m = new Map()));
  let c = m.get(step);
  if (c) return c;
  const { width: w, height: h } = el as { width: number; height: number };
  const k = Math.min(1, SMALL / Math.max(w, h));
  c = canvas(w * k, h * k);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  // Half size by half size, which plain smoothing does without skipping a pixel; the first step may skip some, the blur hides that.
  let cur = el;
  if (w / 4 >= c.width * 1.5) {
    cur = canvas(w / 4, h / 4);
    (cur as HTMLCanvasElement).getContext('2d')!.drawImage(el, 0, 0, (cur as HTMLCanvasElement).width, (cur as HTMLCanvasElement).height);
  }
  for (let [a, b] = cur === el ? [w / 2, h / 2] : [w / 8, h / 8]; a >= c.width; [a, b] = [a / 2, b / 2]) {
    const half = canvas(a, b);
    half.getContext('2d')!.drawImage(cur, 0, 0, half.width, half.height);
    cur = half;
  }
  g.drawImage(cur, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height);
  boxes(d.data, c.width, c.height, (BLUR * Math.max(c.width, c.height)) / Math.exp(step / 50));
  g.putImageData(d, 0, 0);
  if (m.size >= 3) m.delete(m.keys().next().value!);
  m.set(step, c);
  return c;
}

/** The breath itself, white on clear: uneven patches, thicker towards the cold edges and the foot. Coloured when it is laid on. */
let breath: HTMLCanvasElement | undefined;
/** The finest drops: beads side by side over the whole pane. */
let drops: HTMLCanvasElement | undefined;
function textures() {
  if (!breath) {
    const next = seeded(7);
    const [w, h] = [72, 90];
    breath = canvas(w, h);
    const g = breath.getContext('2d')!;
    const d = g.createImageData(w, h);
    const grid = (n: number) => Array.from({ length: (n + 2) * (n + 2) }, next);
    const layers = [3, 7].map((n) => ({ n, v: grid(n) }));
    const ease = (t: number) => t * t * (3 - 2 * t);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const [u, v] = [x / (w - 1), y / (h - 1)];
        let sum = 0;
        for (const { n, v: g0 } of layers) {
          const [i, j] = [Math.floor(u * n), Math.floor(v * n)];
          const [s, t] = [ease(u * n - i), ease(v * n - j)];
          const at = (a: number, b: number) => g0[(j + b) * (n + 2) + i + a];
          sum += ((at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t - 0.5) * (n === 3 ? 0.34 : 0.2);
        }
        const rim = Math.max(0, Math.hypot((u - 0.5) * 1.7, (v - 0.46) * 1.7) - 0.45);
        d.data.set([255, 255, 255, 255 * Math.min(1, Math.max(0, 0.7 + sum + rim * 0.3))], (y * w + x) * 4);
      }
    g.putImageData(d, 0, 0);
  }
  if (!drops) {
    const next = seeded(11);
    const n = 512;
    drops = canvas(n, n);
    const g = drops.getContext('2d')!;
    for (let i = 0; i < 15000; i++) {
      const r = 0.75 + 0.6 * next() + 1.3 * next() ** 14;
      const [x, y] = [next() * n, next() * n];
      // Over the tile's side it goes on at the other one.
      for (const dx of x < 4 ? [0, n] : x > n - 4 ? [0, -n] : [0]) for (const dy of y < 4 ? [0, n] : y > n - 4 ? [0, -n] : [0]) bead(g, x + dx, y + dy, r, r, 0.1 + 0.2 * next());
    }
  }
  return { breath, drops };
}

/** One drop on the glass, as light goes through it: upside down, so dark at the top and bright at the foot. */
let lens: HTMLCanvasElement | undefined;
function bead(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, k = 1) {
  if (!lens) {
    const n = 48;
    lens = canvas(n, n);
    const q = lens.getContext('2d')!;
    const d = q.createImageData(n, n);
    for (let j = 0, i = 0; j < n; j++) for (let l = 0; l < n; l++, i += 4) {
      const [u, v] = [(l + 0.5) / (n / 2) - 1, (j + 0.5) / (n / 2) - 1];
      const r = Math.hypot(u, v);
      const rim = soft((1 - r) * 7);
      // Dark under the top rim, light gathered above the foot, a glint of the window.
      const dark = soft((-v + 0.35) / 1.1) * (0.35 + 0.65 * r * r);
      const light = soft((v - 0.05) / 0.75) * (0.45 + 0.55 * soft((1 - r) * 3));
      const glint = soft(1 - Math.hypot((u + 0.3) / 0.2, (v + 0.42) / 0.16));
      const white = Math.max(light * 0.85, glint);
      const a = Math.max(dark * 0.62, white) * rim;
      const c = white / (white + dark * 0.62 + 1e-6);
      d.data.set([22 + 226 * c, 32 + 219 * c, 42 + 211 * c, 255 * a], i);
    }
    q.putImageData(d, 0, 0);
  }
  g.globalAlpha = k;
  g.drawImage(lens, x - rx, y - ry, rx * 2, ry * 2);
  g.globalAlpha = 1;
}

/** Uneven ground, -1 to 1, that goes on past its sides: what breath and water cling to. */
const GROUND = 256;
let ground: Float32Array | undefined;
function groundOf() {
  if (ground) return ground;
  const next = seeded(23);
  ground = new Float32Array(GROUND * GROUND);
  for (const [n, k] of [[8, 0.7], [22, 0.24], [60, 0.12]]) {
    const v = Array.from({ length: n * n }, () => next() * 2 - 1);
    for (let y = 0, i = 0; y < GROUND; y++) for (let x = 0; x < GROUND; x++, i++) {
      const [a, b] = [(x * n) / GROUND, (y * n) / GROUND];
      const [p, q] = [Math.floor(a), Math.floor(b)];
      const [s, t] = [soft(a - p), soft(b - q)];
      const one = (c: number, d: number) => v[((q + d) % n) * n + ((p + c) % n)];
      ground[i] += k * ((one(0, 0) * (1 - s) + one(1, 0) * s) * (1 - t) + (one(0, 1) * (1 - s) + one(1, 1) * s) * t);
    }
  }
  return ground;
}

type Dab = [x: number, y: number, r: number];
/** How uneven a finger's edge is, in units: long slow waves, never a ripple. `s`: units along the edge. */
const wave = (s: number, seed: number) => Math.sin(s / 31 + seed) * 0.6 + Math.sin(s / 13 + seed * 2.7) * 0.4;

/** A wipe as round dabs so close together that their edge is one line. It runs softly through the points, a little uneven, but true near the sides `0` and `w`, where it meets the next slide's. */
function dabsOf(s: Exclude<Wipe, { corners: number }>, w: number): Dab[] {
  if ('circle' in s) {
    const [x, y] = s.circle;
    const uneven = Math.min(3, s.r * 0.06);
    // Dabs round the middle, each reaching a little more or less far out.
    return Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      const off = s.r * 0.12 + uneven * Math.sin(t * 2 + x) * 0.6 + uneven * 0.4 * Math.sin(t * 3 + y);
      return [x + Math.cos(t) * off, y + Math.sin(t) * off, s.r * 0.88];
    });
  }
  const { points: p, width } = s;
  const r = width / 2;
  const gap = Math.sqrt(Math.min(r, ...p.map((q) => (q[2] ?? width) / 2)) * 0.8);
  const uneven = Math.min(3.4, width * 0.045);
  const seed = p[0][1] + p.length;
  const out: Dab[] = [];
  let run = 0;
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b, c, d] = [p[i - 1] ?? p[i], p[i], p[i + 1], p[i + 2] ?? p[i + 1]];
    const long = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const n = Math.max(1, Math.ceil((long * 1.15) / gap));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const t = k / n;
      // Straight on to the first point and from the last, round between them.
      const at = (q: 0 | 1) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * b[q] - a[q] - 3 * c[q] + d[q])));
      const x = at(0);
      const far = Math.min(1, Math.max(0, (Math.min(x, w - x) - LEVEL) / 40));
      const u = uneven * far * far * (3 - 2 * far);
      run += long / n;
      // The stroke's own width at the two points, if it has one.
      const [r0, r1] = [(b[2] ?? width) / 2, (c[2] ?? width) / 2];
      out.push([x, at(1) + u * wave(run, seed), r0 + (r1 - r0) * soft(t) + u * wave(run, seed + 40) - u * 0.4]);
    }
  }
  return out;
}

/** How far each place is from the nearest wiped edge, in units: below 0 is wiped. */
type Field = { v: Float32Array; cols: number; rows: number };
const at = (m: Field, x: number, y: number) => {
  const [u, v] = [Math.min(m.cols - 1.001, Math.max(0, (x + PAD) / STEP)), Math.min(m.rows - 1.001, Math.max(0, (y + PAD) / STEP))];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const k = j * m.cols + i;
  return (m.v[k] * (1 - u + i) + m.v[k + 1] * (u - i)) * (1 - v + j) + (m.v[k + m.cols] * (1 - u + i) + m.v[k + m.cols + 1] * (u - i)) * (v - j);
};

/** Averages each place with the ones round it, which rounds off a sharp notch between two passes of a finger. */
function round(m: Field, n: number) {
  const { cols, rows } = m;
  const pass = (len: number, step: number, lines: number, next: number) => {
    const line = new Float32Array(len);
    for (let l = 0; l < lines; l++) {
      for (let i = 0; i < len; i++) line[i] = m.v[l * next + i * step];
      for (let i = 0; i < len; i++) {
        let sum = 0;
        for (let k = -n; k <= n; k++) sum += line[Math.min(len - 1, Math.max(0, i + k))];
        m.v[l * next + i * step] = sum / (2 * n + 1);
      }
    }
  };
  for (let k = 0; k < 2; k++) {
    pass(cols, 1, rows, cols);
    pass(rows, cols, cols, 1);
  }
}

function fieldOf(clear: Exclude<Wipe, { corners: number }>[], heads: Head[], w: number, h: number): Field {
  const cols = Math.ceil((w + PAD * 2) / STEP) + 2;
  const rows = Math.ceil((h + PAD * 2) / STEP) + 2;
  const all: Field = { v: new Float32Array(cols * rows).fill(FAR), cols, rows };
  /** Two wipes that touch run into each other. */
  const add = (one: Float32Array) => {
    for (let i = 0; i < one.length; i++) {
      const [a, b] = [all.v[i], one[i]];
      const t = Math.max(0, 12 - Math.abs(a - b)) / 12;
      all.v[i] = Math.min(a, b) - (Math.max(a, b) < FAR ? t * t * 3 : 0);
    }
  };
  for (const s of clear) {
    const m: Field = { v: new Float32Array(cols * rows).fill(FAR), cols, rows };
    let big = 0;
    const dabs = dabsOf(s, w);
    for (const [x, y, r] of dabs) {
      big = Math.max(big, r);
      const far = r + FAR;
      const [i0, i1] = [Math.max(0, Math.floor((x - far + PAD) / STEP)), Math.min(cols - 1, Math.ceil((x + far + PAD) / STEP))];
      const [j0, j1] = [Math.max(0, Math.floor((y - far + PAD) / STEP)), Math.min(rows - 1, Math.ceil((y + far + PAD) / STEP))];
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const [dx, dy] = [i * STEP - PAD - x, j * STEP - PAD - y];
        const d = Math.sqrt(dx * dx + dy * dy) - r;
        if (d < m.v[j * cols + i]) m.v[j * cols + i] = d;
      }
    }
    if (big > 26) round(m, 2);
    add(m.v);
  }
  // A finger that wipes over a face wipes the whole head; a palm that touches it at all does.
  const near = clear.some((s) => 'palm' in s && s.palm) ? Array.from({ length: 16 }, (_, i) => [Math.cos((i / 8) * Math.PI) * 0.75, Math.sin((i / 8) * Math.PI) * 0.75]) : [];
  for (const [x, y, rx, ry] of heads) {
    if (![[0, 0], [-0.3, -0.1], [0.3, -0.1], [0, 0.4], ...near].some(([u, v]) => at(all, x + u * rx, y + v * ry) < 0)) continue;
    const [a, b] = [rx + ROUND, ry + ROUND];
    const one = new Float32Array(cols * rows);
    for (let j = 0, i = 0; j < rows; j++) for (let k = 0; k < cols; k++, i++) {
      const [dx, dy] = [k * STEP - PAD - x, j * STEP - PAD - y];
      const t = Math.hypot(dx / a, dy / b);
      one[i] = Math.min(FAR, (t - 1) * Math.min(a, b) + 1.6 * wave(Math.atan2(dy, dx) * 60, 3));
    }
    add(one);
  }
  return all;
}

const soft = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
/** Used again for each layer. */
const sheets: HTMLCanvasElement[] = [];
/** Two pictures for the layer: the wiped places, and the water left on them. The breath's edge is as uneven as the glass; a thin film of it stays just inside; water gathers here and there where an edge faces down. */
function wipe(g: CanvasRenderingContext2D, m: Field, w: number): HTMLCanvasElement[] {
  const [W, H] = [g.canvas.width, g.canvas.height];
  const [mg, rg] = [0, 1].map((k) => {
    const c = (sheets[k] ??= canvas(1, 1));
    [c.width, c.height] = [W, H];
    return c.getContext('2d')!;
  });
  const md = mg.createImageData(W, H);
  const rd = rg.createImageData(W, H);
  const [gone, wet] = [new Uint32Array(md.data.buffer), new Uint32Array(rd.data.buffer)];
  const rough = groundOf();
  const n = STEP * S;
  const [lo, hi] = [-FILM - 2, 4];
  for (let j = 0; j + 1 < m.rows; j++) for (let i = 0; i + 1 < m.cols; i++) {
    const k = j * m.cols + i;
    const [a, b, c, d] = [m.v[k], m.v[k + 1], m.v[k + m.cols], m.v[k + m.cols + 1]];
    if (a > hi && b > hi && c > hi && d > hi) continue;
    const [x1, y1] = [Math.min(W, (i + 1) * n), Math.min(H, (j + 1) * n)];
    if (a < lo && b < lo && c < lo && d < lo) {
      for (let y = j * n; y < y1; y++) gone.fill(0xff000000, y * W + i * n, y * W + Math.max(i * n, x1));
      continue;
    }
    // True near the sides, where it meets the next slide's.
    const mid = i * STEP - PAD;
    const even = soft((Math.min(mid, w - mid) - 6) / 24);
    for (let y = j * n; y < y1; y++) for (let x = i * n; x < x1; x++) {
      const [u, v] = [(x - i * n + 0.5) / n, (y - j * n + 0.5) / n];
      const e0 = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
      const e = e0 + 1.6 * even * rough[(y & 255) * GROUND + (x & 255)];
      const film = e0 > -FILM ? 0.62 * soft((e0 + FILM) / FILM) * soft(0.3 + rough[((y >> 1) & 255) * GROUND + (((x >> 1) + 90) & 255)] * 1.5) : 0;
      // Crisp where the hand pressed, hazy where it hardly touched.
      const wide = EDGE + 3 * even * soft(0.2 - rough[((y >> 1) & 255) * GROUND + (((x >> 1) + 170) & 255)] * 1.6);
      let out = soft((EDGE - e) / (wide + EDGE)) * (1 - film);
      // Which way is out of the wipe: 1 is straight down.
      const [sx, sy] = [(b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u];
      if (sy > 0 && e0 > -4 && e0 < 2) {
        const down = sy / (Math.hypot(sx, sy) || 1);
        const deep = 3.2 * soft((down - 0.5) / 0.45) * soft((wave(x / S * 1.4 + y * 0.2, m.rows + i * 0.02) - 0.05) / 0.6);
        const p = (e0 + deep) / (deep * 1.25);
        if (deep > 0.5 && p > 0 && p < 1) {
          const light = soft((p - 0.42) / 0.3) * soft((1 - p) / 0.22);
          const dark = soft(p / 0.2) * soft((0.62 - p) / 0.35);
          const al = Math.max(0.6 * light, 0.34 * dark) * soft((deep - 0.5) / 2);
          out = Math.max(out, 0.9 * soft((1 - p) * 4));
          wet[y * W + x] = ((255 * al) << 24 | (light * 0.72 > dark * 0.34 ? 0xfcf8f2 : 0x2a2018)) >>> 0;
        }
      }
      gone[y * W + x] = ((255 * out) << 24) >>> 0;
    }
  }
  mg.putImageData(md, 0, 0);
  rg.putImageData(rd, 0, 0);
  return sheets;
}

/** Drops large enough to see: along the foot and the sides of the pane, and under a wipe, where the water it pushed off hangs. A few small ones stay on the clear glass, none on a face. */
function scatter(g: CanvasRenderingContext2D, m: Field | undefined, heads: Head[], w: number, h: number) {
  const next = seeded(Math.round(w * 3 + h + (m ? m.v.reduce((a, b) => a + b, 0) : 0)) % 9973);
  const list: [x: number, y: number, r: number][] = [];
  for (let i = 0; i < 4200; i++) {
    const [x, y, luck, size] = [next() * w, next() * h, next(), next()];
    const e = m ? at(m, x, y) : FAR;
    const side = Math.min(x, w - x);
    if (e > 1.5) {
      // Under a wipe, not over it.
      const under = m && e < 13 && at(m, x, y - 5) < e - 2 ? 0.5 * (1 - e / 15) : m && e < 4.5 ? 0.22 : 0;
      const many = 0.02 + 0.13 * soft(1 - side / 26) + 0.15 * soft((y - h * 0.72) / (h * 0.28)) + under;
      if (luck < many) list.push([x, y, 0.55 + 1.7 * size ** 3 + (size > 0.985 ? 0.9 : 0)]);
    } else if (e < -2.5 && luck < 0.035 + 0.12 * soft((e + 14) / 12) && !heads.some(([a, b, rx, ry]) => Math.hypot((x - a) / (rx * 1.1), (y - b) / (ry * 1.1)) < 1)) list.push([x, y, 0.4 + 0.75 * size ** 2]);
  }
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,0.6)';
  g.beginPath();
  for (const [x, y, r] of list) {
    g.moveTo(x + r * 0.92, y);
    g.ellipse(x, y, r * 0.92, r, 0, 0, Math.PI * 2);
  }
  g.fill();
  g.globalCompositeOperation = 'source-over';
  for (const [x, y, r] of list) bead(g, x, y, r, r * 1.08, 0.85);
}

/** A run of water, wide where it leaves a wipe, or `loose` on the open pane, from nothing: it wanders as it goes, clears the breath behind it, leaves small drops, and ends in a heavy one. */
function drip(g: CanvasRenderingContext2D, [x, y0, long]: Drip, m: Field, h: number, loose: boolean) {
  let y = y0;
  while (y < h && at(m, x, y) < -0.5) y += 1;
  const end = Math.min(h - 6, y + long);
  if (end - y < 8) return;
  const next = seeded(Math.round(x * 13 + y0 * 7) + 5);
  const wide = 1.15 + next() * 0.55;
  const [p, q] = [next() * 6, next() * 6];
  const n = Math.max(8, Math.round((end - y) / 2));
  const line = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    const s = t * (end - y);
    // Wide where it leaves the wipe, then thin, and as wide as its drop at the foot.
    return [x + (Math.sin(s / 9 + p) + 0.6 * Math.sin(s / 4.3 + q) - Math.sin(p) - 0.6 * Math.sin(q)) * 0.75 * soft(s / 10), y - 2 + ((end - y + 2) * i) / n, wide * (0.72 + 0.22 * Math.sin(s / 5 + q) + 0.45 * t) * (loose ? soft(s / 14) : 1) + (loose ? 0 : 2.2 * soft(1 - s / 7) ** 2)] as const;
  });
  const track = (grow: number, a: -1 | 1, b: -1 | 1) => {
    g.beginPath();
    for (const [u, v, r] of line) g.lineTo(u + a * (r + (a === b ? 0 : grow)), v);
    for (const [u, v, r] of [...line].reverse()) g.lineTo(u + b * (r + (a === b ? -grow : grow)), v);
    g.fill();
  };
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = 'rgba(0,0,0,0.42)';
  track(0.45, -1, 1);
  track(0, -1, 1);
  g.fillStyle = 'rgba(0,0,0,0.5)';
  track(-0.35, -1, 1);
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = 'rgba(20,30,40,0.22)';
  track(0.55, -1, -1);
  g.fillStyle = 'rgba(246,250,253,0.4)';
  track(0.45, 1, 1);
  for (const [u, v] of line) if (v > y + 8 && v < end - 9 && next() < 0.16) bead(g, u + (next() - 0.5) * 0.6, v, 0.8 + next() * 0.5, 0.9 + next() * 0.7, 0.8);
  const [u, , r] = line[n];
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  g.beginPath();
  g.ellipse(u, end, r * 1.4, r * 1.85, 0, 0, Math.PI * 2);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  bead(g, u, end, r * 1.5, r * 1.95);
}

/** What is left of the breath when the pane has cleared but for its corners: wisps that thin out to nothing. As a mask, and as a field for the runs and the drops. */
function wispsOf(s: Extract<Wipe, { corners: number }>, heads: Head[], w: number, h: number): { mask: HTMLCanvasElement; m: Field } {
  const cols = Math.ceil((w + PAD * 2) / STEP) + 2;
  const rows = Math.ceil((h + PAD * 2) / STEP) + 2;
  const m: Field = { v: new Float32Array(cols * rows), cols, rows };
  const mask = canvas(cols, rows);
  const g = mask.getContext('2d')!;
  const d = g.createImageData(cols, rows);
  const rough = groundOf();
  const c = s.corners * 2.6;
  for (let j = 0, i = 0; j < rows; j++) for (let k = 0; k < cols; k++, i++) {
    const [x, y] = [k * STEP - PAD, j * STEP - PAD];
    const [u, v] = [Math.max(0, 1 - Math.max(0, Math.min(x, w - x)) / c), Math.max(0, 1 - Math.max(0, Math.min(y, h - y)) / c)];
    const n = rough[((j * 3 + 40) & 255) * GROUND + ((k * 2) & 255)];
    let t = Math.max(u * v, s.foot ? 0.62 * soft(1 - (h - y) / (s.foot * (1.7 + 0.8 * n))) : 0);
    t *= 1 + 0.7 * n;
    for (const [a, b, rx, ry] of heads) t *= soft((Math.hypot((x - a) / rx, (y - b) / ry) - 1.05) / 0.5);
    const al = soft((t - 0.06) / 0.5);
    d.data[i * 4 + 3] = 255 * al;
    m.v[i] = Math.min(FAR, (al - 0.3) * 24);
  }
  g.putImageData(d, 0, 0);
  return { mask, m };
}

const ids = new WeakMap<object, number>();
let last = 0;
const idOf = (el: object) => ids.get(el) ?? (ids.set(el, ++last), last);
const layers = new Map<string, HTMLCanvasElement>();

/** The fog of one photo with the wipes cut out of it, kept until others need the room. */
function layerOf(f: Fog, at: Placed, heads: Head[], w: number, h: number): HTMLCanvasElement {
  const key = JSON.stringify([idOf(at.el as object), w, h, ...[at.x, at.y, at.w, at.h].map((v) => Math.round(v * 100)), heads.map((o) => o.map(Math.round)), f]);
  let c = layers.get(key);
  if (c) {
    layers.delete(key);
    layers.set(key, c);
    return c;
  }
  if (layers.size >= KEEP) {
    const old = layers.keys().next().value!;
    c = layers.get(old);
    layers.delete(old);
  }
  c ??= canvas(1, 1);
  // Setting the size also wipes a used one.
  [c.width, c.height] = [Math.round((w + PAD * 2) * S), Math.round((h + PAD * 2) * S)];
  const g = c.getContext('2d')!;
  const tex = textures();
  const all = [-PAD, -PAD, w + PAD * 2, h + PAD * 2] as const;
  const blurry = blurOf(at.el, Math.max(at.w, at.h));
  // The fogged photo, made small: nothing in it is sharp.
  const small = canvas(all[2] / COARSE, all[3] / COARSE);
  const q = small.getContext('2d')!;
  q.imageSmoothingQuality = 'high';
  q.setTransform(small.width / all[2], 0, 0, small.height / all[3], (PAD * small.width) / all[2], (PAD * small.height) / all[3]);
  // A larger copy under it: the photo may end at the box, the layer does not.
  q.drawImage(blurry, at.x - PAD * 2, at.y - PAD * 2, at.w + PAD * 4, at.h + PAD * 4);
  q.drawImage(blurry, at.x, at.y, at.w, at.h);
  if (f.cool) {
    // The hue of the breath, the photo's own light and dark.
    q.globalCompositeOperation = 'color';
    q.globalAlpha = f.cool;
    q.fillStyle = f.col ?? '#C3CED2';
    q.fillRect(...all);
    q.globalCompositeOperation = 'source-over';
    q.globalAlpha = 1;
  }
  // The breath, in its own colour: `k` is how much there is in the middling places.
  const col = rgb(f.col ?? '#C3CED2').join(',');
  const k = f.k ?? 0.4;
  q.fillStyle = `rgba(${col},${k * 0.62})`;
  q.fillRect(...all);
  const veil = canvas(tex.breath.width, tex.breath.height);
  const v = veil.getContext('2d')!;
  v.drawImage(tex.breath, 0, 0);
  v.globalCompositeOperation = 'source-in';
  v.fillStyle = `rgb(${col})`;
  v.fillRect(0, 0, veil.width, veil.height);
  q.globalAlpha = Math.min(1, k * 0.72);
  q.drawImage(veil, ...all);
  g.imageSmoothingQuality = 'high';
  g.drawImage(small, 0, 0, c.width, c.height);
  g.fillStyle = g.createPattern(tex.drops, 'repeat')!;
  g.fillRect(0, 0, c.width, c.height);
  const clear = f.clear ?? [];
  const strokes = clear.filter((s): s is Exclude<Wipe, { corners: number }> => !('corners' in s));
  let m = strokes.length || f.drips?.length ? fieldOf(strokes, heads, w, h) : undefined;
  if (strokes.length) {
    const [gone, wet] = wipe(g, m!, w);
    g.globalCompositeOperation = 'destination-out';
    g.drawImage(gone, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.drawImage(wet, 0, 0);
  }
  for (const s of clear) if ('corners' in s) {
    const one = wispsOf(s, heads, w, h);
    g.globalCompositeOperation = 'destination-in';
    // A mask's pixel lies round its place.
    g.drawImage(one.mask, (-STEP * S) / 2, (-STEP * S) / 2, one.mask.width * STEP * S, one.mask.height * STEP * S);
    g.globalCompositeOperation = 'source-over';
    if (m) for (let i = 0; i < m.v.length; i++) m.v[i] = Math.min(m.v[i], one.m.v[i]);
    else m = one.m;
  }
  g.setTransform(S, 0, 0, S, PAD * S, PAD * S);
  scatter(g, m, heads, w, h);
  if (m) for (const d of f.drips ?? []) drip(g, d, m, h, !strokes.length);
  layers.set(key, c);
  return c;
}

type Face = { x: number; y: number; w: number; h: number };
/** Lays the fog over a photo just drawn in a `w` × `h` box, origin at its middle. `at`: from the box's top left corner. `faces`: in shares of the photo, brow to chin. */
export function layFog(ctx: CanvasRenderingContext2D, f: Fog, at: Placed, w: number, h: number, faces: Face[] = []) {
  // Hair, ears and neck too, as in place.ts.
  const heads = faces.map((o): Head => [at.x + (o.x + o.w / 2) * at.w, at.y + (o.y + o.h * 0.375) * at.h, o.w * at.w * 0.64, o.h * at.h * 0.725]);
  const c = layerOf(f, at, heads, w, h);
  const was = ctx.imageSmoothingQuality;
  ctx.imageSmoothingQuality = 'low';
  ctx.drawImage(c, -w / 2 - PAD, -h / 2 - PAD, w + PAD * 2, h + PAD * 2);
  ctx.imageSmoothingQuality = was;
}

type Pane0 = Placed & { px: number; py: number };
const panes = new WeakMap<object, Map<number, Pane0>>();
/** Remembers where slide `i`'s fogged photo lies on it, for the words wiped into it. */
export function keepPane(ctx: CanvasRenderingContext2D, i: number, at: Placed, p: { x: number; y: number }) {
  let m = panes.get(ctx);
  if (!m) panes.set(ctx, (m = new Map()));
  m.set(i, { ...at, px: p.x, py: p.y });
}
/** Units of photo kept round a word's room, for letters that reach out of it. */
const SPARE = 40;
const seen = new Map<string, HTMLCanvasElement>();
/** The sharp photo behind the glass, darker, as a paint for the letters of a word at (x, y): it lies where the photo does. */
export function throughFog(ctx: CanvasRenderingContext2D, i: number, w: { x: number; y: number; w: number; size: number; lines?: number }): CanvasPattern | null {
  const p = panes.get(ctx)?.get(i);
  if (!p) return null;
  const up = w.size * 1.2;
  const [wide, tall] = [w.w * 2 + SPARE * 2, up + w.size * 1.1 * (w.lines ?? 1) + SPARE];
  const [dx, dy] = [p.px + p.x - w.x + w.w + SPARE, p.py + p.y - w.y + up];
  const key = [idOf(p.el as object), wide, tall, ...[dx, dy, p.w, p.h].map((v) => Math.round(v * 10))].join();
  let c = seen.get(key);
  if (!c) {
    c = canvas(wide * 2, tall * 2);
    const g = c.getContext('2d')!;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = '#26343F';
    g.fillRect(0, 0, wide, tall);
    g.drawImage(p.el, dx, dy, p.w, p.h);
    g.fillStyle = 'rgba(12,24,34,0.5)';
    g.fillRect(0, 0, wide, tall);
    if (seen.size >= 4) seen.delete(seen.keys().next().value!);
    seen.set(key, c);
  }
  const out = ctx.createPattern(c, 'no-repeat');
  out?.setTransform({ a: 0.5, b: 0, c: 0, d: 0.5, e: -(w.w + SPARE), f: -up });
  return out;
}

const isNum = (v: unknown, min: number, max: number) => typeof v === 'number' && v >= min && v <= max;
const isAt = (v: unknown) => Array.isArray(v) && v.length === 2 && isNum(v[0], -360, 720) && isNum(v[1], -450, 900);

/** What is wrong with a photo's fog, in plain words. */
export function fogFaults(p: Record<string, unknown>): string[] {
  if (p.fog === undefined) return [];
  const f = p.fog as Record<string, unknown>;
  if (!f || typeof f !== 'object' || Array.isArray(f)) return ['"fog" must be a { … } with "col", "k" and "clear".'];
  const out: string[] = [];
  if (p.frame !== 'full' && p.frame !== 'thin') out.push('"fog" needs the frame full or thin.');
  if (p.blur) out.push('"fog" already blurs what is not wiped, remove "blur".');
  for (const k of Object.keys(f)) if (!['col', 'k', 'clear', 'drips', 'cool', 'stops'].includes(k)) out.push(`"fog.${k}" is not a field of fog, remove it or fix its spelling.`);
  if (f.col !== undefined && !(typeof f.col === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(f.col))) out.push('"fog.col" must be a colour like "#C3CED2".');
  if (f.k !== undefined && !isNum(f.k, 0.1, 0.9)) out.push('"fog.k" must be a number from 0.1 to 0.9.');
  if (f.cool !== undefined && !isNum(f.cool, 0, 1)) out.push('"fog.cool" must be a number from 0 to 1.');
  if (f.stops !== undefined && typeof f.stops !== 'boolean') out.push('"fog.stops" must be true or false.');
  if (f.drips !== undefined && !(Array.isArray(f.drips) && f.drips.length <= 5 && f.drips.every((d) => Array.isArray(d) && d.length === 3 && isNum(d[0], 0, 360) && isNum(d[1], 0, 450) && isNum(d[2], 10, 90)))) out.push('"fog.drips" must be a list of up to 5 drips like [120, 260, 40]: x, y and how long (10 to 90).');
  if (f.clear !== undefined && !Array.isArray(f.clear)) return [...out, '"fog.clear" must be a list of wipes.'];
  ((f.clear as unknown[]) ?? []).forEach((s, i) => {
    const w = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    const who = `"fog.clear" ${i + 1}`;
    const own = 'points' in w ? ['points', 'width', 'palm'] : 'circle' in w ? ['circle', 'r'] : 'corners' in w ? ['corners', 'foot'] : undefined;
    if (!own) return out.push(`${who} must be a stroke ("points" and "width") a patch ("circle" and "r") or "corners".`);
    for (const k of Object.keys(w)) if (!own.includes(k)) out.push(`${who}: "${k}" does not belong to ${own[0]}, remove it.`);
    if (own[0] === 'points') {
      if (!Array.isArray(w.points) || w.points.length < 2 || !w.points.every((v) => isAt(v) || (Array.isArray(v) && v.length === 3 && isAt(v.slice(0, 2)) && isNum(v[2], 4, 400)))) out.push(`${who}: "points" must be 2 or more places like [180, 200], or [180, 200, 30] with a width of its own.`);
      if (w.palm !== undefined && typeof w.palm !== 'boolean') out.push(`${who}: "palm" must be true or false.`);
      if (!isNum(w.width, 4, 400)) out.push(`${who}: "width" must be a number from 4 to 400.`);
    } else if (own[0] === 'corners') {
      if (!isNum(w.corners, 20, 140)) out.push(`${who}: "corners" must be a number from 20 to 140.`);
      if (w.foot !== undefined && !isNum(w.foot, 0, 120)) out.push(`${who}: "foot" must be a number from 0 to 120.`);
    } else {
      if (!isAt(w.circle)) out.push(`${who}: "circle" must be its middle, like [180, 200].`);
      if (!isNum(w.r, 4, 400)) out.push(`${who}: "r" must be a number from 4 to 400.`);
    }
  });
  return out;
}

type Pane = { x: number; y: number; w: number; fog?: Fog };
/**
 * Slides are added, taken out and moved, so any two can meet: a stroke that crosses a join does it at one height and width on every
 * slide, level, and every fogged slide has it on each side that meets another. `slides`: the photos of each. Only for faultless photos.
 */
export function fogJoinFaults(slides: Pane[][], bar = false): string[] {
  const out: string[] = [];
  if (!bar) slides.forEach((panes, i) => panes.some((p) => p.fog?.stops) && out.push(`Slide ${i + 1}: "fog.stops" needs "join": { "kind": "bar" }, or the stroke is cut in the open.`));
  const n = slides.length;
  type Cross = { slide: number; side: 'left' | 'right'; y: number; width: number };
  const found: Cross[] = [];
  slides.forEach((panes, slide) => panes.forEach((p) => (p.fog?.clear ?? []).forEach((s) => {
    // A pane wiped to its sides is open there at every height.
    if ('corners' in s) return;
    for (const side of ['left', 'right'] as const) {
      if (side === 'left' ? slide === 0 : slide === n - 1) continue;
      const edge = side === 'left' ? 0 : SLIDE_W;
      /** Units past the join (above 0) or before it. */
      const past = (x: number) => (side === 'left' ? edge - x - p.x : x + p.x - edge);
      if ('circle' in s) {
        if (past(s.circle[0]) + s.r > 0) out.push(`Slide ${slide + 1}: a wiped circle reaches over the ${side} join, where it would be cut. Keep it inside the slide.`);
        continue;
      }
      // A palm's pass ends at its last point, any other stroke has a round end past it.
      const reach = (v?: number) => (s.palm ? 0 : (v ?? s.width) / 2);
      if (!s.points.some(([x, , v]) => past(x) + reach(v) > 0)) continue;
      const list = past(s.points[0][0]) > past(s.points[s.points.length - 1][0]) ? s.points : [...s.points].reverse();
      const [a, b] = list;
      if (past(a[0]) < s.width / 2 || past(b[0]) > -LEVEL || a[1] !== b[1] || [a, b].some(([, , v]) => v !== undefined && v !== s.width) || list.slice(1).some(([x, , v]) => past(x) + reach(v) > 0 && past(x) > -LEVEL))
        out.push(`Slide ${slide + 1}: a wiped stroke must cross the ${side} join level: end it ${s.width / 2} or more past the join, with the point before that at the same height and ${LEVEL} or more inside.`);
      else found.push({ slide, side, y: a[1] + p.y, width: s.width });
    }
  })));
  if (!found.length || out.length) return out;
  const { y, width } = found[0];
  for (const c of found) if (c.y !== y || c.width !== width) out.push(`Slide ${c.slide + 1}: a wiped stroke crosses the ${c.side} join at height ${c.y}, ${c.width} wide; slide ${found[0].slide + 1} has ${y} and ${width}. Use one height and width on all slides.`);
  slides.forEach((panes, slide) => {
    if (!panes.some((p) => p.fog) || panes.some((p) => p.fog?.stops || p.fog?.clear?.some((s) => 'corners' in s))) return;
    for (const side of ['left', 'right'] as const)
      if (!(side === 'left' ? slide === 0 : slide === n - 1) && !found.some((c) => c.slide === slide && c.side === side)) out.push(`Slide ${slide + 1}: other slides wipe across the joins, so this one needs a stroke over its ${side} join too, at height ${y}, ${width} wide.`);
  });
  return out;
}
