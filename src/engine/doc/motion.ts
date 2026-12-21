/*
 * Motion engine (R1 fix-2 M1, D-077..D-080). Motion is DATA: a doc's `motion.parts` names the parts that move and how (its signature move); every other
 * layer only rises in, quietly. Intensity (Calm / Lively / Bold / None) is `Look.motion`. The SETTLE pose is the still image: with no clock (`rt.mo`
 * absent: stills, thumbs, creator-check) nothing here changes a pixel. Ported from the owner-approved v2 composer (design/r1f2-motion @ 8f01935, motion2.js).
 * A clip starts at its settle pose (thumbnail never empty): frame 0 holds it HOLD s, only its signature parts clear (CL s) and play in again, the rest of
 * the post stays; later frames enter from mid-fade of the one before (XC cross-cut); the last frame fades into frame 0's settle pose (loop seam).
 */
import { markLog, type MotionLevel } from '../../creator/contract';
import type { PBox } from './types';
import { clamp, eio, moveOf, SETTLED, type Pose } from './moves';
import { schedule } from '../trans/schedule';
import { MIN_CONF, type Change, type Concrete, type Grid, type Schedule, type Strength } from '../trans/types';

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

/* ------------------------------------------------------------------ timing from the Schedule (transitions-core S3) */

/** The beats of the chosen song for a Creator clip: seconds from the section start (first beat = 0), as `beatSourceFor` gives them. */
export type MotionBeat = { bpm: number; beats: number[]; /** Beat indexes that start a bar (default every 4th). */ downs?: number[]; conf?: number };
/** fix-3's dissolve: 0.3 s = 9 frames at 30 fps. No song: every change keeps it (the steady template rhythm). */
export const STEADY_LEN = Math.round(CUT * 30);
const FPS = 30;

/** Beats a Creator frame lasts with a song: the bar-multiple (8, 4, 2, 1 beats) closest to the template's own frame length, whole clip within `cap` seconds. */
export function beatsPerFrame(n: number, beatSec: number, cap: number): number {
  const want = frameSeconds(n);
  let best = 0;
  for (const u of [8, 4, 2, 1]) {
    if (n * u * beatSec > cap + 1e-9) continue;
    if (!best || Math.abs(u * beatSec - want) < Math.abs(best * beatSec - want)) best = u;
  }
  return best;
}

/**
 * The one Schedule of a Creator clip of `n` frames (preview, export and tiles all read it). No song (or a guess of a beat): fix-3's timing to the frame,
 * a 9 f dissolve at every change and into frame 0 (Lively without music is pixel-equal to fix-3). With a song: every frame is whole beats (bars when they
 * fit), each change lands on a beat (a downbeat when the frame is a bar multiple), the length comes from the beat grid and Look Motion, and Auto is
 * mostly dissolves with an occasional slide / zoom on a downbeat (D-090).
 */
export function motionSchedule(n: number, level: Exclude<MotionLevel, 'none'>, music?: MotionBeat, seed = 0): Schedule {
  const strength: Strength = level;
  const T = frameSeconds(n);
  const loop = n > 1;
  const sec = music && music.beats.length > 4 && music.bpm > 0 ? (music.beats[music.beats.length - 1] - music.beats[0]) / (music.beats.length - 1) : 0;
  const per = sec ? beatsPerFrame(n, sec, Math.min(24, music!.beats[music!.beats.length - 1] - music!.beats[0])) : 0;
  if (music && per && (music.conf === undefined || music.conf >= MIN_CONF)) {
    const nb = n * per;
    const b0 = music.beats[0];
    const beatFrames = music.beats.slice(0, nb + 1).map((b) => Math.round((b - b0) * FPS));
    const g: Grid = { fixed: false, bpm: music.bpm, frames: beatFrames[nb], beatFrames, ...(music.downs ? { downs: music.downs } : {}), ...(music.conf !== undefined ? { conf: music.conf } : {}) };
    const decls = Array.from({ length: n - 1 }, (_, k) => ({ kind: 'frame' as const, scope: 'full' as const, at: (k + 1) * per, keep: 'must' as const, land: per % 4 === 0 ? ('down' as const) : ('beat' as const) }));
    return schedule({ kind: 'decls', decls }, g, { choice: 'auto', strength, creator: true, loop, seed });
  }
  const frames = Math.round(clipSeconds(n) * FPS);
  const points = Array.from({ length: n - 1 }, (_, k) => ({ land: Math.round((k + 1) * T * FPS), kind: 'frame' as const }));
  // the fixed grid: one nominal beat per frame, so the lengths come from the table; STEADY_LEN replaces them below
  const beatFrames = Array.from({ length: n + 1 }, (_, k) => Math.min(frames, Math.round(k * T * FPS)));
  const g: Grid = { fixed: true, bpm: (60 * FPS) / Math.max(1, Math.round(T * FPS)), frames, beatFrames };
  const sch = schedule({ kind: 'fixed', points }, g, { choice: 'fade', strength, creator: true, loop, seed });
  const steady = (c: Change): Change => ({ ...c, len: Math.min(STEADY_LEN, Math.floor(0.45 * Math.max(1, c.land - (sch.changes[c.i - 1]?.land ?? 0)))), tail: 0 });
  return { ...sch, changes: sch.changes.map(steady), ...(sch.loopSeam ? { loopSeam: { ...steady(sch.loopSeam), len: Math.min(STEADY_LEN, Math.floor(0.45 * (frames - (sch.changes[sch.changes.length - 1]?.land ?? 0)))) } } : {}), hash: sch.hash + '|steady' };
}

