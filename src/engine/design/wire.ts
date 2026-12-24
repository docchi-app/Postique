/*
 * A string of bulbs on the wall: a thread of kind `wire`. Its points are nails; between two nails the wire hangs in a curve, with a corner at each nail.
 * No nail stands on a join: the wire crosses it in the middle of a curve, and that curve is worked out from the same two nails on both sides,
 * so height and slope are the same. The cover and the end may have nails of their own as long as the two nails round each join stay.
 * Slide 1 has one bulb lit, slide 2 two, by the slide's number in the post as it is now; on the last slide all are lit.
 */
import type { PhotoPart, Thread, WireEnd } from './types';
import type { Img } from '../types';
import { melted } from './night';

const W = 360;
/** A middle slide with a way of hanging of its own (`mids`) goes by its number, 0 the first. */
type Place = 'cover' | 'mid' | 'end' | number;
type Nail = [x: number, y: number, sag?: number];
/** `s`: how large, 1 as drawn. `from`: a bulb on a flex of its own starts at this height on the wire. */
type Bulb = { x: number; y: number; on: boolean; s: number; from?: number };

const placeOf = (i: number, n: number, t?: Thread): Place => (n === 1 ? 'mid' : i <= 0 ? 'cover' : i >= n - 1 ? 'end' : t?.mids ? (i - 1) % t.mids.length : 'mid');
const own = (t: Thread, p: Place): WireEnd => (typeof p === 'number' && t.mids?.[p]) || (p === 'cover' && t.cover) || (p === 'end' && t.end) || t;

/** How far the wire hangs under the straight line between two nails: a little different each time, as hung by hand. */
const sagOf = ([x, y, sag]: Nail, to: Nail) => sag ?? Math.hypot(to[0] - x, to[1] - y) * (0.13 + 0.045 * Math.sin(x * 7.3));

/** The nails round a slide, from the last one before it to the first one after it. */
function nailsOf(t: Thread, place: Place): Nail[] {
  const [prev, next] = [place === 'end' ? t : own(t, 'mid'), t];
  const pts = own(t, place).points;
  const last = prev.points[prev.points.length - 1];
  return [[last[0] - W, last[1], last[2]], ...pts, [next.points[0][0] + W, next.points[0][1]]];
}
export function wireAt(t: Thread, place: Place = 'mid') {
  const nails = nailsOf(t, place);
  const span = (x: number) => {
    let i = 0;
    while (i < nails.length - 2 && x > nails[i + 1][0]) i++;
    const [a, b] = [nails[i], nails[i + 1]];
    return { a, b, w: b[0] - a[0], u: (x - a[0]) / (b[0] - a[0]), s: sagOf(a, b) };
  };
  return {
    nails: nails.slice(1, -1),
    y: (x: number) => {
      const { a, b, u, s } = span(x);
      return a[1] + (b[1] - a[1]) * u + 4 * s * u * (1 - u);
    },
    slope: (x: number) => {
      const { a, b, u, w, s } = span(x);
      return (b[1] - a[1] + 4 * s * (1 - 2 * u)) / w;
    },
  };
}
export const wirePlace = placeOf;

/** The bulbs of slide `i`, in strip units: the middle of the glass, which hangs from a socket under the wire. */
const DROP = 8.6;
function bulbsOf(t: Thread, i: number, n: number): Bulb[] {
  const place = placeOf(i, n, t);
  const e = own(t, place);
  const at = e.bulbs ?? t.bulbs ?? [];
  const { y } = wireAt(t, place);
  const s = e.size ?? t.size ?? 1;
  const hung = (x: number, on: boolean): Bulb => ({ x: i * W + x, y: y(x) + DROP * s, on, s });
  if (!t.each) return at.map((x, k) => hung(x, i === n - 1 || k <= i));
  // As many bulbs on every slide as the post has slides, the same way apart over the whole strip: one more is lit each time, and on the last slide all are.
  const free = Array.from({ length: n }, (_, k) => ((k + 0.5) * W) / n);
  const take = (x: number) => free.splice(free.reduce((b, v, k) => (Math.abs(v - x) < Math.abs(free[b] - x) ? k : b), 0), 1)[0];
  // The newest light may hang down on a flex of its own; the string has a gap there.
  const own1 = e.lead && i < n - 1 ? e.lead : undefined;
  if (own1) take(own1[0]);
  const order = [...at.slice(0, free.length).map(take), ...free];
  const out = order.map((x, k) => hung(x, k < i + (own1 ? 0 : 1)));
  if (own1) out.push({ x: i * W + own1[0], y: own1[1], on: true, s: own1[2], from: y(own1[0]) });
  return out;
}
const allBulbs = (t: Thread, n: number, from = 0, to = n - 1) => {
  const out: Bulb[] = [];
  for (let i = Math.max(0, from); i <= Math.min(n - 1, to); i++) out.push(...bulbsOf(t, i, n));
  return out;
};

