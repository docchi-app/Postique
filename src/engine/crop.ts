import { SLIDE_W, type CropBias, type CropPick, type Face, type Img, type Pan, type PhotoInfo } from './types';
import { findPlace, type Near } from './design/place';
import { figuresIn, wholeAt } from './design/whole';

export const MAX_PAN_ZOOM = 4;
/** Below 1 only in a design whose own zoom was taken back to keep a face whole; `cover()` never lets a gap show. */
const MIN_PAN_ZOOM = 0.4;

/** A light copy of the photo carrying the slot's crop pick. Preview, saved file, share and draft thumbnail all go through here. */
export function withCrop(img: Img, pick: CropPick | undefined): Img {
  if (!pick || pick === 'auto') return img;
  return typeof pick === 'string' ? { ...img, bias: pick } : { ...img, pan: pick };
}

/** A zoomed photo is decoded bigger for the saved file, so 4x stays as sharp as the original allows. */
export function zoomedSide(img: Img, side: number) {
  return img.pan ? Math.max(side, Math.min(4096, Math.round(side * img.pan.z))) : side;
}

/** A stored pan, checked: anything odd is dropped, so the photo falls back to the automatic crop. */
export function readPan(p: unknown): Pan | null {
  const o = p as Pan | null;
  if (!o || ![o.z, o.u, o.v].every((n) => typeof n === 'number' && Number.isFinite(n))) return null;
  const at = Object.entries(o.at && typeof o.at === 'object' ? o.at : {}).filter(([, by]) => typeof by === 'number' && Math.abs(by) <= SLIDE_W);
  return { z: Math.min(MAX_PAN_ZOOM, Math.max(MIN_PAN_ZOOM, o.z)), u: Math.min(1, Math.max(0, o.u)), v: Math.min(1, Math.max(0, o.v)), ...(at.length ? { at: Object.fromEntries(at) } : {}) };
}

/*
 * Smart crop. `cover()` asks `cropFor()` where to put a photo inside its box. With no faces found and
 * no override, the answer is exactly what `cover()` always did (centred sideways, the template's own
 * `fy` up and down), so a photo without faces looks the same as before.
 *
 * With faces, the window the box shows is moved the shortest way that keeps every face in view (with
 * headroom above), or the biggest face when they do not all fit. The window is worked out from the
 * photo and the box alone, so it is the same in the preview and in a saved file, and a slow push-in
 * zoom moves it smoothly instead of making it jump.
 */

/** Seconds the crop takes to ease when a photo's faces arrive or the person picks another crop. */
const EASE_MS = 280;

/** Live mode: the editor preview eases a crop change. Saved files never do. */
export const cropLive = { on: false, now: 0 };

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

type Cfg = { faces: Face[] | null; /** Read by designs only (`solveNear`). */ maybe: Face[] | null; sal: { x: number; y: number } | null; bias: CropBias };
type Iv = { a: number; b: number };

/** How far past a face the window should reach: hair above, a little under the chin, a little to each side. */
const PAD_TOP = 0.5;
const PAD_BOTTOM = 0.2;
const PAD_SIDE = 0.2;

/** Faces small next to the biggest one (people far behind) never decide the crop. */
const MIN_REL_H = 0.4;
/*
 * A weak "face" is usually a face-shaped patch of rock or a poster. Better to miss a small face in a
 * crowd than to move the crop of a landscape: nothing counts unless the best box is confident, and then
 * only the boxes that are nearly as sure.
 */
const MIN_BEST = 0.8;
const MIN_SCORE = 0.7;

/** Keeps the faces that decide the crop, biggest first. Done once, when the faces are found. */
export function mainFaces(faces: Face[]): Face[] {
  const best = Math.max(0, ...faces.map((f) => f.score ?? 1));
  if (best < MIN_BEST) return [];
  const ok = faces.filter((f) => (f.score ?? 1) >= MIN_SCORE);
  const big = Math.max(...ok.map((f) => f.h));
  return ok.filter((f) => f.h >= big * MIN_REL_H).sort((a, b) => b.w * b.h - a.w * a.h);
}

/** Below this a box is noise more often than a face. */
const MAYBE_SCORE = 0.6;

