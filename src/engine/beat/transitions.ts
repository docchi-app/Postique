import { easeInOut } from '../draw';
import { lastAtOrBefore } from './clock';
import { gridOf } from './plan';
import { driftAt, schedule } from '../trans/schedule';
import type { Change, Schedule } from '../trans/types';
import { FPS, type BeatPlanSpec, type BeatSource, type BeatTiming, type TransitionId } from './types';

export type Concrete = Exclude<TransitionId, 'auto'>;

/**
 * LEGACY window table (before transitions core). The painter no longer reads it: windows come from the Schedule (src/engine/trans, beat length x strength,
 * wholly before the landing). Kept only for the Transitions row's tile previews until S4 moves them.
 */
export const WINDOWS: Record<Concrete, { pre: number; post: number }> = {
  cut: { pre: 0, post: 0 },
  flash: { pre: 40, post: 180 },
  zoom: { pre: 50, post: 200 },
  slide: { pre: 110, post: 110 },
  whip: { pre: 85, post: 85 },
  glitch: { pre: 30, post: 200 },
  fade: { pre: 125, post: 125 },
};

/** The transitions that paint over one live frame (a camera move and a wash). The others mix the live frame with a frozen one. */
export const ONE_SIDED: ReadonlySet<Concrete> = new Set(['flash', 'zoom']);

/** Render counts for the cost rule (qa/transitions.mjs, qa/beat.mjs read them): live template draws and frozen ones. */
export const stats = { draws: 0, frozen: 0, copies: 0 };

/** A transition's window in whole frames: floor, so the total never passes 250 ms. */
export const frames = (ms: number) => Math.floor((ms * FPS) / 1000 + 1e-9);

export type Active = {
  type: Concrete;
  /** Boundary number, 1-based (the change's index + 1). */
  cut: number;
  /** The frame of the change (the new picture is fully in). */
  at: number;
  /** Frames from the change: negative before it. Fractional while a preview plays between frames. */
  dt: number;
  /** Frames of the window before the change, and the punch tail after it. */
  pre: number;
  post: number;
  /** The Schedule change (Auto drift, slide direction) and the schedule's hash (frozen keys). */
  change?: Change;
  hash?: string;
};

const hashStr = (s: string) => [...s].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) | 0, 7);
const smemo = new WeakMap<BeatTiming, Map<string, Schedule>>();

/**
 * The Schedule of a reel: the template's change points (its own `changes`, else the plan's cuts and end card), landed as the plan has them,
 * with the lengths, types and Auto walk of the transitions core. Strength comes from the plan (see compilePlan). Memoised per plan and choice.
 */
export function scheduleFor(spec: BeatPlanSpec, timing: BeatTiming, tr: TransitionId): Schedule {
  let m = smemo.get(timing);
  if (!m) smemo.set(timing, (m = new Map()));
  let s = m.get(tr);
  if (!s) {
    const rolls = new Set(timing.rolls ?? []);
    const points = spec.changes
      ? spec.changes(timing)
      : [
          ...timing.cutFrames.slice(1).map((land) => ({ land, kind: 'photo' as const, ...(rolls.has(land) ? { roll: true } : {}) })),
          ...(timing.outroFrame < timing.frames ? [{ land: timing.outroFrame, kind: 'end' as const }] : []),
        ];
    s = schedule({ kind: 'fixed', points }, gridOf(timing), { choice: tr, strength: timing.strength ?? 'lively', seed: hashStr(spec.autoPref) });
    m.set(tr, s);
  }
  return s;
}

/**
 * The transition that covers frame `f`, if any: the change's window `[land - len, land + tail)`, wholly before the landing, with a short tail
 * only for punch types. Changes the template animates itself (`own`), local ones and plain cuts have none.
 */
export function activeAt(spec: BeatPlanSpec, timing: BeatTiming, tr: TransitionId, f: number, _music?: BeatSource): Active | null {
  if (tr === 'cut') return null;
  const sc = scheduleFor(spec, timing, tr);
  const cs = sc.changes;
  const last = lastAtOrBefore(cs.map((c) => c.land), f);
  for (const i of [last, last + 1]) {
    if (i < 0 || i >= cs.length) continue;
    const c = cs[i];
    if (c.type === 'cut' || c.own || c.scope === 'local') continue;
    const dt = f - c.land;
    if (c.len + c.tail > 0 && dt >= -c.len && dt < c.tail) return { type: c.type, cut: i + 1, at: c.land, dt, pre: c.len, post: c.tail, change: c, hash: sc.hash };
  }
  return null;
}