const ENDS = ['points', 'bulbs', 'size', 'lead'];
/** What is wrong with a wire; the plain fields are checked already. */
export function wireFaults(t: Thread): string[] {
  const out: string[] = [];
  const nails = (v: unknown, who: string) => {
    if (!Array.isArray(v) || !v.length || !v.every((p) => Array.isArray(p) && (p.length === 2 || p.length === 3) && p.every(Number.isFinite))) return out.push(`${who}: "points" must be a list of nails, [x, y] or [x, y, how far the wire hangs after it].`);
    if (v.some((p) => p[0] < 8 || p[0] > 352)) out.push(`${who}: a nail must stand between x 8 and 352, never on a join.`);
    if (v.some((p, i) => i && p[0] - v[i - 1][0] < 10)) out.push(`${who}: every nail must be 10 or more to the right of the one before.`);
    if (v.some((p) => p[2] < 0 || p[2] > 200)) out.push(`${who}: a wire hangs 0 to 200 deep.`);
  };
  const bulbs = (v: unknown, who: string) => {
    if (v !== undefined && (!Array.isArray(v) || !v.every((x) => Number.isFinite(x) && x >= 4 && x <= 356))) out.push(`${who}: "bulbs" must be a list of x places from 4 to 356, in the order they are lit.`);
  };
  const sizes = (e: WireEnd, who: string) => {
    if (e.size !== undefined && !(e.size >= 1 && e.size <= 3)) out.push(`${who}: "size" must be from 1 to 3.`);
    const l = e.lead as unknown;
    if (l === undefined) return;
    if (!t.each) out.push(`${who}: "lead" needs "each": true on the thread.`);
    if (!Array.isArray(l) || l.length !== 3 || !l.every(Number.isFinite) || l[0] < 30 || l[0] > 330 || l[1] < 40 || l[1] > 320 || l[2] < 1 || l[2] > 5) out.push(`${who}: "lead" must be [x 30 to 330, y 40 to 320, size 1 to 5].`);
  };
  if (t.each !== undefined && typeof t.each !== 'boolean') out.push('thread: "each" must be true or false.');
  if (t.clean !== undefined && (typeof t.clean !== 'boolean' || !t.each)) out.push('thread: "clean" must be true or false, and needs "each": true.');
  if (t.lead !== undefined) out.push('thread: "lead" goes on the cover or on a middle slide.');
  nails(t.points, 'thread');
  bulbs(t.bulbs, 'thread');
  sizes({ ...t, lead: undefined }, 'thread');
  if (out.length) return out;
  const same = (a: Nail, b: Nail) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  for (const k of ['cover', 'end'] as const) {
    const e = t[k] as unknown;
    if (e === undefined) continue;
    const who = `thread, ${k}`;
    if (!e || typeof e !== 'object' || Object.keys(e).some((f) => !ENDS.includes(f))) return [...out, `${who}: must be { "points": nails, "bulbs": places, "size": number, "lead": [x, y, size] }.`];
    nails((e as WireEnd).points, who);
    bulbs((e as WireEnd).bulbs, who);
    sizes(e as WireEnd, who);
    if (out.length) return out;
    const [a, b] = [(e as WireEnd).points, t.points].map((p) => (k === 'cover' ? p[p.length - 1] : p[0]));
    // How far the end hangs after its first nail is its own matter: that curve does not cross the join.
    if (!(k === 'end' ? a[0] === b[0] && a[1] === b[1] : same(a, b))) out.push(`${who}: its ${k === 'cover' ? 'last' : 'first'} nail must be the same as the thread's, ${JSON.stringify(b)}, so the wire meets itself at the join.`);
  }
  if (t.mids !== undefined) {
    if (!Array.isArray(t.mids) || !t.mids.length) return [...out, 'thread: "mids" must be a list of { "points": nails, "bulbs": places }.'];
    t.mids.forEach((e, i) => {
      const who = `thread, middle ${i + 1}`;
      if (!e || typeof e !== 'object' || Object.keys(e).some((f) => !ENDS.includes(f))) return out.push(`${who}: must be { "points": nails, "bulbs": places, "size": number, "lead": [x, y, size] }.`);
      const before = out.length;
      nails(e.points, who);
      bulbs(e.bulbs, who);
      sizes(e, who);
      if (out.length > before) return;
      const [a, b] = [e.points[0], t.points[0]];
      if (a[0] !== b[0] || a[1] !== b[1] || !same(e.points[e.points.length - 1], t.points[t.points.length - 1])) out.push(`${who}: its first and last nail must be the thread's own, so the wire meets itself at the join.`);
    });
    if (out.length) return out;
  }
  for (const k of ['cover', 'mid', 'end', ...(t.mids ?? []).keys()] as Place[]) {
    const { y } = wireAt(t, k);
    for (let x = 0; x <= W; x += 3) if (y(x) < 0 || y(x) > 440) return [...out, `thread: the wire leaves the slide at y ${Math.round(y(x))}, move the nails or let it hang less.`];
  }
  return out;
}

/* ── Painting: every piece is painted once on a canvas of its own and stamped on whole pixels, so a slide drawn alone has the strip's pixels ── */

type Sprite = { cv: HTMLCanvasElement; x: number; y: number };
const sprites = new Map<string, Sprite>();
/** A canvas that shows units x0…x1, y0…y1 at `k` pixels a unit; `x`, `y`: where unit 0,0 lies on it. */
function sprite(key: string, k: number, [x0, y0, x1, y1]: number[], fx: number, fy: number, paint: (g: CanvasRenderingContext2D) => void): Sprite {
  const had = sprites.get(key);
  if (had) return had;
  const [x, y] = [Math.ceil(-x0 * k), Math.ceil(-y0 * k)];
  const cv = document.createElement('canvas');
  [cv.width, cv.height] = [x + Math.ceil(x1 * k) + 1, y + Math.ceil(y1 * k) + 1];
  const g = cv.getContext('2d')!;
  g.setTransform(k, 0, 0, k, x + fx, y + fy);
  paint(g);
  if (sprites.size > 23) {
    const [first, { cv: gone }] = sprites.entries().next().value!;
    sprites.delete(first);
    gone.width = gone.height = 0;
  }
  const out = { cv, x, y };
  sprites.set(key, out);
  return out;
}