/** The boxes just under the line, biggest first: for designs, which cut photos in more places. `main`: what `mainFaces()` kept. */
export function maybeFaces(faces: Face[], main: Face[]): Face[] {
  const ok = faces.filter((f) => (f.score ?? 1) >= MAYBE_SCORE && !main.includes(f));
  const big = Math.max(...(main.length ? main : ok).map((f) => f.h));
  return ok.filter((f) => f.h >= big * MIN_REL_H).sort((a, b) => b.w * b.h - a.w * a.h);
}

function span(faces: Face[], vertical: boolean): { all: Iv; big: Iv } {
  const iv = (f: Face): Iv =>
    vertical ? { a: f.y - f.h * PAD_TOP, b: f.y + f.h * (1 + PAD_BOTTOM) } : { a: f.x - f.w * PAD_SIDE, b: f.x + f.w * (1 + PAD_SIDE) };
  let a = Infinity;
  let b = -Infinity;
  for (const f of faces) {
    const v = iv(f);
    if (v.a < a) a = v.a;
    if (v.b > b) b = v.b;
  }
  return { all: { a, b }, big: iv(faces[0]) };
}

/**
 * One axis. `def` is where the template would put the window (0 = start of the photo, 1 = end).
 * `L` is the photo's length on this axis and `B` the box's, both in the same units. Returns the new
 * 0..1 position of the window. Everything is a clamp of smooth functions, so it moves smoothly as the
 * zoom changes.
 */
function place(def: number, L: number, B: number, v: { all: Iv; big: Iv }): number {
  const spare = L - B;
  if (spare < 0.5) return def;
  const win = B / L;
  const maxTop = spare / L;
  const top0 = def * maxTop;
  const lo = v.all.b - win;
  const hi = v.all.a;
  let top: number;
  if (lo <= hi) {
    top = clamp(top0, lo, hi);
  } else {
    // They do not all fit. Follow the biggest face; blend over to it as the miss grows, so there is no jump.
    const l2 = v.big.b - win;
    const h2 = v.big.a;
    const one = l2 <= h2 ? clamp(top0, l2, h2) : (v.big.a + v.big.b) / 2 - win / 2;
    const k = clamp((lo - hi) / (0.15 * win));
    top = ((lo + hi) / 2) * (1 - k) + one * k;
  }
  top = clamp(top, 0, maxTop);
  return top === top0 ? def : top / maxTop;
}

/** How much of the photo (0..1) around a sample's focus point stays in frame. */
const FOCUS_R = 0.16;

const BIAS_Y: Record<CropBias, number> = { auto: -1, top: 0, centre: 0.5, bottom: 1 };

const out = { fx: 0.5, fy: 0.4 };
const tmp = { fx: 0.5, fy: 0.4 };

function solve(cfg: Cfg, dw: number, dh: number, w: number, h: number, fy0: number, o: { fx: number; fy: number }, fx0 = 0.5, top?: number) {
  o.fx = fx0;
  o.fy = fy0;
  if (cfg.bias !== 'auto') {
    // The person's pick wins over everything: up and down only.
    o.fy = BIAS_Y[cfg.bias];
    return;
  }
  if (cfg.faces && cfg.faces.length) {
    o.fx = place(fx0, dw, w, span(cfg.faces, false));
    o.fy = place(fy0, dh, h, span(cfg.faces, true));
    return;
  }
  if (top !== undefined) o.fy = top;
  if (cfg.sal) {
    // No face finder in this browser: lean on where the picture is busiest, but only sideways. Up and down the
    // template's own spot is kept: the busiest part of a portrait is usually the clothes, not the face.
    const r = 0.14;
    o.fx = place(fx0, dw, w, { all: { a: cfg.sal.x - r, b: cfg.sal.x + r }, big: { a: cfg.sal.x - r, b: cfg.sal.x + r } });
  }
}

function cfgOf(img: Img): Cfg {
  const info = img.info;
  const ready = !!info && info.state !== 'pending';
  return {
    faces: ready && info!.faces.length ? info!.faces : null,
    maybe: ready && info!.maybe?.length ? info!.maybe : null,
    sal: ready && info!.kind === 'saliency' ? info!.focus : null,
    bias: img.bias ?? 'auto',
  };
}

const same = (a: Cfg, b: Cfg) => a.bias === b.bias && a.faces === b.faces && a.maybe === b.maybe && a.sal === b.sal;

