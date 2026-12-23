/*
 * Where a design's photo sits in its print, so that no face is cut: not by a join, the print's edge, the end of the post, or
 * anything lying on top. `joinCrop()` (crop.ts) asks here for designs only. It looks both ways and at a few zooms, and answers
 * with the least harm. Everything is in strip units from the photo's own proportions, so preview and saved file agree.
 */
import { SLIDE_W, type Face, type Pan } from '../types';

/** A turned box on the strip: its middle, half sizes, and turn. */
export type Slab = { x: number; y: number; hw: number; hh: number; cos: number; sin: number };
/** What a photo has round it. `over`: prints and cards painted later. `words`: the room of words (a face under one is no cut, but second best). `lift`: how far the print still has to settle. */
export type Near = { over: Slab[]; words: Slab[]; wide: number; tall: number; lift: number; /** The part's own zoom: the photo may go back out by this much. */ zoom: number; /** The moves its print has made (clear.ts), kept with the photo when the person drags it. */ at?: Pan['at'] };
/** The photo's box on the strip (a…f as in DOMMatrix, from 0,0), its size, and the photo's size in it at zoom 1. */
export type Frame = { a: number; b: number; c: number; d: number; e: number; f: number; w: number; h: number; dw: number; dh: number };
export type Place = { dx: number; dy: number; z: number };

/** Points of a head, in shares of the face box (brow to chin): the outer ones are hair, ears and neck. */
const U = [-0.14, 0, 0.17, 0.33, 0.5, 0.67, 0.83, 1, 1.14];
const V = [-0.35, -0.15, 0, 0.14, 0.3, 0.5, 0.7, 0.87, 1, 1.1];
const DOTS = V.flatMap((v) => U.map((u) => ({ u, v, kind: u < 0 || u > 1 || v < 0 || v > 1 ? 0 : u > 0.1 && u < 0.9 && v > 0.1 && v < 0.9 ? 2 : 1 })));
const COUNT = [0, 1, 2].map((k) => DOTS.filter((d) => d.kind === k).length);
const FACE = COUNT[1] + COUNT[2];
/** Closer crops, as in crop.ts. */
const ZOOMS = [1, 1.08, 1.16, 1.25];
/** Room between a head and a join. */
const CLEAR = 8;

export const within = (s: Slab, x: number, y: number) => {
  const [p, q] = [x - s.x, y - s.y];
  return Math.abs(p * s.cos + q * s.sin) < s.hw && Math.abs(q * s.cos - p * s.sin) < s.hh;
};

/** How bad one place is. `cut`: only real cuts through faces, for deciding whether to look further. `head`: with hair cut by a join. */
export type Harm = { all: number; cut: number; head: number };

export function harmOf(faces: Face[], g: Frame, near: Near, p: Place, unsure = false): Harm {
  const [dw, dh] = [g.dw * p.z, g.dh * p.z];
  const out: Harm = { all: 0, cut: 0, head: 0 };
  const last = Math.round(near.wide / SLIDE_W) - 1;
  faces.forEach((f, i) => {
    // The biggest face counts most.
    const weight = unsure ? 0.4 : i ? 0.6 : 1;
    let [lost, lostCore, hair, word] = [0, 0, 0, 0];
    let [x0, x1] = [Infinity, -Infinity];
    const on: number[][] = [];
    for (const { u, v, kind } of DOTS) {
      const [X, Y] = [(f.x + f.w * u) * dw + p.dx, (f.y + f.h * v) * dh + p.dy];
      const [x, y] = [g.a * X + g.c * Y + g.e, g.b * X + g.d * Y + g.f];
      const gone = X < -0.05 || Y < -0.05 || X > g.w + 0.05 || Y > g.h + 0.05 || x < -0.05 || y < -0.05 || x > near.wide + 0.05 || y > near.tall + 0.05 || near.over.some((s) => within(s, x, y));
      if (gone) {
        if (kind) lost++;
        else hair++;
        if (kind === 2) lostCore++;
        continue;
      }
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (kind === 2 && near.words.some((s) => within(s, x, y))) word++;
      const s = Math.max(0, Math.min(last, Math.floor(x / SLIDE_W)));
      (on[s] ??= [0, 0, 0])[kind]++;
    }
    let [cut, brush] = [0, 0];
    // A face wholly out of sight is a loss, not a cut.
    if (lost === FACE) cut = i || unsure ? 0.7 : 3;
    else {
      if (lost) cut += 0.35 + (1.5 * lost) / FACE + (lostCore ? 0.4 : 0);
      const parts = on.filter(Boolean);
      if (parts.length > 1) {
        const less = (n: number[]) => n.reduce((a, b) => a + b, 0) - Math.max(...n);
        const [skin, core, tips] = [less(parts.map((q) => q[1] + q[2])), less(parts.map((q) => q[2])), less(parts.map((q) => q[0]))];
        if (skin) cut += 0.5 + (1.2 * skin) / FACE + (core ? 0.4 : 0);
        brush = 0.12 + (0.4 * tips) / COUNT[0];
      } else if (parts.length) {
        const j = Math.round(((x0 + x1) / 2 / SLIDE_W - 0.5)) * SLIDE_W;
        const room = Math.min(j > 0 ? x0 - j : 1e9, j + SLIDE_W < near.wide ? j + SLIDE_W - x1 : 1e9);
        if (room < CLEAR) brush = 0.06 * (1 - room / CLEAR);
      }
    }
    out.cut += cut * weight;
    out.head += (cut + brush) * weight;
    out.all += (cut + brush + (0.06 * hair) / COUNT[0] + (0.15 * word) / COUNT[2]) * weight;
  });
  return out;
}