const dot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string | CanvasGradient) => {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = col;
  g.fill();
};
/** A round light that fades out softly, with no edge to see. */
function glow(g: CanvasRenderingContext2D, r: number, col: string, a: number) {
  const f = g.createRadialGradient(0, 0, 0, 0, 0, r);
  for (let i = 0; i <= 12; i++) f.addColorStop(i / 12, `rgba(${col},${(a * (1 - i / 12) ** 2 * (1 + i / 6)).toFixed(4)})`);
  dot(g, 0, 0, r, f);
}

/** Socket and glass of one bulb; 0,0 is the middle of the glass. */
function paintBulb(g: CanvasRenderingContext2D, col: string, on: boolean) {
  const glass = () => {
    g.beginPath();
    g.moveTo(-1.5, -4.2);
    g.bezierCurveTo(-1.7, -2.6, -3.3, -1.7, -3.3, 0.6);
    g.bezierCurveTo(-3.3, 2.7, -1.8, 4, 0, 4);
    g.bezierCurveTo(1.8, 4, 3.3, 2.7, 3.3, 0.6);
    g.bezierCurveTo(3.3, -1.7, 1.7, -2.6, 1.5, -4.2);
    g.closePath();
  };
  glass();
  if (on) {
    const f = g.createRadialGradient(0, 0.4, 0, 0, 0.2, 4.6);
    [[0, '#FFFDF4'], [0.42, '#FFF3D6'], [0.72, '#FFD489'], [1, '#F0A24B']].forEach(([at, c]) => f.addColorStop(at as number, c as string));
    g.fillStyle = f;
    g.fill();
  } else {
    const f = g.createLinearGradient(-3.3, 0, 3.3, 0);
    [[0, 'rgba(176,164,186,0.5)'], [0.3, 'rgba(110,100,122,0.34)'], [0.75, 'rgba(78,70,90,0.4)'], [1, 'rgba(150,138,160,0.5)']].forEach(([at, c]) => f.addColorStop(at as number, c as string));
    g.fillStyle = f;
    g.fill();
    g.lineWidth = 0.35;
    g.strokeStyle = 'rgba(214,204,222,0.4)';
    g.stroke();
    // The cold filament and the shine on the glass.
    g.beginPath();
    g.moveTo(-0.9, -3.6);
    g.lineTo(-1, 0.2);
    g.lineTo(0, -0.9);
    g.lineTo(1, 0.2);
    g.lineTo(0.9, -3.6);
    g.strokeStyle = 'rgba(24,18,30,0.6)';
    g.stroke();
    g.beginPath();
    g.ellipse(-1.7, 0, 0.45, 1.3, 0.2, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,250,255,0.5)';
    g.fill();
  }
  const f = g.createLinearGradient(-1.9, 0, 1.9, 0);
  f.addColorStop(0, col);
  f.addColorStop(0.35, on ? '#6B4630' : '#4A4454');
  f.addColorStop(1, col);
  g.fillStyle = f;
  g.fillRect(-1.9, -8, 3.8, 4.1);
  g.fillStyle = 'rgba(0,0,0,0.35)';
  g.fillRect(-1.9, -5, 3.8, 0.5);
}

/** The flex a single bulb hangs on, from the wire down to its socket, warm where it nears the light. */
function paintFlex(g: CanvasRenderingContext2D, width: number, col: string, from: number, to: number) {
  const line = (w: number, style: string | CanvasGradient, dx = 0) => {
    g.beginPath();
    g.moveTo(dx, from);
    g.lineTo(dx, to);
    g.lineWidth = w;
    g.strokeStyle = style;
    g.stroke();
  };
  line(width * 1.3, col);
  const f = g.createLinearGradient(0, from, 0, to);
  f.addColorStop(0, 'rgba(190,176,214,0.3)');
  f.addColorStop(1, 'rgba(255,190,112,0.9)');
  line(width * 0.5, f, -width * 0.3);
}

function paintWire(g: CanvasRenderingContext2D, t: Thread, col: string, i: number, n: number, lamps: Bulb[]) {
  // The slide with the one before and after it, so nothing ends at a join.
  const path = (dy: number) => {
    g.beginPath();
    for (const d of [-1, 0, 1]) {
      const place = placeOf(i + d, n, t);
      const w = wireAt(t, place);
      const xs = [...Array.from({ length: 121 }, (_, j) => j * 3), ...w.nails.map((p) => p[0])].sort((a, b) => a - b);
      xs.forEach((x, j) => g[d === -1 && !j ? 'moveTo' : 'lineTo'](d * W + x, w.y(x) + dy));
    }
  };
  g.lineJoin = 'round';
  path(3);
  for (const s of [0.6, 1.8, 3.2, 5]) {
    g.lineWidth = t.width * 0.6 + s;
    g.strokeStyle = 'rgba(8,5,14,0.1)';
    g.stroke();
  }
  path(0);
  g.lineWidth = t.width;
  g.strokeStyle = col;
  g.stroke();
  // What little light the room has runs along the top of the wire, and each lit bulb shines on the wire beside it.
  path(-t.width * 0.28);
  g.lineWidth = t.width * 0.34;
  g.strokeStyle = 'rgba(190,176,214,0.34)';
  g.stroke();
  path(t.width * 0.1);
  g.lineWidth = t.width * 0.6;
  for (const b of lamps) {
    const f = g.createRadialGradient(b.x, b.y, 4 * b.s, b.x, b.y, 42 * b.s);
    f.addColorStop(0, 'rgba(255,190,112,0.85)');
    f.addColorStop(0.35, 'rgba(240,162,75,0.34)');
    f.addColorStop(1, 'rgba(240,162,75,0)');
    g.strokeStyle = f;
    g.stroke();
  }
  for (const d of [-1, 0, 1]) {
    for (const b of bulbsOf(t, i + d, n)) {
      if (i + d < 0 || i + d >= n) continue;
      g.save();
      g.translate(b.x - i * W, b.y);
      if (b.from !== undefined) paintFlex(g, t.width, col, b.from - b.y, -7.4 * b.s);
      g.scale(b.s, b.s);
      if (!b.on) for (const r of [2.6, 3.6, 4.8]) dot(g, 1, 3, r, 'rgba(8,5,14,0.09)');
      paintBulb(g, col, b.on);
      g.restore();
    }
    for (const [x, y] of wireAt(t, placeOf(i + d, n, t)).nails) {
      dot(g, d * W + x + 0.4, y + 1.4, 2.3, 'rgba(8,5,14,0.3)');
      dot(g, d * W + x, y - 0.3, 1.6, '#6F6876');
      dot(g, d * W + x - 0.4, y - 0.8, 0.6, '#C9C1CE');
    }
  }
}