type Ease = { cfg: Cfg; from: Cfg; t0: number };

/** Live: ease when what decides the crop changes (faces arrive, a new pick). */
function easeState(info: PhotoInfo, cfg: Cfg): Ease {
  let e = info.ease as Ease | undefined;
  if (!e) {
    e = info.ease = { cfg, from: cfg, t0: -1e9 };
  } else if (!same(e.cfg, cfg)) {
    e.from = e.cfg;
    e.cfg = cfg;
    e.t0 = cropLive.now;
  }
  return e;
}

/**
 * Where `cover()` puts the photo: `fx` and `fy` are 0..1 positions of the visible window along the
 * overflow (0 = the start of the photo, 1 = the end). `dw`/`dh` are the photo's drawn size, `w`/`h`
 * the box, `fy0` the template's own up-and-down position, `fx0` its left-and-right one (0.5 = centre).
 * `top`: used in place of `fy0` for a person's photo with no known face (a design's `keepTop`). The result is a shared object, read at once.
 */
export function cropFor(img: Img, dw: number, dh: number, w: number, h: number, fy0: number, fx0 = 0.5, top?: number) {
  const info = img.info;
  // The person's own place: no easing, the photo follows the finger. Clamped, so the box never shows a gap.
  const pan = img.pan;
  if (pan) {
    out.fx = dw - w > 0.5 ? clamp((pan.u * dw - w / 2) / (dw - w)) : 0.5;
    out.fy = dh - h > 0.5 ? clamp((pan.v * dh - h / 2) / (dh - h)) : 0.5;
    // Putting it back jumps straight to the automatic crop.
    if (info) info.ease = undefined;
    return out;
  }
  if (!info && !img.bias) {
    out.fx = fx0;
    out.fy = img.sample ? fy0 : (top ?? fy0);
    // A sample photo has a hand-set point to keep in frame, so it needs no face finder. A spot has nothing to look at.
    const f = img.sample?.focus;
    if (f) {
      out.fx = place(fx0, dw, w, { all: { a: f.x - FOCUS_R, b: f.x + FOCUS_R }, big: { a: f.x - FOCUS_R, b: f.x + FOCUS_R } });
      out.fy = place(fy0, dh, h, { all: { a: f.y - FOCUS_R, b: f.y + FOCUS_R }, big: { a: f.y - FOCUS_R, b: f.y + FOCUS_R } });
    }
    return out;
  }
  const cfg = cfgOf(img);
  if (!cropLive.on || !info) {
    solve(cfg, dw, dh, w, h, fy0, out, fx0, top);
    return out;
  }
  const e = easeState(info, cfg);
  const k = easeOut((cropLive.now - e.t0) / EASE_MS);
  solve(e.cfg, dw, dh, w, h, fy0, out, fx0, top);
  if (k < 1) {
    solve(e.from, dw, dh, w, h, fy0, tmp, fx0, top);
    out.fx = tmp.fx + (out.fx - tmp.fx) * k;
    out.fy = tmp.fy + (out.fy - tmp.fy) * k;
  }
  return out;
}

/*
 * Photos that run across a join (`own` on a SeqSpec). A post is cut into slides every SLIDE_W units, so a face there is cut in half.
 * While such a strip is drawn, `strip` knows where the joins are and `joinCrop()` moves the photo sideways, and zooms it a little
 * if that is not enough, so that every join passes beside the faces. It works in design units from the photo's own proportions, so
 * the preview, a saved slide and a video get the same answer.
 */
const strip = { ctx: null as CanvasRenderingContext2D | null, inv: null as DOMMatrix | null, n: 0 };

/** Called before the slides are drawn, with the strip's own transform set. */
export function openStrip(ctx: CanvasRenderingContext2D, n: number) {
  strip.ctx = ctx;
  strip.inv = ctx.getTransform().inverse();
  strip.n = n;
}
export function closeStrip() {
  strip.ctx = strip.inv = null;
}

/** Room between a face and a join. */
const CLEAR = 12;
const ZOOMS = [1, 1.05, 1.1, 1.15, 1.2, 1.25];