/** Auto's drift scale at this moment of a window (1 for a named transition). */
export const driftOf = (a: Active) => (a.change ? driftAt(a.change, a.at + a.dt) : 1);

/** A small seeded generator (mulberry32): the same seed always gives the same numbers. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * What to get ready for the NEXT whole frame (`Math.floor(f) + 1`): for a two-sided transition whose window opens there, either the incoming
 * frame (when the window has frames before the cut: it is painted one frame early, outside the window, so the window's own frames cost only the
 * mix) or, when the window opens on the cut itself, a copy of the outgoing frame being drawn now (no render at all).
 */
export function readyFor(spec: BeatPlanSpec, timing: BeatTiming, tr: TransitionId, f: number, music?: BeatSource): { kind: 'in' | 'out'; act: Active } | null {
  const next = Math.floor(f + 1e-6) + 1;
  const a = activeAt(spec, timing, tr, next, music);
  if (!a || ONE_SIDED.has(a.type)) return null;
  if (a.pre > 0) return a.dt === -a.pre ? { kind: 'in', act: a } : null;
  return a.dt === 0 ? { kind: 'out', act: a } : null;
}

/** Where in the window the frame sits, 0..1 exclusive: 0 and 1 would be the plain frames just outside. */
const place = (a: Active) => (a.dt + a.pre + 1) / (a.pre + a.post + 1);

/**
 * The camera move of a Zoom punch, applied around the live template draw: the outgoing frame leans in to 1.22× just before the cut,
 * the incoming one starts at 1.22× and settles. The strongest frame is the cut frame.
 */
export function zoomScale(a: Active) {
  if (a.dt < 0) return 1 + 0.22 * Math.pow(1 - -a.dt / (a.pre + 1), 1.2);
  return 1 + 0.22 * Math.pow(1 - a.dt / a.post, 2.2);
}

/** White wash over a Flash or Zoom frame, 0..1: peaks at the cut frame. */
export function washAlpha(a: Active) {
  const peak = a.type === 'flash' ? 0.95 : 0.3;
  if (a.dt < 0) return peak * 0.5 * (1 - -a.dt / (a.pre + 1));
  return peak * Math.pow(1 - a.dt / a.post, a.type === 'flash' ? 1.6 : 2);
}

/**
 * Paints the mix of two frames for a Slide, Whip, Fade or Glitch window onto `ctx` (pixel space, `w`×`h`).
 * Before the cut the outgoing frame is the live one and the incoming one is frozen; after it the other way round. Pure: the same
 * arguments give the same pixels.
 */
