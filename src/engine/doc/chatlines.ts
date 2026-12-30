/*
 * Lines of text in a chat screenshot, found in its pixels (no text reading). Used by "Hide a line" (a tap covers the line under the finger) and by
 * "Blur the first line". All on the device. Sizes are shares of the picture's WIDTH: a chat's text follows the screen width, not the height.
 */
import { onRepaint } from '../repaint';
import type { Img } from '../types';

/** One covered line: x, y, w, h as shares of the whole original picture, so it follows every crop, size and format. */
export type Cover = [number, number, number, number];
type RGB = [number, number, number];

/** The most common colour of some RGBA pixels (a 5-bit bin, then the mean inside it): behind text that is the bubble, never the letters. */
export function commonColour(d: Uint8ClampedArray): RGB {
  const n = new Map<number, [number, number, number, number]>();
  let best: [number, number, number, number] = [1, 255, 255, 255];
  let top = 0;
  for (let i = 0; i < d.length; i += 4) {
    const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
    let b = n.get(k);
    if (!b) n.set(k, (b = [0, 0, 0, 0]));
    b[0]++;
    b[1] += d[i];
    b[2] += d[i + 1];
    b[3] += d[i + 2];
    if (b[0] > top) (top = b[0]), (best = b);
  }
  return [1, 2, 3].map((k) => Math.round(best[k] / best[0])) as RGB;
}

/** The pixels of a band of the picture, `W` wide. */
function band(img: Img, W: number, y: number, h: number) {
  const k = W / img.w;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = Math.max(1, Math.round(h));
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(img.el, 0, y / k, img.w, c.height / k, 0, 0, W, c.height);
  const d = g.getImageData(0, 0, W, c.height).data;
  c.width = 0;
  return d;
}

/** Runs of true rows. Rows apart by a hair (a dot, a Hindi mark) are one run; a thin run (an underline) joins the one it is nearest to. */
function runsOf(ink: boolean[], W: number): [number, number][] {
  const runs: [number, number][] = [];
  ink.forEach((on, y) => {
    const last = runs.at(-1);
    if (!on) return;
    if (last && y - last[1] <= Math.max(1, W * 0.003)) last[1] = y + 1;
    else runs.push([y, y + 1]);
  });
  for (let i = 0; i < runs.length; i++) {
    const [a, b] = runs[i];
    if (b - a >= W * 0.01) continue;
    const up = i ? a - runs[i - 1][1] : 1e9;
    const down = i + 1 < runs.length ? runs[i + 1][0] - b : 1e9;
    if (Math.min(up, down) > W * 0.012) continue;
    if (up <= down) runs[i - 1][1] = b;
    else runs[i + 1][0] = a;
    runs.splice(i--, 1);
  }
  return runs;
}