/** `cx`, `cy`: the point of the photo (0..1) in the middle of the box. `z`: extra zoom. `own`: moved because of a join. */
type Spot = { cx: number; cy: number; z: number; own: boolean };
/** The box (from 0,0), the photo's size in it, the template's own position, the right limit for faces, how much of the box's edge is hidden, and the joins: x = j - k * y. */
type Room = { w: number; h: number; dw: number; dh: number; fx: number; fy: number; to: number; inset: number; joins: number[]; k: number };

type Harm = { main: number; rest: number; hurtMain: number; hurtRest: number };
/** The main face decides; the rest only between equals. */
const less = (main: number, rest: number, main2: number, rest2: number) => (Math.abs(main - main2) > 0.5 ? main < main2 : rest < rest2 - 1e-6);

function solveJoin(cfg: Cfg, g: Room): Spot {
  const { w, h, to, joins, k } = g;
  const at = { fx: 0, fy: 0 };
  /** How much of each face today's crop leaves inside the box: across, and up and down. */
  let kept: { wide: number; tall: number }[] | null = null;
  let best: Spot | null = null;
  let least: Harm | null = null;
  for (const z of ZOOMS) {
    const dw = g.dw * z;
    const dh = g.dh * z;
    solve(cfg, dw, dh, w, h, g.fy, at, g.fx);
    const dx0 = (w - dw) * at.fx;
    let dy = (h - dh) * at.fy;
    const m = cfg.faces?.[0];
    if (m && z > 1 && cfg.bias === 'auto' && m.h * dh <= h - 2 * g.inset) {
      // A closer crop makes the biggest face taller: move just enough to keep it whole.
      dy = clamp(clamp(dy, g.inset - m.y * dh, h - g.inset - (m.y + m.h) * dh), h - dh, 0);
    }
    const spot = (dx: number, own: boolean): Spot => ({ cx: (w / 2 - dx) / dw, cy: (h / 2 - dy) / dh, z, own });
    if (!cfg.faces) return spot(dx0, false);
    // Each face from left to right (before the photo is moved), and how far a tilted join leans over its height.
    const faces = cfg.faces.map((f) => {
      const a = k * (f.y * dh + dy);
      const b = k * ((f.y + f.h) * dh + dy);
      const tall = Math.max(0, Math.min((f.y + f.h) * dh + dy, h - g.inset) - Math.max(f.y * dh + dy, g.inset)) / (f.h * dh);
      return { l: f.x * dw, r: (f.x + f.w) * dw, lo: Math.min(a, b), hi: Math.max(a, b), tall };
    });
    const wide = (f: (typeof faces)[number], dx: number) => Math.max(0, Math.min(f.r + dx, w - g.inset) - Math.max(f.l + dx, g.inset)) / (f.r - f.l);
    const was = (kept ??= faces.map((f) => ({ wide: wide(f, dx0), tall: f.tall })));
    /** The share of each face that has to stay in the box. A face already taller than the box shows a little less of itself in a closer crop. */
    const due = was.map((v) => v.wide * (v.tall < 0.98 ? v.tall / z : v.tall));
    /**
     * How bad the crop is. The biggest face comes first: `main` counts it pushed out of its box, then cut by a join or covered, and
     * nothing in `rest` (the other faces, room beside a join) can outweigh it. The two `hurt`s are the same in steps.
     */
    const harm = (dx: number): Harm => {
      const c: Harm = { main: 0, rest: 0, hurtMain: 0, hurtRest: 0 };
      faces.forEach((f, i) => {
        const add = (cost: number, hurt: number) => {
          if (i) {
            c.rest += cost;
            c.hurtRest += hurt;
          } else {
            c.main += cost;
            c.hurtMain += hurt;
          }
        };
        const l = Math.max(f.l + dx, 0);
        const r = Math.min(f.r + dx, w);
        const W = f.r - f.l;
        const lost = 1 - Math.max(0, Math.min(r, to) - l) / W;
        if (lost > 0.02) add(i ? 5 + 25 * lost : 30 + 3600 * lost, lost > 0.1 ? (i ? 1 : 2) : 0);
        // Never out of its own box to clear a join: a face cut there is worse than one the join cuts.
        const out = due[i] - f.tall * wide(f, dx);
        if (out > 0.02) add((i ? 1e4 : 1e5) * (1 + out), 1000);
        if (r <= l) return;
        for (const j of joins) {
          const inside = Math.min(j - l - f.lo, r + f.hi - j);
          const deep = inside / W;
          // A join that only brushes the edge of a face (hair, an ear) is a small harm; through it, a big one.
          if (inside > 0) add((i ? 60 : 900) * (deep < 0.12 ? 0.3 + 6 * deep : 1 + Math.min(1, 2 * deep)), deep < 0.12 ? 1 : 2);
          else if (inside > -CLEAR + 0.01) c.rest += (i ? 5 : 10) * (1 + inside / CLEAR);
        }
      });
      return c;
    };
    const cost = (dx: number): Harm => {
      const c = harm(dx);
      // Between equals: the shorter way, then the side of the join with more of the photo, then the left.
      const mid = (faces[0].l + faces[0].r) / 2 + dx;
      const a = Math.max(0, ...joins.filter((j) => j <= mid));
      const b = Math.min(w, ...joins.filter((j) => j > mid));
      c.rest += (5 * Math.abs(dx - dx0)) / w + 2 * (1 - (b - a) / w) + (a > 0 ? 0.5 : 0) + 32 * (z - 1);
      return c;
    };
    // Every face already beside the joins: today's crop stays. A face the box itself clips is not this step's business.
    if (z === 1 && faces.every((f) => f.r + dx0 <= to || to >= w) && faces.every((f) => joins.every((j) => {
      const l = Math.max(f.l + dx0, 0);
      const r = Math.min(f.r + dx0, w);
      return r <= l || j - l - f.lo <= -CLEAR || r + f.hi - j <= -CLEAR;
    }))) return spot(dx0, false);
    const tries = [dx0, 0, w - dw];
    for (const f of faces) {
      tries.push(-f.l, to - f.r, g.inset - f.l, w - g.inset - f.r);
      for (const j of joins) tries.push(j + CLEAR - f.lo - f.l, j - CLEAR - f.hi - f.r);
    }
    // Where the biggest face shows exactly as much as today's crop leaves of it, when that is not all.
    const part = (1 - was[0].wide) * (faces[0].r - faces[0].l);
    tries.push(g.inset - faces[0].l - part, w - g.inset - faces[0].r + part);
    let here: Harm | null = null;
    let dx = dx0;
    for (const t of tries) {
      const d = clamp(t, w - dw, 0);
      const c = cost(d);
      if (!here || less(c.main, c.rest, here.main, here.rest)) {
        here = c;
        dx = d;
      }
    }
    // A closer crop has to earn it: it must take a face off a join, not only move the cut within the face.
    if (!least || (less(here!.main, here!.rest, least.main, least.rest) && less(here!.hurtMain, here!.hurtRest, least.hurtMain, least.hurtRest))) {
      least = here;
      best = spot(dx, true);
    }
  }
  return best!;
}

