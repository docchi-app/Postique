/*
 * Motion engine (R1 fix-2 M1, D-077..D-080). Motion is DATA: a doc's `motion.parts` names the parts that move and how (its signature move); every other
 * layer only rises in, quietly. Intensity (Calm / Lively / Bold / None) is `Look.motion`. The SETTLE pose is the still image: with no clock (`rt.mo`
 * absent: stills, thumbs, creator-check) nothing here changes a pixel. Ported from the owner-approved v2 composer (design/r1f2-motion @ 8f01935, motion2.js).
 * A clip starts at its settle pose (thumbnail never empty): frame 0 holds it HOLD s, only its signature parts clear (CL s) and play in again, the rest of
 * the post stays; later frames enter from mid-fade of the one before (XC cross-cut); the last frame fades into frame 0's settle pose (loop seam).
 */
import { markLog, type MotionLevel } from '../../creator/contract';
import type { PBox } from './types';

export type { MotionLevel };
export const MOTION_LEVELS: MotionLevel[] = ['calm', 'lively', 'bold', 'none'];
export const DEFAULT_MOTION: MotionLevel = 'lively';
export const motionLevel = (look: { motion?: MotionLevel }): MotionLevel => look.motion ?? DEFAULT_MOTION;

/** am = amplitude, sp = speed (durations and staggers divide by sp). */
export const INTENSITY: Record<MotionLevel, { am: number; sp: number }> = { calm: { am: 0.55, sp: 0.8 }, lively: { am: 1, sp: 1 }, bold: { am: 1.5, sp: 1.4 }, none: { am: 0, sp: 1 } };
/** Settle hold of frame 0, clear, cut between frames (seconds). */
export const HOLD = 0.55;
export const CLEAR = 0.3;
export const CUT = 0.3;
const TS = 0.6; // stagger scale (Design DA: no blank canvas after the clear)

/** M1.2: seconds per frame for n frames (n ≤ 2: 5 s, 3–4: 4 s, 5–6: 3 s, 7–10: 2.4 s); the whole clip never passes 24 s. */
export const frameSeconds = (n: number) => (n <= 2 ? 5 : n <= 4 ? 4 : n <= 6 ? 3 : n <= 10 ? 2.4 : 24 / n);
export const clipSeconds = (n: number) => Math.round(Math.max(1, n) * frameSeconds(Math.max(1, n)) * 30) / 30;
/** Which frame a clip time falls in, and the time inside it. */
export const frameAt = (t: number, n: number) => {
  const T = frameSeconds(n);
  const i = Math.min(n - 1, Math.max(0, Math.floor(t / T + 1e-9)));
  return { i, lt: t >= n * T - 1e-9 ? T : t - i * T, T };
};

export type Move = 'soft' | 'slam' | 'rows' | 'wipe' | 'spin';
/** One moving part of a template: its move, start (s, scaled by intensity), per-row step (rows) and duration override. */
export type PartSpec = { move: Move; t?: number; step?: number; dur?: number };
export type MotionData = { parts?: Record<string, PartSpec> };

/** Where a painted frame is in its clip. `first` = frame 0 (it opens on the settle pose and clears its signature parts). */
export type MoClock = { lt: number; T: number; first: boolean; level: MotionLevel };

const DUR: Record<Move, number> = { soft: 0.7, slam: 0.5, spin: 0.95, rows: 0.6, wipe: 1.0 };
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const eo3 = (u: number) => 1 - Math.pow(1 - u, 3);
const eo5 = (u: number) => 1 - Math.pow(1 - u, 5);
const eio = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

export type Pose = { a: number; dy: number; sc: number; rot: number; vis: number };
const SETTLED: Pose = { a: 1, dy: 0, sc: 1, rot: 0, vis: 1 };

/** Start time of a part (clip-frame seconds). */
const startOf = (mo: MoClock, spec: PartSpec, k: number) =>
  mo.first ? HOLD + CLEAR + (TS * ((spec.t ?? 0) + k * (spec.step ?? 0))) / INTENSITY[mo.level].sp : spec.move === 'wipe' ? -CUT : -CUT / 2 + (TS * ((spec.t ?? 0) + k * (spec.step ?? 0))) / INTENSITY[mo.level].sp;