export function compose(ctx: CanvasRenderingContext2D, w: number, h: number, a: Active, out: CanvasImageSource, inn: CanvasImageSource, seed: number) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  const p = place(a);
  // Slide and Fade cover the whole frame with their two images, so they need no black underneath (a full-frame fill saved on every frame).
  if (a.type !== 'fade' && a.type !== 'slide') {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, w, h);
  }
  if (a.type === 'fade') {
    // The mix is exactly half at the cut frame, so it is the frame furthest from its plain self (the strongest).
    ctx.drawImage(out, 0, 0, w, h);
    ctx.globalAlpha = easeInOut((a.dt + a.pre + 0.5) / (a.pre + a.post + 1));
    ctx.drawImage(inn, 0, 0, w, h);
  } else if (a.type === 'slide') {
    const e = easeInOut(p);
    ctx.drawImage(out, -e * w, 0, w, h);
    ctx.drawImage(inn, (1 - e) * w, 0, w, h);
  } else if (a.type === 'whip') {
    // Eased at both ends, so the middle (the cut) is the fastest; a 6-tap smear along the push, three taps on each side. Each tap blits only the
    // part of its side that is on screen, so the whole smear costs about three frames' worth of pixels.
    const e = easeInOut(p);
    const spread = w * 0.09 * Math.sin(Math.PI * p);
    for (const [img, x] of [[out, -e * w], [inn, (1 - e) * w]] as const) {
      for (let j = 0; j < 3; j++) {
        ctx.globalAlpha = 1 / (j + 1);
        const dx = x + (j - 1) * (spread / 1.25);
        const x0 = Math.max(0, dx);
        const x1 = Math.min(w, dx + w);
        if (x1 > x0) ctx.drawImage(img, x0 - dx, 0, x1 - x0, h, x0, 0, x1 - x0, h);
      }
    }
  } else if (a.type === 'glitch') {
    // The live frame in slices pushed sideways, some showing the other frame, with colour bars on the shifted ones. Strongest at the cut.
    // Builds up through the window to its peak on the landing, then fades over the tail.
    const k = a.dt < 0 ? 0.35 + (0.4 * (a.dt + a.pre)) / Math.max(1, a.pre) : Math.pow(1 - a.dt / a.post, 1.4);
    const base = a.dt < 0 ? out : inn;
    const other = a.dt < 0 ? inn : out;
    ctx.drawImage(base, 0, 0, w, h);
    const r = rng(seed * 131 + Math.floor(a.dt + 64));
    const n = 8 + Math.floor(r() * 6);
    for (let i = 0; i < n; i++) {
      const y = Math.floor(r() * h * 0.92);
      const sh = Math.max(4, Math.floor((0.02 + r() * 0.07) * h));
      const dx = (r() - 0.5) * 2 * k * w * 0.14;
      const fromOther = r() < 0.3 * k;
      const col = r() < 0.5 ? '0,229,255' : '255,0,128';
      if (r() > 0.35 + 0.65 * k) continue;
      ctx.globalAlpha = 1;
      ctx.drawImage(fromOther ? other : base, 0, y, w, sh, dx, y, w, sh);
      ctx.globalCompositeOperation = 'screen';
      ctx.fillStyle = `rgba(${col},${0.22 * k})`;
      ctx.fillRect(Math.min(0, dx), y, w + Math.abs(dx), sh);
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  ctx.restore();
}

/* ---- The two helper canvases (at most) of a canvas in a window: the frozen side of the current cut, and the live frame it is mixed with. ---- */

type Helpers = { frozen: HTMLCanvasElement; key: string; scratch: HTMLCanvasElement };
const helpers = new WeakMap<HTMLCanvasElement, Helpers>();

const sized = (owner: HTMLCanvasElement, w: number, h: number) => {
  let hp = helpers.get(owner);
  if (!hp) helpers.set(owner, (hp = { frozen: document.createElement('canvas'), key: '', scratch: document.createElement('canvas') }));
  for (const cv of [hp.frozen, hp.scratch]) {
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
      if (cv === hp.frozen) hp.key = '';
    }
  }
  return hp;
};

/** The frozen side for `key`, painted once by `paint` onto a canvas of `w`×`h`; later frames of the window reuse it. */
export function frozen(owner: HTMLCanvasElement, key: string, w: number, h: number, paint: (cv: HTMLCanvasElement) => void) {
  const hp = sized(owner, w, h);
  if (hp.key !== key) {
    hp.frozen.getContext('2d')!.clearRect(0, 0, w, h);
    paint(hp.frozen);
    stats.frozen++;
    hp.key = key;
  }
  return hp.frozen;
}

/** After the last frame before a cut, the live outgoing frame becomes the frozen side for the frames after it: no second render. */
export function keepAsFrozen(owner: HTMLCanvasElement, key: string, w: number, h: number, from: HTMLCanvasElement) {
  const hp = sized(owner, w, h);
  // A preview draws a video frame twice or more (60 Hz over 30 fps): the copy for this cut is made once.
  if (hp.key === key) return;
  const g = hp.frozen.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'copy';
  g.drawImage(from, 0, 0);
  g.globalCompositeOperation = 'source-over';
  stats.copies++;
  hp.key = key;
}

/** The canvas the live frame is painted on while it is mixed with a frozen one. */
export function scratch(owner: HTMLCanvasElement, w: number, h: number) {
  const hp = sized(owner, w, h);
  hp.scratch.getContext('2d')!.clearRect(0, 0, w, h);
  return hp.scratch;
}

/** Scales the finished canvas about its centre by `k` (>1), through one helper canvas: one extra drawImage per window frame. */
export function drift(owner: HTMLCanvasElement, ctx: CanvasRenderingContext2D, w: number, h: number, k: number) {
  if (k <= 1.0005) return;
  const sc = scratch(owner, w, h);
  const g = sc.getContext('2d')!;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalCompositeOperation = 'copy';
  g.drawImage(owner, 0, 0);
  g.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'copy';
  ctx.drawImage(sc, (w - w * k) / 2, (h - h * k) / 2, w * k, h * k);
  ctx.restore();
}

/** Frees a canvas's helpers (its window is over). */
export function release(owner: HTMLCanvasElement) {
  const hp = helpers.get(owner);
  if (!hp) return;
  hp.frozen.width = hp.frozen.height = hp.scratch.width = hp.scratch.height = 0;
  helpers.delete(owner);
}
export const holding = (owner: HTMLCanvasElement) => helpers.has(owner);