/** The line of text at (fx, fy), shares of the whole picture, over the width of its bubble; with no line there, a band one text line high around the tap. */
export function lineAt(img: Img, fx: number, fy: number): Cover {
  const W = Math.round(Math.min(1080, img.w));
  const H = (img.h * W) / img.w;
  const REACH = Math.round(W * 0.2);
  const y0 = Math.max(0, Math.floor(fy * H) - REACH);
  const h = Math.max(1, Math.min(Math.floor(H) - y0, 2 * REACH));
  const d = band(img, W, y0, h);
  const px = Math.max(0, Math.min(W - 1, Math.round(fx * W)));
  const py = Math.max(0, Math.min(h - 1, Math.round(fy * H) - y0));
  // the bubble's colour: what most of the small area round the finger is
  const r = Math.round(W * 0.035);
  const near: number[] = [];
  for (let y = Math.max(0, py - r); y < Math.min(h, py + r); y++) for (let x = Math.max(0, px - r); x < Math.min(W, px + r); x++) near.push(...d.subarray((y * W + x) * 4, (y * W + x) * 4 + 4));
  const bg = commonColour(new Uint8ClampedArray(near));
  const off = (x: number, y: number) => {
    const i = (y * W + x) * 4;
    return Math.max(Math.abs(d[i] - bg[0]), Math.abs(d[i + 1] - bg[1]), Math.abs(d[i + 2] - bg[2]));
  };
  // the bubble's sides: walk out from the finger until the bubble's colour is gone for more than a letter's stroke
  const inside = (x: number) => {
    let n = 0;
    let all = 0;
    for (let y = Math.max(0, py - r); y < Math.min(h, py + r); y += 2) (all++, off(x, y) <= 10 && n++);
    return n > all * 0.2;
  };
  const side = (dir: 1 | -1) => {
    let last = px;
    for (let x = px; x >= 0 && x < W && Math.abs(x - last) <= W * 0.02; x += dir) if (inside(x)) last = x;
    return last;
  };
  const L = side(-1);
  const R = side(1) + 1;
  // ink = pixels far from the bubble's colour; a row that is mostly not the bubble is outside it. The rounded corners are left out.
  const inset = Math.min(Math.round(W * 0.018), Math.floor((R - L) / 6));
  const ink: boolean[] = [];
  const out: boolean[] = [];
  for (let y = 0; y < h; y++) {
    let n = 0;
    let same = 0;
    for (let x = L + inset; x < R - inset; x++) {
      const o = off(x, y);
      if (o > 40) n++;
      if (o <= 10) same++;
    }
    out.push(same < (R - L - 2 * inset) * 0.25);
    ink.push(n >= 2);
  }
  let top = py;
  let bot = py;
  while (top > 0 && !out[top - 1]) top--;
  while (bot < h && !out[bot]) bot++;
  const runs = runsOf(ink.map((v, y) => v && y >= top && y < bot), W);
  const far = ([a, b]: [number, number]) => (py < a ? a - py : py >= b ? py - b + 1 : 0);
  const i = runs.reduce((m, q, k) => (m < 0 || far(q) < far(runs[m]) ? k : m), -1);
  const hit = runs[i];
  const at = (a: number, b: number): Cover => [L / W, Math.max(0, (y0 + a) / H), (R - L) / W, Math.min(1, (y0 + b) / H) - Math.max(0, (y0 + a) / H)];
  if (!hit || far(hit) > W * 0.015 || hit[1] - hit[0] > W * 0.12) return at(py - W * 0.028, py + W * 0.028);
  // a little air on both sides, never into the next line
  const air = W * 0.01;
  const above = i ? (hit[0] - runs[i - 1][1]) / 2 : air;
  const below = i + 1 < runs.length ? (runs[i + 1][0] - hit[1]) / 2 : air;
  return at(hit[0] - Math.min(air, above), hit[1] + Math.min(air, below));
}

/**
 * The first line with text on it between rows `sy` and `sy + sh` of the picture: its [top, bottom] in picture px from `sy`, or null when there is none.
 * A row of text has many light-dark steps, a bubble's edge only two. A small centred chip (the date) above it is not a sender's line: the next one is.
 */
export function firstLine(img: Img, sy: number, sh: number): [number, number] | null {
  const W = Math.round(Math.min(720, img.w));
  const k = W / img.w;
  const h = Math.max(1, Math.round(sh * k));
  const d = band(img, W, sy * k, h);
  const ink: boolean[] = [];
  const span: [number, number][] = [];
  for (let y = 0; y < h; y++) {
    let n = 0;
    let was = false;
    let a = W;
    let b = 0;
    for (let x = 2; x < W; x++) {
      const i = (y * W + x) * 4;
      const on = Math.abs(d[i] - d[i - 8]) + Math.abs(d[i + 1] - d[i - 7]) + Math.abs(d[i + 2] - d[i - 6]) > 130;
      if (on && !was) (n++, (a = Math.min(a, x)), (b = x));
      was = on;
    }
    ink.push(n >= 4);
    span.push([a, b]);
  }
  const runs = runsOf(ink, W).filter(([a, b]) => b - a >= W * 0.01);
  const chip = ([p, q]: [number, number]) => {
    const rows = span.slice(p, q);
    const a = Math.min(...rows.map((s) => s[0]));
    const b = Math.max(...rows.map((s) => s[1]));
    return b - a < W * 0.4 && Math.abs((a + b) / 2 - W / 2) < W * 0.03;
  };
  const hit = runs.length > 1 && chip(runs[0]) ? runs[1] : runs[0];
  return hit ? [hit[0] / k, hit[1] / k] : null;
}

const walls = new WeakMap<object, RGB>();
onRepaint((el) => walls.delete(el));
/** The colour behind the chat's bubbles: the most common one along the picture's two sides. */
export function wallOf(img: Img): RGB {
  const hit = walls.get(img.el as object);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 240;
  const g = c.getContext('2d', { willReadFrequently: true })!;
  g.imageSmoothingEnabled = false;
  const w = img.w * 0.02;
  g.drawImage(img.el, 0, 0, w, img.h, 0, 0, 4, 240);
  g.drawImage(img.el, img.w - w, 0, w, img.h, 4, 0, 4, 240);
  const out = commonColour(g.getImageData(0, 0, 8, 240).data);
  walls.set(img.el as object, out);
  return out;
}
