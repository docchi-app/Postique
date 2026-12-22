import type { CropBias, CropPick, Face, Img, Pan } from './types';

export const MAX_PAN_ZOOM = 4;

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
  return { z: Math.min(MAX_PAN_ZOOM, Math.max(1, o.z)), u: Math.min(1, Math.max(0, o.u)), v: Math.min(1, Math.max(0, o.v)) };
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

type Cfg = { faces: Face[] | null; sal: { x: number; y: number } | null; bias: CropBias };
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

function solve(cfg: Cfg, dw: number, dh: number, w: number, h: number, fy0: number, o: { fx: number; fy: number }, fx0 = 0.5) {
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
    sal: ready && info!.kind === 'saliency' ? info!.focus : null,
    bias: img.bias ?? 'auto',
  };
}

const same = (a: Cfg, b: Cfg) => a.bias === b.bias && a.faces === b.faces && a.sal === b.sal;

/**
 * Where `cover()` puts the photo: `fx` and `fy` are 0..1 positions of the visible window along the
 * overflow (0 = the start of the photo, 1 = the end). `dw`/`dh` are the photo's drawn size, `w`/`h`
 * the box, `fy0` the template's own up-and-down position, `fx0` its left-and-right one (0.5 = centre). The result is a shared object, read at once.
 */
export function cropFor(img: Img, dw: number, dh: number, w: number, h: number, fy0: number, fx0 = 0.5) {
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
    out.fy = fy0;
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
    solve(cfg, dw, dh, w, h, fy0, out, fx0);
    return out;
  }
  // Live: ease when what decides the crop changes (faces arrive, a new pick).
  let e = info.ease as { cfg: Cfg; from: Cfg; t0: number } | undefined;
  if (!e) {
    e = info.ease = { cfg, from: cfg, t0: -1e9 };
  } else if (!same(e.cfg, cfg)) {
    e.from = e.cfg;
    e.cfg = cfg;
    e.t0 = cropLive.now;
  }
  const k = easeOut((cropLive.now - e.t0) / EASE_MS);
  solve(e.cfg, dw, dh, w, h, fy0, out, fx0);
  if (k < 1) {
    solve(e.from, dw, dh, w, h, fy0, tmp, fx0);
    out.fx = tmp.fx + (out.fx - tmp.fx) * k;
    out.fy = tmp.fy + (out.fy - tmp.fy) * k;
  }
  return out;
}