/** Answers for designs, kept: the look for one takes a few milliseconds and a preview asks every frame. */
const known = new WeakMap<object, Map<string, Spot>>();
/** A design's photo: `near` knows what lies on it, so faces are kept clear of that too, both ways (design/place.ts). */
function solveNear(cfg: Cfg, g: Room, near: Near, s: DOMMatrix, x: number, y: number, img: Img): Spot {
  const at = { fx: 0, fy: 0 };
  solve(cfg, g.dw, g.dh, g.w, g.h, g.fy, at, g.fx, near.top);
  const r = (v: number) => Math.round(v * 100) / 100;
  const o = { dx: r((g.w - g.dw) * at.fx), dy: r((g.h - g.dh) * at.fy) };
  const spot = (dx: number, dy: number, z: number, own: boolean): Spot => ({ cx: (g.w / 2 - dx) / (g.dw * z), cy: (g.h / 2 - dy) / (g.dh * z), z, own });
  // Both lists come from one answer of the finder, so either names it.
  const cols = near.whole ? figuresIn(img, !cfg.faces) : null;
  const list = cfg.faces ?? cfg.maybe ?? cols;
  if (!list) return spot(o.dx, o.dy, 1, false);
  const f = { a: s.a, b: s.b, c: s.c, d: s.d, e: r(s.a * x + s.c * y + s.e), f: r(s.b * x + s.d * y + s.f - near.lift), w: r(g.w), h: r(g.h), dw: r(g.dw), dh: r(g.dh) };
  const key = [cfg.bias, JSON.stringify(near.cut), near.whole, cfg.maybe?.length, o.dx, o.dy, r(f.b * 10), f.e, f.f, f.w, f.h, f.dw, near.wide, ...[...near.over, ...near.words].flatMap((q) => [r(q.x), r(q.y), r(q.hw), r(q.hh)])].join();
  let mine = known.get(list);
  if (!mine) known.set(list, (mine = new Map()));
  let hit = mine.get(key);
  if (!hit && (cols || (near.whole && cfg.faces))) {
    // A slice only moves sideways: its height is the slide's, and a closer crop would cut more.
    const at0 = -o.dx / g.dw;
    const to = wholeAt(cfg.faces ?? [], cfg.maybe ?? [], cols, g.w / g.dw, at0, g.joins.map((j) => j / g.w));
    if (mine.size > 40) mine.clear();
    mine.set(key, (hit = spot(to === null ? o.dx : r(-to * g.dw), o.dy, 1, to !== null)));
  }
  if (!hit) {
    const { place, moved } = findPlace(cfg.faces ?? [], f, near, o, cfg.bias === 'auto', cfg.maybe ?? []);
    if (mine.size > 40) mine.clear();
    mine.set(key, (hit = spot(place.dx, place.dy, place.z, moved)));
  }
  return hit;
}