/** Finer than a thousandth of a pixel is only rounding. */
const tidy = (v: number) => Math.round(v * 1024) / 1024;
/** Each slide that shows on the canvas: its first pixel, how many it has, where it starts exactly. */
function onCanvas(ctx: CanvasRenderingContext2D, m: DOMMatrix, n: number, draw: (i: number, x: number, w: number, e: number) => void) {
  for (let i = 0; i < n; i++) {
    const [e, x, to] = [tidy(m.e + i * W * m.a), Math.floor(tidy(m.e + i * W * m.a)), Math.floor(tidy(m.e + (i + 1) * W * m.a))];
    if (x < ctx.canvas.width && to > 0) draw(i, x, to - x, e);
  }
}

/** The wire with its bulbs over the whole strip of `n` slides, as far as the canvas shows it. */
export function drawWire(ctx: CanvasRenderingContext2D, t: Thread, n: number, col: string) {
  const m = ctx.getTransform();
  const k = m.a;
  const id = `${k}|${col}|`;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const wide = ctx.canvas.width;
  const f = tidy(m.f);
  const y = Math.floor(f);
  const ys = [t, t.cover, t.end, ...(t.mids ?? [])].flatMap((e) => e?.points.flatMap((p) => [p[1], p[1] + (p[2] ?? 60)]) ?? []);
  onCanvas(ctx, m, n, (i, x, w, e) => {
    const near = [-1, 0, 1].map((d) => placeOf(i + d, n, t)).join();
    const lamps = allBulbs(t, n, i - 1, i + 1).filter((b) => b.on).map((b) => ({ ...b, x: b.x - i * W }));
    const s = sprite(id + JSON.stringify([t, near, lamps, e - x, f - y]), k, [-6, 0, W + 6, Math.min(450, Math.max(Math.max(...ys) + 40, ...allBulbs(t, n, i - 1, i + 1).map((b) => b.y + 12 * b.s)))], e - x, f - y, (g) => paintWire(g, t, col, i, n, lamps));
    ctx.drawImage(s.cv, s.x, 0, w, s.cv.height, x, y - s.y, w, s.cv.height);
  });
  // The glare round a lit bulb is in the eye, not on the wall: it lies over whatever is behind.
  ctx.globalCompositeOperation = 'screen';
  for (const b of allBulbs(t, n)) {
    if (!b.on) continue;
    // A larger bulb glares more, but not as much more as it is larger, or the page would drown in it.
    const z = b.s ** 0.72;
    const glare = sprite(`${id}glare${b.s}`, k, [-46 * z, -46 * z, 46 * z, 46 * z], 0, 0, (g) => {
      glow(g, 46 * z, '240,150,62', 0.42);
      glow(g, 17 * z, '255,190,104', 0.8);
    });
    const [gx, gy] = [Math.round(tidy(m.e + b.x * k)) - glare.x, Math.round(tidy(m.f + b.y * k)) - glare.y];
    if (gx < wide && gx + glare.cv.width > 0) ctx.drawImage(glare.cv, gx, gy);
  }
  ctx.restore();
}

/* ── Light on the wall ─────────────────────────────────────────────────────────────────────────────────── */

