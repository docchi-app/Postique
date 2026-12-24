/* Fogged glass over a photo: breath on a cold window, wiped clear by a finger. Pixels and blending only, as iPhones have no canvas filters. */
import { SLIDE_W } from '../types';
import { resize } from '../resize';
import { seeded } from '../../templates/wave0/kit';
import { rgb } from './ink';

/** One wipe, in units from the photo's top left corner: a smooth stroke through `points`, `width` wide, or a round patch. */
export type Wipe = { points: [x: number, y: number][]; width: number } | { circle: [x: number, y: number]; r: number };
/** `col`: the breath's colour, `k`: how much of it (0…1), `clear`: what is wiped. */
export type Fog = { col?: string; k?: number; clear?: Wipe[] };
/** Where the sharp photo lies in its box (from the box's top left corner), and the picture it was drawn from. */
export type Placed = { el: CanvasImageSource; x: number; y: number; w: number; h: number };

/** The wiped glass is a little darker than the photo. */
export const WIPED = 0.26;
/** Pixels per unit of a kept layer; fixed from the photo's own corner, so a slide drawn alone gets the same layer. */
const S = 2;
/** The layer runs past the box, so no edge of it shows. */
const PAD = 4;
/** The blur, in units, and the longest side of the small copy it is done on. */
const BLUR = 9;
const SMALL = 176;
/** How soft a wiped edge is, in units. */
const EDGE = 2;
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
  g.imageSmoothingQuality = 'high';
  g.drawImage(resize(el, w, h, SMALL * 2).el, 0, 0, c.width, c.height);
  const d = g.getImageData(0, 0, c.width, c.height);
  boxes(d.data, c.width, c.height, (BLUR * Math.max(c.width, c.height)) / Math.exp(step / 50));
  g.putImageData(d, 0, 0);
  if (m.size >= 3) m.delete(m.keys().next().value!);
  m.set(step, c);
  return c;
}

/** The breath itself, white on clear: uneven patches, thicker towards the cold edges and the foot. Coloured when it is laid on. */
let breath: HTMLCanvasElement | undefined;
/** The finest drops, too small to see one by one. */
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
    drops = canvas(256, 256);
    const g = drops.getContext('2d')!;
    const d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) {
      const v = next();
      const c = v > 0.5 ? 255 : 30;
      d.data.set([c, c, c, 22 * Math.abs(v - 0.5) * 2], i);
    }
    g.putImageData(d, 0, 0);
  }
  return { breath, drops };
}

type Dab = [x: number, y: number, r: number];
/** How uneven a finger's edge is, in units: long slow waves, never a ripple. `s`: units along the edge. */
const wave = (s: number, seed: number) => Math.sin(s / 31 + seed) * 0.6 + Math.sin(s / 13 + seed * 2.7) * 0.4;

/** A wipe as round dabs so close together that their edge is one line. It runs softly through the points, a little uneven, but true near the sides `0` and `w`, where it meets the next slide's. */
function dabsOf(s: Wipe, w: number): Dab[] {
  if ('circle' in s) {
    const [x, y] = s.circle;
    const uneven = Math.min(1.6, s.r * 0.05);
    // Dabs round the middle, each reaching a little more or less far out.
    return Array.from({ length: 24 }, (_, i) => {
      const t = (i / 24) * Math.PI * 2;
      const off = s.r * 0.12 + uneven * Math.sin(t * 2 + x) * 0.6 + uneven * 0.4 * Math.sin(t * 3 + y);
      return [x + Math.cos(t) * off, y + Math.sin(t) * off, s.r * 0.88];
    });
  }
  const { points: p, width } = s;
  const r = width / 2;
  const gap = Math.sqrt(r * 0.24);
  const uneven = Math.min(2.2, width * 0.035);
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
      out.push([x, at(1) + u * wave(run, seed), r + u * wave(run, seed + 40) - u * 0.4]);
    }
  }
  return out;
}

/** Takes the fog off along a wipe. The edge is a ramp of thin steps; each takes the same share of what was there. */
function wipe(g: CanvasRenderingContext2D, s: Wipe, w: number) {
  const N = 9;
  const dabs = dabsOf(s, w);
  const left = (t: number) => 1 - t * t * (3 - 2 * t);
  for (let i = 0; i < N; i++) {
    // From just outside to just inside: after step i, a share of left((i + 1) / N) stays.
    g.globalAlpha = 1 - left((i + 1) / N) / left(i / N);
    const grow = EDGE * (0.5 - (i + 0.5) / N);
    g.beginPath();
    for (const [x, y, r] of dabs) {
      g.moveTo(x + r + grow, y);
      g.arc(x, y, r + grow, 0, Math.PI * 2);
    }
    g.fill();
  }
  g.globalAlpha = 1;
}

const ids = new WeakMap<object, number>();
let last = 0;
const idOf = (el: object) => ids.get(el) ?? (ids.set(el, ++last), last);
const layers = new Map<string, HTMLCanvasElement>();

