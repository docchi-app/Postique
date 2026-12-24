/*
 * A string of bulbs on the wall: a thread of kind `wire`. Its points are nails; between two nails the wire hangs in a curve, with a corner at each nail.
 * No nail stands on a join: the wire crosses it in the middle of a curve, and that curve is worked out from the same two nails on both sides,
 * so height and slope are the same. The cover and the end may have nails of their own as long as the two nails round each join stay.
 * Slide 1 has one bulb lit, slide 2 two, by the slide's number in the post as it is now; on the last slide all are lit.
 */
import type { PhotoPart, Thread, WireEnd } from './types';

const W = 360;
type Place = 'cover' | 'mid' | 'end';
type Nail = [x: number, y: number, sag?: number];
type Bulb = { x: number; y: number; on: boolean };

const placeOf = (i: number, n: number): Place => (n === 1 ? 'mid' : i <= 0 ? 'cover' : i >= n - 1 ? 'end' : 'mid');
const own = (t: Thread, p: Place): WireEnd => (p === 'cover' && t.cover) || (p === 'end' && t.end) || t;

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

/** The bulbs of slide `i`, in strip units. A bulb hangs a little under the wire. */
const DROP = 4.6;
function bulbsOf(t: Thread, i: number, n: number): Bulb[] {
  const place = placeOf(i, n);
  const at = own(t, place).bulbs ?? t.bulbs ?? [];
  const { y } = wireAt(t, place);
  return at.map((x, k) => ({ x: i * W + x, y: y(x) + DROP, on: i === n - 1 || k <= i }));
}
const allBulbs = (t: Thread, n: number, from = 0, to = n - 1) => {
  const out: Bulb[] = [];
  for (let i = Math.max(0, from); i <= Math.min(n - 1, to); i++) out.push(...bulbsOf(t, i, n));
  return out;
};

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
  nails(t.points, 'thread');
  bulbs(t.bulbs, 'thread');
  if (out.length) return out;
  const same = (a: Nail, b: Nail) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  for (const k of ['cover', 'end'] as const) {
    const e = t[k] as unknown;
    if (e === undefined) continue;
    const who = `thread, ${k}`;
    if (!e || typeof e !== 'object' || Object.keys(e).some((f) => f !== 'points' && f !== 'bulbs')) return [...out, `${who}: must be { "points": nails, "bulbs": places }.`];
    nails((e as WireEnd).points, who);
    bulbs((e as WireEnd).bulbs, who);
    if (out.length) return out;
    const [a, b] = [(e as WireEnd).points, t.points].map((p) => (k === 'cover' ? p[p.length - 1] : p[0]));
    // How far the end hangs after its first nail is its own matter: that curve does not cross the join.
    if (!(k === 'end' ? a[0] === b[0] && a[1] === b[1] : same(a, b))) out.push(`${who}: its ${k === 'cover' ? 'last' : 'first'} nail must be the same as the thread's, ${JSON.stringify(b)}, so the wire meets itself at the join.`);
  }
  for (const k of ['cover', 'mid', 'end'] as const) {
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

function paintWire(g: CanvasRenderingContext2D, t: Thread, col: string, i: number, n: number) {
  // The slide with the one before and after it, so nothing ends at a join.
  const path = (dy: number) => {
    g.beginPath();
    for (const d of [-1, 0, 1]) {
      const place = placeOf(i + d, n);
      const w = wireAt(t, place);
      const xs = [...Array.from({ length: 121 }, (_, j) => j * 3), ...w.nails.map((p) => p[0])].sort((a, b) => a - b);
      xs.forEach((x, j) => g[d === -1 && !j ? 'moveTo' : 'lineTo'](d * W + x, w.y(x) + dy));
    }
  };
  g.lineJoin = 'round';
  path(2.6);
  for (const s of [1, 2.4, 4, 5.8]) {
    g.lineWidth = t.width * 0.6 + s;
    g.strokeStyle = 'rgba(8,5,14,0.09)';
    g.stroke();
  }
  path(0);
  g.lineWidth = t.width;
  g.strokeStyle = col;
  g.stroke();
  for (const d of [-1, 0, 1]) {
    const place = placeOf(i + d, n);
    const w = wireAt(t, place);
    for (const x of own(t, place).bulbs ?? t.bulbs ?? []) {
      // A short tail and a socket, then the glass.
      const [bx, by] = [d * W + x, w.y(x)];
      dot(g, bx + 0.6, by + DROP + 2.4, 3.4, 'rgba(8,5,14,0.16)');
      g.fillStyle = col;
      g.fillRect(bx - 1.3, by - 0.4, 2.6, 3.1);
      dot(g, bx, by + DROP, 2.5, '#5A5060');
      dot(g, bx - 0.8, by + DROP - 0.8, 0.6, 'rgba(255,255,255,0.28)');
    }
    for (const [x, y] of w.nails) {
      dot(g, d * W + x + 0.4, y + 1.4, 2.3, 'rgba(8,5,14,0.3)');
      dot(g, d * W + x, y - 0.3, 1.7, '#8A8290');
      dot(g, d * W + x - 0.4, y - 0.8, 0.7, '#D9D2DC');
    }
  }
}

/** The wire with its bulbs over the whole strip of `n` slides, as far as the canvas shows it. */
export function drawWire(ctx: CanvasRenderingContext2D, t: Thread, n: number, col: string) {
  const m = ctx.getTransform();
  const k = m.a;
  const tidy = (v: number) => Math.round(v * 1024) / 1024;
  const id = `${k}|${col}|`;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const wide = ctx.canvas.width;
  for (let i = 0; i < n; i++) {
    const [e0, e1, f] = [tidy(m.e + i * W * k), tidy(m.e + (i + 1) * W * k), tidy(m.f)];
    const [x, w, y] = [Math.floor(e0), Math.floor(e1) - Math.floor(e0), Math.floor(f)];
    if (x >= wide || x + w <= 0) continue;
    const near = [-1, 0, 1].map((d) => placeOf(i + d, n)).join();
    const ys = [t, t.cover, t.end].flatMap((e) => e?.points.flatMap((p) => [p[1], p[1] + (p[2] ?? 60)]) ?? []);
    const s = sprite(id + JSON.stringify([t, near, e0 - x, f - y]), k, [-6, 0, W + 6, Math.min(450, Math.max(...ys) + 40)], e0 - x, f - y, (g) => paintWire(g, t, col, i, n));
    ctx.drawImage(s.cv, s.x, 0, w, s.cv.height, x, y - s.y, w, s.cv.height);
  }
  const put = (s: Sprite, b: Bulb) => {
    const [x, y] = [Math.round(tidy(m.e + b.x * k)) - s.x, Math.round(tidy(m.f + b.y * k)) - s.y];
    if (x < wide && x + s.cv.width > 0) ctx.drawImage(s.cv, x, y);
  };
  const lit = allBulbs(t, n).filter((b) => b.on);
  ctx.globalCompositeOperation = 'screen';
  const halo = sprite(id + 'halo', k, [-75, -75, 75, 75], 0, 0, (g) => glow(g, 75, '240,162,75', 0.22));
  for (const b of lit) put(halo, b);
  ctx.globalCompositeOperation = 'source-over';
  const bulb = sprite(id + 'bulb', k, [-9, -9, 9, 9], 0, 0, (g) => {
    glow(g, 9, '255,196,107', 0.7);
    dot(g, 0, 0, 2.5, '#FFF3D6');
  });
  for (const b of lit) put(bulb, b);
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
const maps = new Map<string, [HTMLCanvasElement, HTMLCanvasElement]>();
/** Two small pictures of a photo's box: the colour of the light on it, and how much of the photo is there at all (nothing at its edge, little in the dark). */
function mapsOf(p: PhotoPart, bulbs: Bulb[]) {
  const r = p.lit!;
  const [cx, cy, cos, sin] = [p.x + p.w / 2, p.y + p.h / 2, Math.cos(p.rot ?? 0), Math.sin(p.rot ?? 0)];
  const lamps = bulbs.filter((b) => b.on && Math.hypot(b.x - cx, b.y - cy) < r + Math.hypot(p.w, p.h) / 2);
  const key = JSON.stringify([p.x, p.y, p.w, p.h, p.rot, r, lamps]);
  const had = maps.get(key);
  if (had) return had;
  const [nx, ny] = [Math.ceil(p.w / CELL), Math.ceil(p.h / CELL)];
  const pair = [0, 1].map(() => Object.assign(document.createElement('canvas'), { width: nx, height: ny })) as [HTMLCanvasElement, HTMLCanvasElement];
  const [g, h] = pair.map((c) => c.getContext('2d')!);
  const [light, there] = [g.createImageData(nx, ny), h.createImageData(nx, ny)];
  for (let j = 0, q = 0; j < ny; j++)
    for (let i = 0; i < nx; i++, q += 4) {
      const [u, v] = [((i + 0.5) / nx) * p.w, ((j + 0.5) / ny) * p.h];
      const [dx, dy] = [u - p.w / 2, v - p.h / 2];
      const [x, y] = [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
      let dark = 1;
      for (const b of lamps) dark *= 1 - 0.96 * ease(1.12 * (1 - Math.hypot(b.x - x, b.y - y) / r));
      const f = 1 - dark;
      // From the wall's own evening blue to warm light.
      light.data[q] = 62 + 193 * f;
      light.data[q + 1] = 54 + 186 * f;
      light.data[q + 2] = 84 + 126 * f;
      light.data[q + 3] = 255;
      there.data[q + 3] = 255 * ease(Math.min(u, p.w - u) / EDGE) * ease(Math.min(v, p.h - v) / EDGE) * (0.3 + 0.7 * ease(f * 1.5));
    }
  g.putImageData(light, 0, 0);
  h.putImageData(there, 0, 0);
  if (maps.size > 60) maps.clear();
  maps.set(key, pair);
  return pair;
}

/**
 * A photo seen by the light of the bulbs. `photo` draws it on the page as usual, so its crop, its place and touches on it work as for any photo;
 * then the light is laid on it, and the wall as it was before comes back over its edge and its dark parts. `k`: how far the light has come up.
 */
export function drawLit(ctx: CanvasRenderingContext2D, t: Thread, p: PhotoPart, i: number, n: number, k: number, photo: () => void) {
  const m = ctx.getTransform();
  const r = Math.abs(Math.sin(p.rot ?? 0)) + Math.abs(Math.cos(p.rot ?? 0));
  const half = (Math.max(p.w, p.h) * (r > 1.001 ? r : 1)) / 2 + 2;
  const [hw, hh] = p.rot ? [half, half] : [p.w / 2 + 2, p.h / 2 + 2];
  const [mx, my] = [i * W + p.x + p.w / 2, p.y + p.h / 2];
  const x0 = Math.max(0, Math.floor(m.e + (mx - hw) * m.a));
  const y0 = Math.max(0, Math.floor(m.f + (my - hh) * m.d));
  const [w, h] = [Math.min(ctx.canvas.width, Math.ceil(m.e + (mx + hw) * m.a)) - x0, Math.min(ctx.canvas.height, Math.ceil(m.f + (my + hh) * m.d)) - y0];
  if (w <= 0 || h <= 0) return photo();
  const wall = document.createElement('canvas');
  [wall.width, wall.height] = [w, h];
  const g = wall.getContext('2d');
  if (!g) return photo();
  g.drawImage(ctx.canvas, x0, y0, w, h, 0, 0, w, h);
  photo();
  const [light, there] = mapsOf({ ...p, x: i * W + p.x }, allBulbs(t, n, i - 2, i + 2));
  const lay = (c: CanvasRenderingContext2D, map: HTMLCanvasElement) => {
    c.translate(mx, my);
    c.rotate(p.rot ?? 0);
    c.imageSmoothingQuality = 'medium';
    c.drawImage(map, -p.w / 2, -p.h / 2, p.w, p.h);
  };
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  lay(ctx, light);
  ctx.restore();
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
