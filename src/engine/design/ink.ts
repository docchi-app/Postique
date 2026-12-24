/* Ink print: a photo as a press would lay it on paper. One recoloured copy per photo and colours, made once and kept; blending or pixels only, as iPhones have no canvas filters. */
import type { Img } from '../types';
import type { PhotoPart } from './types';

/** Longest side of a copy: a photo over one and a half saved slides stays sharp. */
const SIDE = 1620;
/** Copies kept per photo: a design prints one photo in one or two ways. */
const KEEP = 3;
const kept = new WeakMap<object, Map<string, HTMLCanvasElement>>();

export const rgb = (hex: string): [number, number, number] => {
  const h = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
};

/** Grey level → 0 (all ink) … 1 (bare paper). Stretched to the photo's own darkest and lightest parts, then steeper in the middle: a dull, yellow room still prints with real blacks. */
function curveOf(px: Uint8ClampedArray, steep: number): Float32Array {
  const count = new Uint32Array(256);
  let n = 0;
  for (let i = 0; i < px.length; i += 28, n++) count[(px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8]++;
  const at = (share: number) => {
    let sum = 0;
    for (let v = 0; v < 256; v++) if ((sum += count[v]) >= n * share) return v;
    return 255;
  };
  // A nearly plain photo is not torn apart into noise.
  let [lo, hi] = [at(0.02), at(0.97)];
  if (hi - lo < 90) [lo, hi] = [Math.max(0, (lo + hi) / 2 - 45), Math.min(255, (lo + hi) / 2 + 45)];
  return Float32Array.from({ length: 256 }, (_, v) => {
    const x = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
    return x + (x * x * (3 - 2 * x) - x) * steep;
  });
}

/** Lines of dots across the photo's shorter side, and how much of the print is dots (the rest is the plain tone, so faces stay faces). */
const [LINES, DOTS] = [165, 0.6];
/** Shadows opened before the dots: how light a dark place becomes (0 = as it was), and how fine the map of dark places is (cells across the shorter side). */
const [OPEN, CELLS] = [0.34, 14];
/** The photo's lightness around each cell, 0 … 1, softly blurred. A dark face or a room's dark corner is then lifted as a whole, and its eyes keep their contrast. */
function around(px: Uint8ClampedArray, w: number, h: number, curve: Float32Array) {
  const size = Math.min(w, h) / CELLS;
  const [cw, ch] = [Math.ceil(w / size) + 1, Math.ceil(h / size) + 1];
  const [sum, n] = [new Float32Array(cw * ch), new Float32Array(cw * ch)];
  for (let y = 0; y < h; y += 3)
    for (let x = 0; x < w; x += 3) {
      const [i, q] = [(y * w + x) * 4, Math.round(y / size) * cw + Math.round(x / size)];
      sum[q] += curve[(px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8];
      n[q]++;
    }
  const cell = sum.map((v, q) => v / Math.max(1, n[q]));
  const at = cell.map((_, q) => {
    const [x, y] = [q % cw, Math.floor(q / cw)];
    let [s, k] = [0, 0];
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const [X, Y] = [x + dx, y + dy];
        if (X < 0 || Y < 0 || X >= cw || Y >= ch || !n[Y * cw + X]) continue;
        const m = (2 - Math.abs(dx)) * (2 - Math.abs(dy));
        s += cell[Y * cw + X] * m;
        k += m;
      }
    return k ? s / k : 1;
  });
  return { at, cw, size };
}

/** A poster's coarse print: dots at 45° that grow with the dark. */
function screen(px: Uint8ClampedArray, w: number, h: number, curve: Float32Array, dark: number[], light: number[]) {
  const f = (Math.PI * 2) / (Math.min(w, h) / LINES) / Math.SQRT2;
  const wave = Float32Array.from({ length: w + h }, (_, n) => Math.cos(n * f));
  const { at, cw, size } = around(px, w, h, curve);
  for (let y = 0, i = 0; y < h; y++) {
    const [cy, ty] = [Math.floor(y / size), (y / size) % 1];
    for (let x = 0; x < w; x++, i += 4) {
      const [q0, tx] = [cy * cw + Math.floor(x / size), (x / size) % 1];
      const near = (at[q0] * (1 - tx) + at[q0 + 1] * tx) * (1 - ty) + (at[q0 + cw] * (1 - tx) + at[q0 + cw + 1] * tx) * ty;
      const deep = Math.min(1, Math.max(0, (0.5 - near) / 0.35));
      const u = curve[(px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8];
      // Poster ink lies thick: a little darker than the photo.
      const v = Math.min(1, u + deep * OPEN * 4 * u * (1 - u)) ** 1.3;
      const dot = Math.min(1, Math.max(0, (v - 0.5 + (wave[x + y] + wave[Math.abs(x - y)]) * 0.25) * 2.6 + 0.5));
      const k = v * (1 - DOTS) + dot * DOTS;
      for (let q = 0; q < 3; q++) px[i + q] = dark[q] + (light[q] - dark[q]) * k;
    }
  }
}

/** How much of the way a dull photo is brought to a clean white and black, and how dull (its light end in the weakest colour, and its dark end) it must be. */
const [LIFT, DULL, GREY] = [0.8, 225, 40];
/** Each colour stretched on its own, so a yellow room loses its yellow; a photo with a clean white and black gets no tables. */
function liftOf(px: Uint8ClampedArray): Uint8ClampedArray[] | undefined {
  const ends = [0, 1, 2].map((k) => {
    const count = new Uint32Array(256);
    let n = 0;
    for (let i = k; i < px.length; i += 28, n++) count[px[i]]++;
    const at = (share: number) => {
      let sum = 0;
      for (let v = 0; v < 256; v++) if ((sum += count[v]) >= n * share) return v;
      return 255;
    };
    return [at(0.01), at(0.98)];
  });
  if (Math.min(...ends.map((e) => e[1])) >= DULL && Math.min(...ends.map((e) => e[0])) <= GREY) return undefined;
  return ends.map(([lo, hi]) => {
    // A night or a plain wall is not torn apart into noise.
    const room = Math.max(120, hi - lo);
    return Uint8ClampedArray.from({ length: 256 }, (_, v) => v + (6 + ((v - lo) / room) * 244 - v) * LIFT);
  });
}

type Print = Pick<PhotoPart, 'lift' | 'ink' | 'tint' | 'light' | 'bw' | 'onto' | 'pasted'>;
/** Does this photo need a recoloured copy? */
export const isInked = (p: Print) => !!(p.lift || p.ink || p.tint || p.light || (p.onto && p.bw));

/** The photo as printed: `ink` (two colours), or grey (`bw` with `onto`), then `tint` over it, then `light`. */
export function inked(img: Img | undefined, p: Print): Img | undefined {
  if (!img || img.ph || !isInked(p)) return img;
  const key = JSON.stringify([p.ink, p.tint, !p.ink && p.onto && p.bw, p.light, ...(p.pasted ? ['screen'] : []), ...(p.lift ? ['lift'] : [])]);
  let copies = kept.get(img.el as object);
  if (!copies) kept.set(img.el as object, (copies = new Map()));
  let c = copies.get(key);
  if (!c) {
    // The real picture's size: a preview's photo can be smaller than `w` × `h` say.
    const el = img.el as { width?: number; height?: number };
    const [ew, eh] = [el.width || img.w, el.height || img.h];
    // A screen needs room for its dots, so a small photo is made larger.
    const s = p.pasted ? SIDE / Math.max(ew, eh) : Math.min(1, SIDE / Math.max(ew, eh));
    c = document.createElement('canvas');
    [c.width, c.height] = [Math.max(1, Math.round(ew * s)), Math.max(1, Math.round(eh * s))];
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(img.el, 0, 0, c.width, c.height);
    if (p.lift) {
      const d = g.getImageData(0, 0, c.width, c.height);
      const tables = liftOf(d.data);
      if (tables) {
        for (let i = 0; i < d.data.length; i += 4) for (let k = 0; k < 3; k++) d.data[i + k] = tables[k][d.data[i + k]];
        g.putImageData(d, 0, 0);
      }
    }
    if (p.ink || (p.onto && p.bw)) {
      const [dark, light] = (p.ink ?? ['#000000', '#ffffff']).map(rgb);
      const d = g.getImageData(0, 0, c.width, c.height);
      const px = d.data;
      const curve = curveOf(px, p.ink ? 0.85 : 0.25);
      const table = [0, 1, 2].map((k) => Uint8ClampedArray.from(curve, (x) => dark[k] + (light[k] - dark[k]) * x));
      if (p.pasted) screen(px, c.width, c.height, curve, dark, light);
      else for (let i = 0; i < px.length; i += 4) {
        const v = (px[i] * 77 + px[i + 1] * 150 + px[i + 2] * 29) >> 8;
        px[i] = table[0][v];
        px[i + 1] = table[1][v];
        px[i + 2] = table[2][v];
      }
      g.putImageData(d, 0, 0);
    }
    if (p.tint) {
      g.globalCompositeOperation = 'color';
      g.globalAlpha = p.tint[1];
      g.fillStyle = p.tint[0];
      g.fillRect(0, 0, c.width, c.height);
    }
    if (p.light) {
      g.globalCompositeOperation = 'multiply';
      g.globalAlpha = 1;
      const f = g.createLinearGradient(0, 0, 0, c.height);
      f.addColorStop(0, p.light[0]);
      f.addColorStop(0.72, p.light[1]);
      g.fillStyle = f;
      g.fillRect(0, 0, c.width, c.height);
    }
    if (copies.size >= KEEP) copies.delete(copies.keys().next().value!);
    copies.set(key, c);
  }
  return { ...img, el: c, of: img };
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const isHex = (v: unknown) => typeof v === 'string' && HEX.test(v);
/** What is wrong with a photo's ink fields, in plain words. */
export function inkFaults(p: Record<string, unknown>): string[] {
  const out: string[] = [];
  if (p.ink !== undefined && !(Array.isArray(p.ink) && p.ink.length === 2 && p.ink.every(isHex))) out.push('"ink" must be two colours like ["#A3271F", "#E9DFC8"], the dark one first.');
  if (p.tint !== undefined && !(Array.isArray(p.tint) && p.tint.length === 2 && isHex(p.tint[0]) && typeof p.tint[1] === 'number' && p.tint[1] > 0 && p.tint[1] <= 1)) out.push('"tint" must be a colour and how much of it, like ["#C98A5A", 0.3].');
  if (p.light !== undefined && !(Array.isArray(p.light) && p.light.length === 2 && p.light.every(isHex))) out.push('"light" must be two pale colours like ["#D6E4EE", "#FBE0BE"], the sky first, then the horizon.');
  if (p.ink && p.bw) out.push('"ink" and "bw" are two ways to print, keep one.');
  if (p.onto && !['full', 'thin', 'circle', 'arch'].includes(p.frame as string)) out.push('"onto" prints a photo into the paper, so it needs a frame with no white border: full or thin.');
  return out;
}