/** The fog of one photo with the wipes cut out of it, kept until others need the room. */
function layerOf(f: Fog, at: Placed, w: number, h: number): HTMLCanvasElement {
  const key = JSON.stringify([idOf(at.el as object), w, h, ...[at.x, at.y, at.w, at.h].map((v) => Math.round(v * 100)), f]);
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
  g.imageSmoothingQuality = 'high';
  g.setTransform(S, 0, 0, S, PAD * S, PAD * S);
  const all = [-PAD, -PAD, w + PAD * 2, h + PAD * 2] as const;
  const soft = blurOf(at.el, Math.max(at.w, at.h));
  // A larger copy under it: the photo may end at the box, the layer does not.
  g.drawImage(soft, at.x - PAD * 2, at.y - PAD * 2, at.w + PAD * 4, at.h + PAD * 4);
  g.drawImage(soft, at.x, at.y, at.w, at.h);
  // The breath, in its own colour: `k` is how much there is in the middling places.
  const col = rgb(f.col ?? '#C3CED2').join(',');
  const k = f.k ?? 0.4;
  g.fillStyle = `rgba(${col},${k * 0.62})`;
  g.fillRect(...all);
  const veil = canvas(tex.breath.width, tex.breath.height);
  const v = veil.getContext('2d')!;
  v.drawImage(tex.breath, 0, 0);
  v.globalCompositeOperation = 'source-in';
  v.fillStyle = `rgb(${col})`;
  v.fillRect(0, 0, veil.width, veil.height);
  g.globalAlpha = Math.min(1, k * 0.72);
  g.drawImage(veil, ...all);
  g.globalAlpha = 1;
  // One drop a pixel of the layer.
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = g.createPattern(tex.drops, 'repeat')!;
  g.fillRect(0, 0, c.width, c.height);
  g.setTransform(S, 0, 0, S, PAD * S, PAD * S);
  g.globalCompositeOperation = 'destination-out';
  g.fillStyle = '#000';
  for (const s of f.clear ?? []) wipe(g, s, w);
  g.globalCompositeOperation = 'source-over';
  layers.set(key, c);
  return c;
}

/** Lays the fog over a photo just drawn in a `w` × `h` box, origin at its middle. `at`: from the box's top left corner. */
export function layFog(ctx: CanvasRenderingContext2D, f: Fog, at: Placed, w: number, h: number) {
  const c = layerOf(f, at, w, h);
  ctx.drawImage(c, -w / 2 - PAD, -h / 2 - PAD, w + PAD * 2, h + PAD * 2);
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
  for (const k of Object.keys(f)) if (!['col', 'k', 'clear'].includes(k)) out.push(`"fog.${k}" is not a field of fog, remove it or fix its spelling.`);
  if (f.col !== undefined && !(typeof f.col === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(f.col))) out.push('"fog.col" must be a colour like "#C3CED2".');
  if (f.k !== undefined && !isNum(f.k, 0.1, 0.9)) out.push('"fog.k" must be a number from 0.1 to 0.9.');
  if (f.clear !== undefined && !Array.isArray(f.clear)) return [...out, '"fog.clear" must be a list of wipes.'];
  ((f.clear as unknown[]) ?? []).forEach((s, i) => {
    const w = (s && typeof s === 'object' ? s : {}) as Record<string, unknown>;
    const who = `"fog.clear" ${i + 1}`;
    const own = 'points' in w ? ['points', 'width'] : 'circle' in w ? ['circle', 'r'] : undefined;
    if (!own) return out.push(`${who} must be a stroke ("points" and "width") or a patch ("circle" and "r").`);
    for (const k of Object.keys(w)) if (!own.includes(k)) out.push(`${who}: "${k}" does not belong to ${own[0]}, remove it.`);
    if (own[0] === 'points') {
      if (!Array.isArray(w.points) || w.points.length < 2 || !w.points.every(isAt)) out.push(`${who}: "points" must be 2 or more places like [180, 200].`);
      if (!isNum(w.width, 4, 400)) out.push(`${who}: "width" must be a number from 4 to 400.`);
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
export function fogJoinFaults(slides: Pane[][]): string[] {
  const out: string[] = [];
  const n = slides.length;
  type Cross = { slide: number; side: 'left' | 'right'; y: number; width: number };
  const found: Cross[] = [];
  slides.forEach((panes, slide) => panes.forEach((p) => (p.fog?.clear ?? []).forEach((s) => {
    for (const side of ['left', 'right'] as const) {
      if (side === 'left' ? slide === 0 : slide === n - 1) continue;
      const edge = side === 'left' ? 0 : SLIDE_W;
      /** Units past the join (above 0) or before it. */
      const past = (x: number) => (side === 'left' ? edge - x - p.x : x + p.x - edge);
      if ('circle' in s) {
        if (past(s.circle[0]) + s.r > 0) out.push(`Slide ${slide + 1}: a wiped circle reaches over the ${side} join, where it would be cut. Keep it inside the slide.`);
        continue;
      }
      if (!s.points.some(([x]) => past(x) + s.width / 2 > 0)) continue;
      const list = past(s.points[0][0]) > past(s.points[s.points.length - 1][0]) ? s.points : [...s.points].reverse();
      const [a, b] = list;
      if (past(a[0]) < s.width / 2 || past(b[0]) > -LEVEL || a[1] !== b[1] || list.slice(1).some(([x]) => past(x) + s.width / 2 > 0 && past(x) > -LEVEL))
        out.push(`Slide ${slide + 1}: a wiped stroke must cross the ${side} join level: end it ${s.width / 2} or more past the join, with the point before that at the same height and ${LEVEL} or more inside.`);
      else found.push({ slide, side, y: a[1] + p.y, width: s.width });
    }
  })));
  if (!found.length || out.length) return out;
  const { y, width } = found[0];
  for (const c of found) if (c.y !== y || c.width !== width) out.push(`Slide ${c.slide + 1}: a wiped stroke crosses the ${c.side} join at height ${c.y}, ${c.width} wide; slide ${found[0].slide + 1} has ${y} and ${width}. Use one height and width on all slides.`);
  slides.forEach((panes, slide) => {
    if (!panes.some((p) => p.fog)) return;
    for (const side of ['left', 'right'] as const)
      if (!(side === 'left' ? slide === 0 : slide === n - 1) && !found.some((c) => c.slide === slide && c.side === side)) out.push(`Slide ${slide + 1}: other slides wipe across the joins, so this one needs a stroke over its ${side} join too, at height ${y}, ${width} wide.`);
  });
  return out;
}
