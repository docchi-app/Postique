/*
 * Where a design's photo sits in its print, so that no face is cut: not by a join, the print's edge, the end of the post, or
 * anything lying on top. `joinCrop()` (crop.ts) asks here for designs only. It looks both ways and at a few zooms, and answers
 * with the least harm. Everything is in strip units from the photo's own proportions, so preview and saved file agree.
 */
import { inShape, type PhotoShape } from '../shapes';
import { SLIDE_W, type Face, type Pan } from '../types';

/** A turned box on the strip: its middle, half sizes, and turn. */
export type Slab = { x: number; y: number; hw: number; hh: number; cos: number; sin: number };
/** What a photo has round it. `over`: prints and cards painted later. `words`: the room of words (a face under one is no cut, but second best). `lift`: how far the print still has to settle. */
export type Near = { /** What the picture is cut to: a face outside it is cut. */ cut: PhotoShape; over: Slab[]; words: Slab[]; wide: number; tall: number; lift: number; /** See PhotoPart.top0. */ top?: number; /** The part's own zoom: the photo may go back out by this much. */ zoom: number; /** A slice: the people in it are kept whole, seen or not by the face finder (whole.ts). */ whole?: true; /** The moves its print has made (clear.ts), kept with the photo when the person drags it. */ at?: Pan['at'] };
/** The photo's box on the strip (a…f as in DOMMatrix, from 0,0), its size, and the photo's size in it at zoom 1. */
export type Frame = { a: number; b: number; c: number; d: number; e: number; f: number; w: number; h: number; dw: number; dh: number };
export type Place = { dx: number; dy: number; z: number };

/** Points of a head, in shares of the face box (brow to chin): the outer ones are hair, ears and neck. */
const U = [-0.14, 0, 0.17, 0.33, 0.5, 0.67, 0.83, 1, 1.14];
const V = [-0.35, -0.15, 0, 0.14, 0.3, 0.5, 0.7, 0.87, 1, 1.1];
const DOTS = V.flatMap((v) => U.map((u) => ({ u, v, kind: u < 0 || u > 1 || v < 0 || v > 1 ? 0 : u > 0.1 && u < 0.9 && v > 0.1 && v < 0.9 ? 2 : 1 })));
const COUNT = [0, 1, 2].map((k) => DOTS.filter((d) => d.kind === k).length);
/** The same points in the order that shows soonest that a place is bad: the middle of the face first, each kind from the outside in. */
const ORDER = [...DOTS].sort((a, b) => b.kind - a.kind || Math.hypot(b.u - 0.5, b.v - 0.5) - Math.hypot(a.u - 0.5, a.v - 0.5));
const [DOT_U, DOT_V, DOT_KIND] = [Float64Array.from(ORDER, (d) => d.u), Float64Array.from(ORDER, (d) => d.v), Uint8Array.from(ORDER, (d) => d.kind)];
/** Points in sight on each slide, by kind: three numbers a slide. Kept between calls, so that a place costs no memory. */
let seen = new Int32Array(30);
const FACE = COUNT[1] + COUNT[2];
/** The outermost of those points, each way. */
const [U0, U1, V0, V1] = [U[0], U[U.length - 1], V[0], V[V.length - 1]];
/** Closer crops, as in crop.ts. */
const ZOOMS = [1, 1.08, 1.16, 1.25];
/** Room between a head and a join. */
const CLEAR = 8;

export const within = (s: Slab, x: number, y: number) => {
  const p = x - s.x;
  const q = y - s.y;
  return Math.abs(p * s.cos + q * s.sin) < s.hw && Math.abs(q * s.cos - p * s.sin) < s.hh;
};

/** How bad one place is. `cut`: only real cuts through faces, for deciding whether to look further. `head`: with hair cut by a join. */
export type Harm = { all: number; cut: number; head: number };

/** Can any of the slabs hold a point of the upright box from x0,y0 to x1,y1? */
const reaching = (slabs: Slab[], x0: number, y0: number, x1: number, y1: number) =>
  slabs.filter((s) => {
    const [c, n] = [Math.abs(s.cos), Math.abs(s.sin)];
    const [ex, ey] = [s.hw * c + s.hh * n + 0.01, s.hw * n + s.hh * c + 0.01];
    return s.x + ex > x0 && s.x - ex < x1 && s.y + ey > y0 && s.y - ey < y1;
  });