/** Live: how far along (0…1) the ease is after this photo's faces arrived. For a print that moves because of them. */
export function arrived(img: Img): number {
  if (!cropLive.on || !img.info || img.info.state === 'pending') return 1;
  return easeOut((cropLive.now - easeState(img.info, cfgOf(img)).t0) / EASE_MS);
}

/**
 * The crop of a photo that a join runs through, or null when `cropFor()` decides as always: no strip, no faces, no join in the
 * box, or faces already clear of it. `m`: the box's transform. `dw`/`dh`: the photo's size once it has settled. `to`: faces stay
 * left of this x (what lies right of it is covered by another photo). `size`: the zoom to pick the picture's resolution for.
 */
export function joinCrop(ctx: CanvasRenderingContext2D, img: Img, m: DOMMatrix, x: number, y: number, w: number, h: number, dw: number, dh: number, fy: number, fx: number, to?: number, inset = 0, near?: Near) {
  const info = img.info;
  // The person's own place wins: no moving clear of a join.
  if (img.pan) return null;
  if (strip.ctx !== ctx || !info || info.state === 'pending' || !(info.faces.length || (near && (near.whole || info.maybe?.length)))) return null;
  const s = strip.inv!.multiply(m);
  if (!(s.a > 0.5)) return null;
  const round = (v: number) => Math.round(v * 1000) / 1000;
  const k = round(s.c / s.a);
  const x0 = s.a * x + s.c * y + s.e;
  const joins: number[] = [];
  for (let i = 0; i <= strip.n; i++) {
    const j = round((i * SLIDE_W - x0) / s.a);
    if (Math.max(j, j - k * h) > 1 && Math.min(j, j - k * h) < w - 1) joins.push(j);
  }
  if (!joins.length && to === undefined && !near) return null;
  // The original's proportions: a smaller copy is a rounded pixel off, which could tip a close call the other way.
  const shape = info.ow / info.oh;
  if (Math.abs((dw / dh) / shape - 1) < 0.01) {
    const fill = Math.min(dw / w, dh / h);
    dw = fill * Math.max(w, h * shape);
    dh = dw / shape;
  }
  const g: Room = { w, h, dw, dh, fx, fy, to: Math.min(w, to === undefined ? w : to - x), inset, joins, k };
  const cfg = cfgOf(img);
  const e = cropLive.on ? easeState(info, cfg) : null;
  const best = (c: Cfg) => (near ? solveNear(c, g, near, s, x, y, img) : solveJoin(c, g));
  const end = best(cfg);
  const p = e ? easeOut((cropLive.now - e.t0) / EASE_MS) : 1;
  if (p >= 1) return end.own ? { ...end, size: end.z } : null;
  const from = best(e!.from);
  if (!end.own && !from.own) return null;
  const mix = (a: number, b: number) => a + (b - a) * p;
  return { cx: mix(from.cx, end.cx), cy: mix(from.cy, end.cy), z: mix(from.z, end.z), size: end.z };
}