/** How far a box that may be no face can shift a photo that has a sure one, in shares of the print: a nudge, not another picture. */
const NUDGE = 0.1;
const sum = (a: Harm, b: Harm): Harm => ({ all: a.all + b.all, cut: a.cut + b.cut, head: a.head + b.head });

/**
 * The best place, starting from `at` (today's crop, zoom 1). When today's crop cuts nothing it is given back as it is.
 * `free`: the person fixed the height themselves when false. `maybe`: boxes that may be no face at all. They are looked at last and
 * only choose between places where the sure faces are as whole as they can be. `sure`: the harm to those alone.
 */
export function findPlace(faces: Face[], g: Frame, near: Near, at: { dx: number; dy: number }, free = true, maybe: Face[] = []): { place: Place; harm: Harm; sure: Harm; moved: boolean } {
  const start: Place = { ...at, z: 1 };
  const over = near.over.filter((s) => {
    const r = Math.hypot(s.hw, s.hh) + Math.hypot(g.w, g.h) / 2;
    const [mx, my] = [(g.a * g.w + g.c * g.h) / 2 + g.e, (g.b * g.w + g.d * g.h) / 2 + g.f];
    return Math.hypot(s.x - mx, s.y - my) < r;
  });
  const around = { ...near, over };
  const sureAt = (p: Place) => harmOf(faces, g, around, p);
  let place = start;
  let sure = sureAt(start);
  if (sure.head >= 0.02) [place, sure] = search(g, near, at, free, start, sureAt);
  if (!maybe.length) return { place, harm: sure, sure, moved: place !== start };
  const unsureAt = (p: Place) => harmOf(maybe, g, around, p, true);
  const doubt = unsureAt(place);
  let harm = sum(sure, doubt);
  if (doubt.head >= 0.02) {
    const [from, least, was] = [place, sure, harm];
    const far = (p: Place) => Math.abs((g.w / 2 - p.dx) / p.z - (g.w / 2 - from.dx) / from.z) > NUDGE * g.w || Math.abs((g.h / 2 - p.dy) / p.z - (g.h / 2 - from.dy) / from.z) > NUDGE * g.h;
    [place, harm] = search(g, near, at, free, place, (p) => {
      if (faces.length && far(p)) return null;
      const h = sureAt(p);
      return h.cut > least.cut + 1e-6 || h.head > least.head + 1e-6 ? null : sum(h, unsureAt(p));
    });
    // Still cut, near enough as before: then the photo has moved for nothing.
    if (unsureAt(place).head > doubt.head / 2) [place, harm] = [from, was];
    sure = sureAt(place);
  }
  return { place, harm, sure, moved: place !== start };
}

/** Looks both ways and at a few zooms for the place with the least harm. `harmAt`: null for a place that is not allowed. */
function search(g: Frame, near: Near, at: { dx: number; dy: number }, free: boolean, start: Place, harmAt: (p: Place) => Harm | null): [Place, Harm] {
  const clamp = (v: number, a: number) => Math.min(0, Math.max(a, v));
  const rate = (p: Place): [number, Harm] | null => {
    const h = harmAt(p);
    if (!h) return null;
    // Compared at the photo's middle, so a zoom alone is no move.
    const mx = (g.w / 2 - p.dx) / p.z - (g.w / 2 - at.dx);
    const my = (g.h / 2 - p.dy) / p.z - (g.h / 2 - at.dy);
    return [h.all + (0.06 * Math.abs(mx)) / g.w + (0.06 * Math.abs(my)) / g.h + (p.z > 1 ? 0.3 * (p.z - 1) : 0.1 * (1 - p.z)), h];
  };
  let best = start;
  let [cost, harm] = rate(start)!;
  const take = (p: Place) => {
    const r = rate(p);
    if (r && r[0] < cost - 1e-6) [best, cost, harm] = [p, ...r];
  };
  for (const z of near.zoom > 1.01 ? [1 / near.zoom, (1 + 1 / near.zoom) / 2, ...ZOOMS] : ZOOMS) {
    const [ex, ey] = [g.w - g.dw * z, g.h - g.dh * z];
    const [nx, ny] = [ex < -0.5 ? 20 : 0, free && ey < -0.5 ? 14 : 0];
    const sy = clamp(g.h / 2 - (g.h / 2 - at.dy) * z, ey);
    for (let i = 0; i <= nx; i++) for (let j = -1; j <= ny; j++) take({ dx: nx ? (ex * i) / nx : ex / 2, dy: j < 0 || !ny ? sy : (ey * j) / ny, z });
  }
  // Close in on the best one.
  for (let [stepX, stepY] = [(g.dw * best.z - g.w) / 20, (g.dh * best.z - g.h) / 14]; Math.max(stepX, stepY) > 0.4; stepX /= 2, stepY /= 2) {
    const from = best;
    for (const i of [-1, 0, 1]) for (const j of free ? [-1, 0, 1] : [0]) take({ dx: clamp(from.dx + i * stepX, g.w - g.dw * from.z), dy: clamp(from.dy + j * stepY, g.h - g.dh * from.z), z: from.z });
  }
  return [best, harm];
}