/** The pose of one part at the clock (pure; the unit tests and the painter share it). */
export function poseOf(mo: MoClock, spec: PartSpec, k = 0): Pose {
  const { am, sp } = INTENSITY[mo.level];
  const ES = mo.first ? HOLD + CLEAR : -CUT / 2;
  const sig = spec.move !== 'soft';
  if (mo.first && mo.lt < ES) {
    // frame 0, opening: the post stays; only signature parts clear (fade out) before they play in
    return sig ? { ...SETTLED, a: 1 - eio(clamp((mo.lt - HOLD) / CLEAR)) } : SETTLED;
  }
  if (!sig) return SETTLED; // the rest of every frame never re-enters: a cut goes photo to photo, only signature parts play (Design DA B1)
  const D = (spec.dur ?? DUR[spec.move]) / sp;
  const u = clamp((mo.lt - startOf(mo, spec, k)) / D);
  const eu = eo3(u);
  switch (spec.move) {
    case 'soft':
      return { ...SETTLED, a: eu, dy: u < 1 ? (1 - eu) * 16 * Math.min(1, Math.max(0.6, am)) : 0 };
    case 'slam': {
      const s0 = 1 + 1.15 * am;
      const imp = 0.6;
      const sc = u < imp ? lerp(s0, 0.93, eo3(u / imp)) : lerp(0.93, 1, eio((u - imp) / (1 - imp)));
      return { a: clamp(u * 7), dy: 0, sc: u < 1 ? sc : 1, rot: u < 1 ? lerp(-12 * am - 4, 0, eo3(clamp(u / imp))) : 0, vis: 1 };
    }
    case 'spin': {
      const deg = 330 * am + 30;
      const sc = lerp(0.2, 1, eo5(u)) + 0.1 * am * Math.sin(Math.PI * u) * (1 - u);
      return { a: clamp(u * 6), dy: 0, sc: u < 1 ? sc : 1, rot: -(1 - eo3(u)) * deg, vis: 1 };
    }
    case 'rows':
      return { a: clamp(u * 3), dy: u < 1 ? (1 - eu) * 14 * Math.max(0.6, am) : 0, sc: 1, rot: 0, vis: u < 1 ? eio(u) : 1 };
    case 'wipe':
      return { a: u > 0 ? 1 : 0, dy: 0, sc: u < 1 ? lerp(1 + 0.04 * am, 1, eo3(u)) : 1, rot: 0, vis: eio(u) };
  }
}

/** Screen shake after the first slam (only above am 0.6: Lively, Bold; Calm never shakes). In post px. */
export function shakeOf(data: MotionData | undefined, mo: MoClock | undefined): { x: number; y: number } {
  if (!mo || mo.level === 'none' || INTENSITY[mo.level].am <= 0.6) return { x: 0, y: 0 };
  const slam = Object.values(data?.parts ?? {}).find((p) => p.move === 'slam');
  if (!slam) return { x: 0, y: 0 };
  const { am, sp } = INTENSITY[mo.level];
  const dt = mo.lt - (startOf(mo, slam, 0) + 0.6 * ((slam.dur ?? DUR.slam) / sp));
  if (dt <= 0 || dt >= 0.45) return { x: 0, y: 0 };
  const a = 13 * am * Math.exp(-dt * 11);
  return { x: a * Math.sin(dt * 70), y: a * 0.7 * Math.cos(dt * 83) };
}

/** Ken Burns multiplier for photos (1 at the settle pose and at both ends of a frame; ≤ 5.5 %). */
export function kenBurns(mo: MoClock | undefined, bold: boolean): number {
  if (!mo || mo.level === 'none') return 1;
  const ES = mo.first ? HOLD + CLEAR : -CUT / 2;
  const u = clamp((mo.lt - ES) / (mo.T - ES));
  if (mo.first && mo.lt < ES) return 1;
  return 1 + (bold ? 0.04 : 0.055) * Math.max(INTENSITY[mo.level].am, 0.5) * Math.sin(Math.PI * u);
}

type Rt = { mo?: MoClock; doc: { motion?: MotionData }; cx: { ctx: CanvasRenderingContext2D } };
/**
 * Draws `draw` as a moving part: `name` looks the part up in the doc's `motion.parts` (not listed = `soft`, with `fallback` as its order stagger);
 * `box` is its extent in post px (pivot and wipe edge); `k` is the row index of a stepped part. With no clock it just draws (the settle pose).
 */
export function moPart(rt: Rt, name: string, box: PBox, draw: () => void, k = 0, fallback?: PartSpec) {
  const mo = rt.mo;
  if (!mo || mo.level === 'none') return draw();
  const spec = rt.doc.motion?.parts?.[name] ?? fallback ?? { move: 'soft' as const };
  const p = poseOf(mo, spec, k);
  if (p.a <= 0.002 || p.vis <= 0) return;
  if (p.a >= 1 && !p.dy && p.sc === 1 && !p.rot && p.vis >= 1) return draw(); // the settle pose: untouched, so it is the still to the pixel
  const g = rt.cx.ctx;
  g.save();
  g.globalAlpha *= p.a;
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  if (p.vis < 1) {
    g.beginPath();
    const pad = spec.move === 'wipe' ? 70 : 30;
    const right = box.x - pad + (box.w + 2 * pad) * p.vis;
    g.rect(box.x - 100, box.y - 100, right - (box.x - 100), box.h + 200);
    g.clip();
  }
  g.translate(cx, cy + p.dy);
  if (p.rot) g.rotate((p.rot * Math.PI) / 180);
  if (p.sc !== 1) g.scale(p.sc, p.sc);
  g.translate(-cx, -cy);
  const prev = markLog.pose;
  if (markLog.on) markLog.pose = new DOMMatrix().translate(cx, cy + p.dy).rotate(p.rot).scale(p.sc).translate(-cx, -cy);
  try {
    draw();
  } finally {
    markLog.pose = prev;
    g.restore();
  }
}