/** Where a clip time `t` (s) falls: frame index, its start/end frames, and the change that ends it (the loop seam after the last). */
export function frameIn(sch: Schedule, n: number, t: number) {
  let i = 0;
  while (i < n - 1 && sch.changes[i] && sch.changes[i].land / FPS <= t + 1e-9) i++;
  const start = i === 0 ? 0 : sch.changes[i - 1].land;
  const end = i < n - 1 ? sch.changes[i].land : sch.frames;
  const ch: Change | undefined = i < n - 1 ? sch.changes[i] : sch.loopSeam;
  return { i, start, end, T: (end - start) / FPS, lt: t - start / FPS, ch };
}

/**
 * Mixes the incoming picture `inn` over the outgoing one already on `g` (device px, w × h), `u` 0..1 through the window. fade = fix-3's dissolve to the
 * bit; slide pushes, zoom punches in while dissolving, whip is a fast push. Types a Creator pool never picks (flash, glitch) dissolve; cut = nothing to mix.
 */
export function mixWindow(g: CanvasRenderingContext2D, w: number, h: number, type: Concrete, dir: 'up' | undefined, u: number, out: CanvasImageSource, inn: CanvasImageSource) {
  const e = eio(clamp(u));
  g.save();
  g.setTransform(1, 0, 0, 1, 0, 0);
  switch (type) {
    case 'slide':
    case 'whip': {
      const k = type === 'whip' ? 1 - Math.pow(1 - clamp(u), 4) : e;
      g.clearRect(0, 0, w, h);
      if (dir === 'up') (g.drawImage(out, 0, -k * h, w, h), g.drawImage(inn, 0, (1 - k) * h, w, h));
      else (g.drawImage(out, -k * w, 0, w, h), g.drawImage(inn, (1 - k) * w, 0, w, h));
      break;
    }
    case 'zoom': {
      const sc = 1 + 0.12 * e;
      g.clearRect(0, 0, w, h);
      g.drawImage(out, (w * (1 - sc)) / 2, (h * (1 - sc)) / 2, w * sc, h * sc);
      g.globalAlpha = e;
      g.drawImage(inn, 0, 0, w, h);
      break;
    }
    case 'cut':
      break;
    default:
      g.globalAlpha = e;
      g.drawImage(inn, 0, 0);
  }
  g.restore();
}

/** A move id: today's soft / slam / rows / wipe / spin, their named aliases (rise / drop / sweep / pop) or any id a template registered (moves.ts). */
export type Move = string;
/** One moving part of a template: its move, start (s, scaled by intensity), per-row step (rows) and duration override. */
export type PartSpec = { move: Move; t?: number; step?: number; dur?: number };
export type MotionData = { parts?: Record<string, PartSpec> };

/** Where a painted frame is in its clip. `first` = frame 0 (it opens on the settle pose and clears its signature parts). */
export type MoClock = { lt: number; T: number; first: boolean; level: MotionLevel };

export type { Pose };

/** Start time of a part (clip-frame seconds). */
const startOf = (mo: MoClock, spec: PartSpec, k: number) =>
  mo.first ? HOLD + CLEAR + (TS * ((spec.t ?? 0) + k * (spec.step ?? 0))) / INTENSITY[mo.level].sp : moveOf(spec.move).wipe ? -CUT : -CUT / 2 + (TS * ((spec.t ?? 0) + k * (spec.step ?? 0))) / INTENSITY[mo.level].sp;

/** The pose of one part at the clock (pure; the unit tests and the painter share it). */
export function poseOf(mo: MoClock, spec: PartSpec, k = 0): Pose {
  const { am, sp } = INTENSITY[mo.level];
  const ES = mo.first ? HOLD + CLEAR : -CUT / 2;
  const def = moveOf(spec.move);
  const sig = def.sig;
  if (mo.first && mo.lt < ES) {
    // frame 0, opening: the post stays; only signature parts clear (fade out) before they play in
    return sig ? { ...SETTLED, a: 1 - eio(clamp((mo.lt - HOLD) / CLEAR)) } : SETTLED;
  }
  if (!sig) return SETTLED; // the rest of every frame never re-enters: a cut goes photo to photo, only signature parts play (Design DA B1)
  const D = (spec.dur ?? def.dur) / sp;
  const u = clamp((mo.lt - startOf(mo, spec, k)) / D);
  return def.pose(u, am);
}

/** Screen shake after the first slam (only above am 0.6: Lively, Bold; Calm never shakes). In post px. */
export function shakeOf(data: MotionData | undefined, mo: MoClock | undefined): { x: number; y: number } {
  if (!mo || mo.level === 'none' || INTENSITY[mo.level].am <= 0.6) return { x: 0, y: 0 };
  const slam = Object.values(data?.parts ?? {}).find((p) => moveOf(p.move).shake);
  if (!slam) return { x: 0, y: 0 };
  const { am, sp } = INTENSITY[mo.level];
  const def = moveOf(slam.move);
  const dt = mo.lt - (startOf(mo, slam, 0) + (def.shake?.hit ?? 0.6) * ((slam.dur ?? def.dur) / sp));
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
    const pad = moveOf(spec.move).wipe ? 70 : 30;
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