/** `enough`: true of a total harm that already loses, so the rest need not be added up; the answer is then only that far. */
export function harmOf(faces: Face[], g: Frame, near: Near, p: Place, unsure = false, enough?: (harm: number) => boolean): Harm {
  const [dw, dh] = [g.dw * p.z, g.dh * p.z];
  const out: Harm = { all: 0, cut: 0, head: 0 };
  const last = Math.round(near.wide / SLIDE_W) - 1;
  let full = false;
  faces.forEach((f, i) => {
    if (full) return;
    // The box round the whole head, in the photo's print and on the strip. Most places leave a head well clear of everything.
    const [X0, X1] = [(f.x + f.w * U0) * dw + p.dx, (f.x + f.w * U1) * dw + p.dx];
    const [Y0, Y1] = [(f.y + f.h * V0) * dh + p.dy, (f.y + f.h * V1) * dh + p.dy];
    const [ax, bx, cy, dy] = [g.a * X0, g.a * X1, g.c * Y0, g.c * Y1];
    const [left, right] = [Math.min(ax, bx) + Math.min(cy, dy) + g.e, Math.max(ax, bx) + Math.max(cy, dy) + g.e];
    const [by, dd, ey, fy] = [g.b * X0, g.b * X1, g.d * Y0, g.d * Y1];
    const [top, bottom] = [Math.min(by, dd) + Math.min(ey, fy) + g.f, Math.max(by, dd) + Math.max(ey, fy) + g.f];
    const over = reaching(near.over, left, top, right, bottom);
    const words = reaching(near.words, left, top, right, bottom);
    /** Inside what the picture is cut to. The shapes bulge outwards, so a box is inside when its corners are. */
    const shown = (X: number, Y: number) => near.cut === 'rect' || inShape(near.cut, X / g.w, Y / g.h);
    // All of it in sight, on one slide, clear of the joins, under nothing: no harm to add up.
    if (shown(X0, Y0) && shown(X1, Y0) && shown(X0, Y1) && shown(X1, Y1) && !over.length && !words.length && X0 >= 0 && Y0 >= 0 && X1 <= g.w && Y1 <= g.h && left >= 0 && top >= 0 && right <= near.wide && bottom <= near.tall) {
      const slide = Math.max(0, Math.min(last, Math.floor(left / SLIDE_W)));
      const j = Math.round(((left + right) / 2 / SLIDE_W - 0.5)) * SLIDE_W;
      if (slide === Math.max(0, Math.min(last, Math.floor(right / SLIDE_W))) && Math.min(j > 0 ? left - j : 1e9, j + SLIDE_W < near.wide ? j + SLIDE_W - right : 1e9) >= CLEAR) return;
    }
    // The biggest face counts most.
    const weight = unsure ? 0.4 : i ? 0.6 : 1;
    let [lost, lostCore, hair, word, inSight] = [0, 0, 0, 0, 0];
    let [x0, x1] = [Infinity, -Infinity];
    if (seen.length < (last + 1) * 3) seen = new Int32Array((last + 1) * 3);
    seen.fill(0);
    let [first, other] = [-1, false];
    /** Points of one or two kinds that are not on the slide with the most of them. */
    const less = (one: number, two: number) => {
      let [all, most] = [0, 0];
      for (let s = 0; s <= last; s++) {
        const q = seen[s * 3 + one] + (two < 0 ? 0 : seen[s * 3 + two]);
        all += q;
        if (q > most) most = q;
      }
      return all - most;
    };
    /** What the points on more than one slide add: `cut` through the face, `brush` through the hair. */
    let [split, brush] = [0, 0];
    const divide = () => {
      const [skin, core, tips] = [less(1, 2), less(2, -1), less(0, -1)];
      split = skin ? 0.5 + (1.2 * skin) / FACE + (core ? 0.4 : 0) : 0;
      brush = 0.12 + (0.4 * tips) / COUNT[0];
    };
    /** The least this face can add, going by the points looked at so far: it only grows with each one. A face wholly lost is on no slide. */
    const least = () => {
      if (other && inSight) divide();
      return out.all + ((lost ? Math.min(0.35 + (1.5 * lost) / FACE + (lostCore ? 0.4 : 0), i || unsure ? 0.7 : 3) : 0) + (other && inSight ? split + brush : 0) + (0.06 * hair) / COUNT[0] + (0.15 * word) / COUNT[2]) * weight;
    };
    for (let k = 0; k < DOT_U.length; k++) {
      const kind = DOT_KIND[k];
      const X = (f.x + f.w * DOT_U[k]) * dw + p.dx;
      const Y = (f.y + f.h * DOT_V[k]) * dh + p.dy;
      const x = g.a * X + g.c * Y + g.e;
      const y = g.b * X + g.d * Y + g.f;
      let news = false;
      let gone = X < -0.05 || Y < -0.05 || X > g.w + 0.05 || Y > g.h + 0.05 || x < -0.05 || y < -0.05 || x > near.wide + 0.05 || y > near.tall + 0.05 || (near.cut !== 'rect' && !shown(X, Y));
      for (let q = 0; !gone && q < over.length; q++) gone = within(over[q], x, y);
      if (gone) {
        news = !lost && !hair;
        if (kind) lost++;
        else hair++;
        if (kind === 2) lostCore++;
      } else {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (kind) inSight++;
        if (kind === 2) for (let q = 0; q < words.length; q++) if (within(words[q], x, y)) { word++; break; }
        const s = Math.max(0, Math.min(last, Math.floor(x / SLIDE_W)));
        seen[s * 3 + kind]++;
        if (first < 0) first = s;
        else if (s !== first && !other) news = other = true;
      }
      if (enough && (news || (k % 8 === 7 && (lost || hair || other || word)))) {
        const so = least();
        if (enough(so)) {
          out.all = so;
          full = true;
          return;
        }
      }
    }
    let cut = 0;
    // A face wholly out of sight is a loss, not a cut.
    if (lost === FACE) [cut, brush] = [i || unsure ? 0.7 : 3, 0];
    else {
      if (lost) cut += 0.35 + (1.5 * lost) / FACE + (lostCore ? 0.4 : 0);
      if (other) {
        divide();
        cut += split;
      } else if (first >= 0) {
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
  const sureAt = (p: Place, enough?: (harm: number) => boolean) => harmOf(faces, g, around, p, false, enough);
  let place = start;
  let sure = sureAt(start);
  if (sure.head >= 0.02) [place, sure] = search(g, near, at, free, start, sureAt);
  if (!maybe.length) return { place, harm: sure, sure, moved: place !== start };
  const unsureAt = (p: Place, enough?: (harm: number) => boolean) => harmOf(maybe, g, around, p, true, enough);
  const doubt = unsureAt(place);
  let harm = sum(sure, doubt);
  if (doubt.head >= 0.02) {
    const [from, least, was] = [place, sure, harm];
    const far = (p: Place) => Math.abs((g.w / 2 - p.dx) / p.z - (g.w / 2 - from.dx) / from.z) > NUDGE * g.w || Math.abs((g.h / 2 - p.dy) / p.z - (g.h / 2 - from.dy) / from.z) > NUDGE * g.h;
    [place, harm] = search(g, near, at, free, place, (p, enough) => {
      if (faces.length && far(p)) return null;
      const h = sureAt(p, enough);
      if (enough?.(h.all)) return null;
      return h.cut > least.cut + 1e-6 || h.head > least.head + 1e-6 ? null : sum(h, unsureAt(p, enough && ((more) => enough(h.all + more))));
    });
    // Still cut, near enough as before: then the photo has moved for nothing.
    if (unsureAt(place).head > doubt.head / 2) [place, harm] = [from, was];
    sure = sureAt(place);
  }
  return { place, harm, sure, moved: place !== start };
}

type Found = ReturnType<typeof findPlace>;
/** Answers by photo (its list of faces), then by everything else the answer hangs on. */
const answers = new WeakMap<Face[], Map<string, Found & { of: Face[] }>>();
const NONE: Face[] = [];
/** Answers kept for one photo: the keys are long, and a post has many photos. */
const KEEP = 300;
/** `findPlace`, which remembers: the same photo in the same print is asked about again whenever another photo of the slide changes. */
export function placeOnce(faces: Face[], g: Frame, near: Near, at: { dx: number; dy: number }, free = true, maybe: Face[] = NONE): Found {
  const of = faces.length ? faces : maybe;
  const slab = (s: Slab) => `${s.x},${s.y},${s.hw},${s.hh},${s.cos},${s.sin}`;
  const key = [g.a, g.b, g.e, g.f, g.w, g.h, g.dw, g.dh, JSON.stringify(near.cut), near.wide, near.tall, near.zoom, at.dx, at.dy, free, faces.length, maybe.length, near.over.map(slab).join(';'), near.words.map(slab).join(';')].join('|');
  let mine = answers.get(of);
  if (!mine) answers.set(of, (mine = new Map()));
  let hit = mine.get(key);
  if (hit?.of !== maybe) {
    if (mine.size >= KEEP) mine.clear();
    mine.set(key, (hit = { ...findPlace(faces, g, near, at, free, maybe), of: maybe }));
  }
  return hit!;
}

/** Looks both ways and at a few zooms for the place with the least harm. `harmAt`: null for a place that is not allowed. */
function search(g: Frame, near: Near, at: { dx: number; dy: number }, free: boolean, start: Place, harmAt: (p: Place, enough?: (harm: number) => boolean) => Harm | null): [Place, Harm] {
  const clamp = (v: number, a: number) => Math.min(0, Math.max(a, v));
  /** Null also when the move alone already costs `than`: harm only adds to it, so it need not be worked out. */
  const rate = (p: Place, than = Infinity): [number, Harm] | null => {
    // Compared at the photo's middle, so a zoom alone is no move.
    const mx = (g.w / 2 - p.dx) / p.z - (g.w / 2 - at.dx);
    const my = (g.h / 2 - p.dy) / p.z - (g.h / 2 - at.dy);
    const total = (harm: number) => harm + (0.06 * Math.abs(mx)) / g.w + (0.06 * Math.abs(my)) / g.h + (p.z > 1 ? 0.3 * (p.z - 1) : 0.1 * (1 - p.z));
    if (total(0) >= than) return null;
    const h = harmAt(p, than < Infinity ? (harm) => total(harm) >= than : undefined);
    return h && [total(h.all), h];
  };
  let best = start;
  let [cost, harm] = rate(start)!;
  /** What the best place costs at most, found by a first look at a few. Far above that, a place need not be worked out: it would only be best for a while. */
  let limit = cost;
  let looking = true;
  const take = (p: Place) => {
    if (looking) {
      const r = rate(p, limit);
      if (r && r[0] < limit) limit = r[0];
      return;
    }
    const r = rate(p, Math.min(cost - 1e-6, limit + 1e-4));
    if (r && r[0] < cost - 1e-6) [best, cost, harm] = [p, ...r];
  };
  const zooms = near.zoom > 1.01 ? [1 / near.zoom, (1 + 1 / near.zoom) / 2, ...ZOOMS] : ZOOMS;
  const grid = (z: number, step: number) => {
    const [ex, ey] = [g.w - g.dw * z, g.h - g.dh * z];
    const [nx, ny] = [ex < -0.5 ? 20 : 0, free && ey < -0.5 ? 14 : 0];
    const sy = clamp(g.h / 2 - (g.h / 2 - at.dy) * z, ey);
    for (let i = 0; i <= nx; i += step) for (let j = -1; j <= ny; j += step) take({ dx: nx ? (ex * i) / nx : ex / 2, dy: j < 0 || !ny ? sy : (ey * j) / ny, z });
  };
  for (const z of zooms) grid(z, 3);
  looking = false;
  for (const z of zooms) grid(z, 1);
  // Close in on the best one.
  for (let [stepX, stepY] = [(g.dw * best.z - g.w) / 20, (g.dh * best.z - g.h) / 14]; Math.max(stepX, stepY) > 0.4; stepX /= 2, stepY /= 2) {
    const from = best;
    for (const i of [-1, 0, 1]) for (const j of free ? [-1, 0, 1] : [0]) take({ dx: clamp(from.dx + i * stepX, g.w - g.dw * from.z), dy: clamp(from.dy + j * stepY, g.h - g.dh * from.z), z: from.z });
  }
  return [best, harm];
}