/** How far a bulb's light gets on the wall, and how far the bulb hangs off it: near by a bright pool, then a long soft tail. */
const FAR = 160;
const OFF = 36;
const pool = (d: number) => (d >= FAR ? 0 : (1 - (d / FAR) ** 2) ** 2 / (1 + (d / OFF) ** 2));
/** How many times brighter the wall gets right under a bulb, in red, green and blue. */
const GAIN = [2.5, 1.85, 0.42];
const PAD = 3;
const walls = new Map<string, HTMLCanvasElement>();
/** The light on slide `i`'s wall and a little past it, small. */
function wallOf(t: Thread, i: number, n: number) {
  const lamps = allBulbs(t, n, i - 1, i + 1).filter((b) => b.on).map((b) => [b.x - i * W, b.y]);
  const key = JSON.stringify(lamps);
  const had = walls.get(key);
  if (had) return had;
  const [nx, ny] = [W / CELL + 2 * PAD, Math.ceil(450 / CELL) + 2 * PAD];
  const cv = Object.assign(document.createElement('canvas'), { width: nx, height: ny });
  const g = cv.getContext('2d')!;
  const img = g.createImageData(nx, ny);
  for (let j = 0, q = 0; j < ny; j++)
    for (let c = 0; c < nx; c++, q += 4) {
      const [x, y] = [(c - PAD + 0.5) * CELL, (j - PAD + 0.5) * CELL];
      let sum = 0;
      for (const [bx, by] of lamps) sum += pool(Math.hypot(bx - x, by - y));
      // `color-dodge` divides by 1 minus this, so the wall is multiplied and keeps its grain.
      GAIN.forEach((v, o) => (img.data[q + o] = 255 * (1 - 1 / (1 + v * sum))));
      img.data[q + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  if (walls.size > 30) walls.clear();
  walls.set(key, cv);
  return cv;
}
let big: HTMLCanvasElement | undefined;
/**
 * Part of a small light map (`from`: x, y, w, h in its cells) made large enough for `w` × `h` pixels at `k` pixels a unit. Half a unit a pixel is enough for light:
 * the page gets it with smoothing off, which costs a quarter of stretching it smoothly at the size of a saved picture. Used up before the next call.
 */
function grown(map: HTMLCanvasElement, from: number[], w: number, h: number, k: number): [HTMLCanvasElement, number, number, number, number] {
  const z = Math.max(1, Math.round(k / 2));
  big ??= document.createElement('canvas');
  const [bw, bh] = [Math.ceil(w / z), Math.ceil(h / z)];
  if (big.width !== bw || big.height !== bh) [big.width, big.height] = [bw, bh];
  const g = big.getContext('2d')!;
  g.globalCompositeOperation = 'copy';
  g.imageSmoothingQuality = 'high';
  const [sx, sy] = [w / z / from[2], h / z / from[3]];
  g.drawImage(map, -from[0] * sx, -from[1] * sy, map.width * sx, map.height * sy);
  return [big, 0, 0, w / z, h / z];
}
/** The wall lit by the bulbs, before any photo is on it. */
export function lightWall(ctx: CanvasRenderingContext2D, t: Thread, n: number) {
  const m = ctx.getTransform();
  const f = tidy(m.f);
  const y = Math.floor(f);
  // No light gets lower than this.
  const low = Math.min(450, Math.max(...allBulbs(t, n).map((b) => b.y)) + FAR);
  const h = Math.min(ctx.canvas.height - y, Math.ceil(low * m.d));
  if (!(h > 0)) return;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'color-dodge';
  ctx.imageSmoothingEnabled = false;
  onCanvas(ctx, m, n, (i, x, w, e) => {
    const cv = wallOf(t, i, n);
    // Straight onto the strip a pixel's rounding would depend on where the slide lies.
    const c = CELL * m.a;
    ctx.drawImage(...grown(cv, [PAD - (e - x) / c, PAD - (f - y) / c, w / c, h / c], w, h, m.a), x, y, w, h);
  });
  ctx.restore();
}

/* ── Light on photos ───────────────────────────────────────────────────────────────────────────────────── */

/** How wide a lit photo's edge falls off into the wall. */
const EDGE = 14;
/** Units per cell of the light map: light is smooth, so a small map stretched is as good as a large one. */
const CELL = 4;
const ease = (v: number) => {
  const u = Math.max(0, Math.min(1, v));
  return u * u * (3 - 2 * u);
};
type Maps = { light: HTMLCanvasElement; there: HTMLCanvasElement; more?: { map: HTMLCanvasElement; tall: number } };
const maps = new Map<string, Maps>();
/** Small pictures of a photo's box: the colour of the light on it, what it gets on top of its own brightness (`more`), and how much of the photo is there at all (nothing at its edge, little in the dark). */
function mapsOf(p: PhotoPart, bulbs: Bulb[], /** `below`: the wire's height over the photo's columns. */ top?: number[]) {
  const r = p.lit!;
  const [cx, cy, cos, sin] = [p.x + p.w / 2, p.y + p.h / 2, Math.cos(p.rot ?? 0), Math.sin(p.rot ?? 0)];
  const lamps = bulbs.filter((b) => b.on && Math.hypot(b.x - cx, b.y - cy) < r + Math.hypot(p.w, p.h) / 2);
  const key = JSON.stringify([p.x, p.y, p.w, p.h, p.rot, p.frame, r, lamps, top]);
  const had = maps.get(key);
  if (had) return had;
  const [nx, ny] = [Math.ceil(p.w / CELL), Math.ceil(p.h / CELL)];
  const [light, there, more] = [0, 1, 2].map(() => new ImageData(nx, ny));
  let over = 0;
  for (let j = 0, q = 0; j < ny; j++)
    for (let i = 0; i < nx; i++, q += 4) {
      const [u, v] = [((i + 0.5) / nx) * p.w, ((j + 0.5) / ny) * p.h];
      const [dx, dy] = [u - p.w / 2, v - p.h / 2];
      const [x, y] = [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
      let dark = 1;
      let hot = 0;
      for (const b of lamps) {
        const d = Math.hypot(b.x - x, b.y - y);
        dark *= 1 - 0.86 * Math.max(0, 1 - (d / r) ** 2) ** 2;
        hot += pool(d);
      }
      // From the wall's own evening blue to warm light, and past the photo's own brightness right under a bulb.
      const f = 1 - dark;
      // A photo that fills the slide lies behind the bulbs themselves: a little under full, or they would not shine on it.
      const lamp = p.frame === 'full' ? Math.min(0.64, 0.7 * f) : 0.8 * f + (top ? 0.5 : 1.05) * hot;
      [0.22 + 1.05 * lamp, 0.2 + 0.86 * lamp, 0.32 + 0.46 * lamp].forEach((v, o) => {
        light.data[q + o] = 255 * Math.min(1, v);
        more.data[q + o] = 255 * (1 - 1 / Math.min(1.5, Math.max(1, v)));
        if (v > 1.01) over = j + 2;
      });
      more.data[q + 3] = 255;
      light.data[q + 3] = 255;
      // A photo that fills the slide has no edge to fall off, and no wall to sink into.
      if (top) {
        // Round where the light ends, not a box: straight under the wire, then further out at the middle than at the corners.
        const far = ((Math.abs(dx) / (p.w / 2)) ** 2.8 + (Math.max(0, dy) / (p.h / 2)) ** 2.8) ** (1 / 2.8);
        there.data[q + 3] = 255 * ease((y - top[i]) / 24) * ease(v / 24) * ease((1 - far) / 0.3) * ease(f * 2.2);
      } else there.data[q + 3] = p.frame === 'full' ? 255 : 255 * ease(Math.min(u, p.w - u) / EDGE) * ease(Math.min(v, p.h - v) / EDGE) * (0.3 + 0.7 * ease(f * 1.5));
    }
  const small = (d: ImageData) => {
    const cv = Object.assign(document.createElement('canvas'), { width: nx, height: ny });
    cv.getContext('2d')!.putImageData(d, 0, 0);
    return cv;
  };
  const out: Maps = { light: small(light), there: small(there), more: over ? { map: small(more), tall: Math.min(1, over / ny) * p.h } : undefined };
  if (maps.size > 60) maps.clear();
  maps.set(key, out);
  return out;
}

/**
 * A photo seen by the light of the bulbs. `photo` draws it on the page as usual, so its crop, its place and touches on it work as for any photo;
 * then the light is laid on it, and the wall as it was before comes back over its edge and its dark parts. `k`: how far the light has come up.
 */
export function drawLit(ctx: CanvasRenderingContext2D, t: Thread, p: PhotoPart, i: number, n: number, k: number, photo: () => void, img?: Img) {
  if (p.night) return drawNight(ctx, t, p, i, n, k, photo, img);
  const m = ctx.getTransform();
  const r = Math.abs(Math.sin(p.rot ?? 0)) + Math.abs(Math.cos(p.rot ?? 0));
  const half = (Math.max(p.w, p.h) * (r > 1.001 ? r : 1)) / 2 + 2;
  const [hw, hh] = p.rot ? [half, half] : [p.w / 2 + 2, p.h / 2 + 2];
  const [mx, my] = [i * W + p.x + p.w / 2, p.y + p.h / 2];
  const x0 = Math.max(0, Math.floor(m.e + (mx - hw) * m.a));
  const y0 = Math.max(0, Math.floor(m.f + (my - hh) * m.d));
  const [w, h] = [Math.min(ctx.canvas.width, Math.ceil(m.e + (mx + hw) * m.a)) - x0, Math.min(ctx.canvas.height, Math.ceil(m.f + (my + hh) * m.d)) - y0];
  if (w <= 0 || h <= 0) return photo();
  // Only a photo that is there all over, now, needs no wall back.
  const wall = p.frame === 'full' && k === 1 ? undefined : document.createElement('canvas');
  if (wall) [wall.width, wall.height] = [w, h];
  const g = wall?.getContext('2d');
  g?.drawImage(ctx.canvas, x0, y0, w, h, 0, 0, w, h);
  photo();
  const top = p.below
    ? Array.from({ length: Math.ceil(p.w / CELL) }, (_, c, x = i * W + p.x + (c + 0.5) * CELL, s = Math.min(n - 1, Math.max(0, Math.floor(x / W)))) => Math.round(wireAt(t, placeOf(s, n, t)).y(x - s * W) * 10) / 10)
    : undefined;
  const { light, there, more } = mapsOf({ ...p, x: i * W + p.x }, allBulbs(t, n, i - 2, i + 2), top);
  const lay = (c: CanvasRenderingContext2D, map: HTMLCanvasElement, tall = p.h) => {
    c.translate(mx, my);
    c.rotate(p.rot ?? 0);
    c.imageSmoothingEnabled = false;
    c.drawImage(...grown(map, [0, 0, map.width, (map.height * tall) / p.h], p.w * m.a, tall * m.d, m.a), -p.w / 2, -p.h / 2, p.w, tall);
  };
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  lay(ctx, light);
  ctx.restore();
  if (more) {
    ctx.save();
    ctx.globalCompositeOperation = 'color-dodge';
    lay(ctx, more.map, more.tall);
    ctx.restore();
  }
  if (!wall || !g) return;
  g.setTransform(m.a, 0, 0, m.d, m.e - x0, m.f - y0);
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = k;
  lay(g, there);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(wall, x0, y0);
  ctx.restore();
  wall.width = wall.height = 0;
}

/* ── A still from the evening (`night`) ────────────────────────────────────────────────────────────────── */

/** The dark of the room, and what its light and dark do to a photo: red, green, blue. */
const DARK = [24, 18, 46];
const SHADE = [0.1, 0.09, 0.2];
const WARM = [1, 0.83, 0.63];
/** With lights that count the slides the photos show faces up close: a paler warm, so skin stays skin. */
const PALE = [1, 0.89, 0.79];
/** With lights that count the slides: how much brighter a large bulb makes what is near it, and how wide a photo's sides fade, so two photos never butt. */
const NEAR = 0.5;
const SIDE = 84;
/** The small words of a middle slide lie lower than a title: its photo stays clear down to here. */
const LOW = 300;
const BLACK = [17, 12, 28];
type Night = { light: HTMLCanvasElement; more: HTMLCanvasElement; tall: number; veil: HTMLCanvasElement };
const nights = new Map<string, Night>();
/** Small maps of a still, from the top of the slide to the foot of its box: the light, what is brighter than the photo itself, and the dark that lies over it. */
function nightOf(p: PhotoPart, bulbs: Bulb[], x0: number, /** How far its left and right side take to come out of the dark, and where the dark at its foot begins. */ side: [number, number] = [0, 0], from = 262, warm = WARM): Night {
  const r = p.lit!;
  const h = p.y + p.h;
  const lamps = bulbs.filter((b) => b.on && b.x > x0 - r && b.x < x0 + p.w + r);
  const key = JSON.stringify([x0, p.y, p.w, p.h, r, p.shade, lamps, side, from, warm]);
  const had = nights.get(key);
  if (had) return had;
  const [nx, ny] = [Math.ceil(p.w / CELL), Math.ceil(h / CELL)];
  const [light, more, veil] = [0, 1, 2].map(() => new ImageData(nx, ny));
  let over = 0;
  for (let j = 0, q = 0; j < ny; j++)
    for (let c = 0; c < nx; c++, q += 4) {
      const [x, y] = [x0 + ((c + 0.5) / nx) * p.w, ((j + 0.5) / ny) * h];
      let dark = 1;
      let hot = 0;
      let near = 0;
      for (const b of lamps) {
        // A bulb throws its light down: the pool lies under it, longer than wide.
        dark *= 1 - 0.95 * Math.max(0, 1 - (Math.hypot(b.x - x, (y - b.y - 0.36 * r) * 0.8) / r) ** 2) ** 2;
        hot += pool(Math.hypot(b.x - x, b.y - y));
        // The large bulb is what a face next to it is seen by.
        if (b.from !== undefined) near = Math.max(near, NEAR * (b.s - 2) * Math.max(0, 1 - (Math.hypot(b.x - x, b.y - y) / r) ** 2) ** 2);
      }
      const f = 1 - dark;
      SHADE.forEach((s, o) => {
        const v = (s + (warm[o] - s) * f) * (1 + near) + [0.34, 0.2, 0.06][o] * Math.min(1.4, hot);
        light.data[q + o] = 255 * Math.min(1, v);
        more.data[q + o] = 255 * (1 - 1 / Math.min(1.5, Math.max(1, v)));
        if (v > 1.03) over = j + 2;
      });
      light.data[q + 3] = more.data[q + 3] = 255;
      const foot = p.shade === 'foot' ? 0.95 * ease((y - from) / (380 - from)) : 0.62 * ease((y - 330) / 110);
      // The room above the wire is dark too, and black in a photo is not black at night.
      const up = 0.88 * (warm === PALE ? ease((p.y + 20 - y) / (p.y + 10)) : ease((p.y + 6 - y) / (p.y * 0.6 + 1))) * (1 - 0.45 * Math.min(1, hot));
      const [l, e] = side.map((s, o) => (s ? 1 - ease((o ? x0 + p.w - x : x - x0) / s) : 0));
      const edge = Math.max(l, e);
      const room = 1 - (1 - foot) * (1 - up) * (1 - 0.3 * (1 - f));
      const all = 1 - (1 - room) * (1 - edge);
      // The sides go to the black of a night photo, not to the lighter dark of the room: two of them side by side would be a violet post.
      DARK.forEach((d, o) => (veil.data[q + o] = edge ? (d * room + BLACK[o] * edge * (1 - room)) / all : d));
      veil.data[q + 3] = 255 * all;
    }
  const small = (d: ImageData) => {
    const cv = Object.assign(document.createElement('canvas'), { width: nx, height: ny });
    cv.getContext('2d')!.putImageData(d, 0, 0);
    return cv;
  };
  const out = { light: small(light), more: small(more), tall: Math.min(1, over / ny) * h, veil: small(veil) };
  if (nights.size > 40) nights.clear();
  nights.set(key, out);
  return out;
}

function drawNight(ctx: CanvasRenderingContext2D, t: Thread, still: PhotoPart, i: number, n: number, k: number, photo: () => void, img?: Img) {
  // The light and the dark are those of the whole box, also where the photo does not reach.
  const p = still.in ? { ...still, ...still.in, in: undefined } : still;
  const m = ctx.getTransform();
  const [left, h] = [i * W + p.x, p.y + p.h];
  const px = (x: number) => Math.round(tidy(m.e + x * m.a));
  const py = (y: number) => Math.round(tidy(m.f + y * m.d));
  const [x0, x1, y0, y1, seam] = [px(left), px(left + p.w), py(0), py(h), py(p.y)];
  const [w, tall] = [x1 - x0, y1 - y0];
  if (k <= 0 || x1 <= 0 || x0 >= ctx.canvas.width) return;
  ctx.save();
  ctx.beginPath();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.rect(x0, y0, w, tall);
  ctx.clip();
  ctx.setTransform(m);
  // While the light comes up, the wall shows through.
  ctx.globalAlpha = k;
  if (still.in && img) melted(ctx, img, p, still.x - p.x, left, photo);
  else photo();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (seam > y0) (t.each && img && !img.ph ? skyAbove(ctx, img, x0, y0, w, seam, m.a) : roomAbove(ctx, x0, y0, w, seam));
  const { light, more, tall: hot, veil } = nightOf(p, allBulbs(t, n, i - 2, i + 2), left, t.each && !t.clean ? [left > 0 ? SIDE : 0, left + p.w < n * W ? SIDE : 0] : undefined, t.each && i > 0 && i < n - 1 ? LOW : undefined, t.each ? PALE : WARM);
  const lay = (map: HTMLCanvasElement, mode: GlobalCompositeOperation, down = tall) => {
    ctx.globalCompositeOperation = mode;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(...grown(map, [0, 0, map.width, (map.height * down) / tall], w, down, m.a), x0, y0, w, down);
  };
  lay(light, 'multiply');
  if (hot > 0) lay(more, 'color-dodge', Math.min(tall, Math.ceil(hot * m.d)));
  lay(veil, 'source-over');
  ctx.restore();
}

const rooms: HTMLCanvasElement[] = [];
/** The room over a photo: its own top turned over, so nothing breaks where they meet, and very soft from a little above that, so nothing can be recognised. */
function roomAbove(ctx: CanvasRenderingContext2D, x0: number, y0: number, w: number, seam: number) {
  const h = seam - y0;
  // The whole width also where it runs off the page, or a slide drawn alone would get other colours.
  const [soft, tiny] = [0, 1].map((k) => (rooms[k] ??= document.createElement('canvas')));
  const flip = (cv: HTMLCanvasElement, cw: number, ch: number) => {
    [cv.width, cv.height] = [cw, ch];
    const g = cv.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.setTransform(1, 0, 0, -1, 0, ch);
    return g;
  };
  flip(soft, w, h).drawImage(ctx.canvas, x0, seam, w, h, 0, 0, w, h);
  ctx.drawImage(soft, x0, y0);
  const small = flip(tiny, 20, 4);
  small.setTransform(1, 0, 0, 1, 0, 0);
  small.drawImage(soft, 0, 0, w, h, 0, 0, 20, 4);
  const g = soft.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'copy';
  g.imageSmoothingQuality = 'high';
  g.drawImage(tiny, 0.5, 0.5, 19, 3, 0, 0, w, h);
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, h, 0, h * 0.72);
  for (let i = 0; i <= 6; i++) fade.addColorStop(i / 6, `rgba(0,0,0,${ease(i / 6).toFixed(3)})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, w, h);
  ctx.drawImage(soft, x0, y0);
}

const skies = new WeakMap<object, HTMLCanvasElement>();
/** The colours along the top of a photo without whatever stands up into it (a hat, hair, a lamp): 24 across, each odd one out filled from its neighbours. */
function skyOf(img: Img): HTMLCanvasElement {
  const had = skies.get(img.el);
  if (had) return had;
  const N = 24;
  const cv = canvasOf(N, 1);
  const g = cv.getContext('2d', { willReadFrequently: true })!;
  // Down in steps, so every pixel of the strip counts.
  const mid = canvasOf(N * 8, 8);
  const mg = mid.getContext('2d')!;
  mg.imageSmoothingQuality = 'high';
  mg.drawImage(img.el, 0, 0, img.w, Math.max(1, img.h * 0.05), 0, 0, mid.width, 8);
  g.imageSmoothingQuality = 'high';
  g.drawImage(mid, 0, 0, N, 1);
  const d = g.getImageData(0, 0, N, 1);
  const col = Array.from({ length: N }, (_, i) => [d.data[i * 4], d.data[i * 4 + 1], d.data[i * 4 + 2]]);
  const middle = [0, 1, 2].map((o) => col.map((c) => c[o]).sort((a, b) => a - b)[N >> 1]);
  const off = col.map((c) => Math.hypot(...c.map((v, o) => v - middle[o])));
  const usual = [...off].sort((a, b) => a - b)[N >> 1];
  const bad = off.map((v) => v > Math.max(14, usual * 2));
  // What stands next to a head is still half head.
  const sky = bad.map((b, i) => !b && !bad[i - 1] && !bad[i + 1]);
  col.forEach((_, i) => {
    let [a, b] = [i, i];
    while (a >= 0 && !sky[a]) a--;
    while (b < N && !sky[b]) b++;
    const [l, r] = [col[a] ?? col[b] ?? middle, col[b] ?? col[a] ?? middle];
    const u = b > a ? (i - a) / (b - a) : 0;
    [0, 1, 2].forEach((o) => (d.data[i * 4 + o] = a < 0 || b >= N ? l[o] : l[o] + (r[o] - l[o]) * u));
  });
  g.putImageData(d, 0, 0);
  skies.set(img.el, cv);
  return cv;
}
const canvasOf = (w: number, h: number) => Object.assign(document.createElement('canvas'), { width: w, height: h });

/** How far down into the photo the room over it still shows, fading, so there is no line where they meet. */
const MEET = 8;
/** The room over a photo in the colours of its sky only: nothing of a head may show twice. */
function skyAbove(ctx: CanvasRenderingContext2D, img: Img, x0: number, y0: number, w: number, seam: number, k: number) {
  const [sky, down] = [skyOf(img), Math.round(MEET * k)];
  const cv = (rooms[0] ??= document.createElement('canvas'));
  [cv.width, cv.height] = [w, down];
  const g = cv.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(sky, 0.5, 0, sky.width - 1, 1, 0, 0, w, down);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(cv, 0, 0, w, 1, x0, y0, w, seam - y0);
  g.globalCompositeOperation = 'destination-in';
  const fade = g.createLinearGradient(0, 0, 0, down);
  for (let i = 0; i <= 6; i++) fade.addColorStop(i / 6, `rgba(0,0,0,${ease(1 - i / 6).toFixed(3)})`);
  g.fillStyle = fade;
  g.fillRect(0, 0, w, down);
  ctx.drawImage(cv, x0, seam);
}
