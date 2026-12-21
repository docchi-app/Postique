/**
 * Hits for My songs (B-050): the rolls ("tak-tak-tak-tak") and drops of a song, found from the audio on the phone, for any song. Pure
 * functions over the envelope detect.ts already builds (no DOM, no Mediabunny), so the Worker, the main-thread fallback and the Node dev
 * harness (scripts/hits-eval.mjs) all run this same code. The output is the `Hit[]` the beat maps carry (B-048): plan.ts cuts on it.
 *
 *   onsets   peaks of the one-hop rise of the high band (snares, hats, claps), 45 ms apart at the least, placed at the steepest point of the rise
 *   drop     a downbeat where the bass/kick level steps up for good: abruptly, out of a steady bar, to a plateau that holds 4 bars, with a step big
 *            against the song's own bar-to-bar movement (more when a lull comes before it); never within DROP_GAP seconds of another
 *   roll     the dense onsets before a drop (up to 2 bars, from where the density steps up) that speed up, or swell while getting stronger or denser,
 *            ending within one beat of it (no drop, no roll). A riser or a steady run of hats is no roll: a swell alone does not count
 *   end fill the same fast build, but into the END of the song (D-089): a roll that ends within a beat of the last sound counts like one before a drop, so
 *            a reel that ends on a fill (the end card sits there) changes fast through it. Only fast, building runs count (a steady groove at the end does not)
 *   accents  not in v1
 *
 * When unsure the answer is `[]`: the cuts then follow the beat grid alone, as they did before B-050.
 * Only the first MAX_ANALYSE_SECONDS (240 s) of a song are analysed (detect.ts), so hits stop there too.
 * Memory: the high band is one more float per hop (90 KB for 4 minutes); everything else here is per bar or per onset.
 */
import type { Hit } from '../engine/beat/types';
import { HOP, RATE, FPS, downbeatsOf, type Detected, type Env } from './detect';

/** Below this the beat itself is a guess, so any hit would be too (the beatless pad of the QA set sits at 1.2, the 8 tracks at 1.3 to 3.3). */
export const MIN_CONF = 1.25;

/** An onset: the high band rises at least this much (natural log of energy) in one hop; two are at least ON_GAP seconds apart. */
const ON_RISE = 0.15;
const ON_GAP = 0.045;

/** A roll looks back this many beats (two bars), ends within one beat before the drop, has ROLL_MIN hits or more, and its last beats are at most ROLL_GAP seconds apart on average. */
const ROLL_BEATS = 8;
const ROLL_MIN = 4;
const ROLL_GAP = 0.15;
/**
 * It builds by one of three signs: its last beats are this much busier than its first (the gap shrinks to 0.75), or the typical gap between its hits
 * does (same ratio), or its high band swells by ROLL_SWELL (natural log of energy, 0.6 = +2.6 dB) AND it also gets stronger or denser (ROLL_PUNCH: mean
 * rise of its last third over its first; ROLL_DENSER: more hits in its second half than its first). The swell alone is not a sign: a noise riser over
 * steady 16th hats swells the band by more than any roll, but its hats do not get stronger (a rise is measured against the band's level) or denser.
 */
const ROLL_ACCEL = 1 / 0.75;
const ROLL_SWELL = 0.6;
const ROLL_PUNCH = 1.2;
const ROLL_DENSER = 1.15;
/** Going back from the last beats the roll stops where the density steps up by this factor (a 32nd-note fill over 16th hats is the fill, not the hats). */
const ROLL_STEP_UP = 1.75;
/** A hit this close before the downbeat is the drop's own, not the roll's. */
const ROLL_END = 0.02;

/** A drop: its step (the next 2 bars' bass level minus the bar before, in the song's median bar-to-bar movements) is at least DROP_MIN, or ROLL_STEP when a roll comes right before. */
const DROP_MIN = 4;
const ROLL_STEP = 2;
/** A lull (the bar before is 3 movements under the bars before it) adds this to the score. */
const LULL_BONUS = 1.5;
/** Two drops are at least this many seconds apart. */
const DROP_GAP = 12;
/** The first bar of a drop is at least this share of the way up (a fade-in or a slow swell steps up over several bars). */
const ABRUPT = 0.7;
/** The bar before it moved by at most this share of the step (a ramp's early bars step up fast too). */
const STEADY = 0.6;
/** The 4 bars of the new level stay within this share of the step of each other (a plateau, not a ramp that goes on rising). */
const PLATEAU = 0.75;

type Onset = { t: number; v: number };
type Cand = { t: number; score: number; roll: Onset[] | null };

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const median = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);

/** Mean of `a` over [t0, t1) seconds. */
function meanOver(a: Float32Array, t0: number, t1: number): number {
  const i = Math.max(0, Math.round((t0 * RATE) / HOP));
  const j = Math.min(a.length, Math.round((t1 * RATE) / HOP));
  let s = 0;
  for (let k = i; k < j; k++) s += a[k];
  return j > i ? s / (j - i) : 0;
}

/** The onsets of the song, time-sorted: local peaks of the one-hop rise of `hi` (a time each from a parabola through the rise), the stronger of two close ones kept. */
function onsetsOf(hi: Float32Array): Onset[] {
  const n = hi.length;
  const d = new Float32Array(n);
  for (let f = 1; f < n; f++) d[f] = hi[f] - hi[f - 1];
  const out: Onset[] = [];
  for (let f = 2; f < n - 1; f++) {
    if (d[f] < ON_RISE || d[f] < d[f - 1] || d[f] <= d[f + 1]) continue;
    const den = d[f - 1] - 2 * d[f] + d[f + 1];
    const dl = den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (d[f - 1] - d[f + 1])) / den)) : 0;
    const o = { t: ((f + dl) * HOP) / RATE, v: d[f] };
    const last = out[out.length - 1];
    if (!last || o.t - last.t >= ON_GAP) out.push(o);
    else if (o.v > last.v) out[out.length - 1] = o;
  }
  return out;
}

/**
 * The roll that ends within one beat before `t` (a downbeat): the onsets of the two bars before it, counted per beat. Going back from the last
 * beats it reaches back while a beat holds at least half as many hits as the last two (one hit more or less is noise: a missed hit or a double
 * trigger) and the beat after it is not 1.75 times as busy (where the density steps up the roll starts). It is a roll when the last beats are fast
 * and it builds (ROLL_ACCEL, the gap speeding up, or ROLL_SWELL with ROLL_PUNCH). A steady run of 16th hats is a groove, not a roll, with or
 * without a riser over it; a groove with a fill at its end gives the fill. Counting per beat keeps it steady against the odd missed or doubled
 * onset of a 10.7 ms envelope; and a quiet 32nd-note hat under a busy kit (Baraat Trap) shows as the gap speeding up more than as more hits.
 */
function rollBefore(ons: Onset[], hi: Float32Array, t: number, beat: number): Onset[] | null {
  // Beats that start inside the song only: a window cut by the start has no "before".
  const K = Math.min(ROLL_BEATS, Math.floor((t + 0.05) / beat));
  if (K < 3) return null;
  const lo = t - K * beat;
  const inside = ons.filter((o) => o.t >= lo && o.t < t - ROLL_END);
  const last = inside[inside.length - 1];
  if (!last || t - last.t > beat) return null;
  const cnt = new Array<number>(K).fill(0);
  for (const o of inside) cnt[Math.min(K - 1, Math.floor((o.t - lo) / beat))]++;
  const end = mean(cnt.slice(K - 2));
  if (end / beat < 1 / ROLL_GAP) return null;
  // The run of dense hits is judged whole (a swell and its hits getting stronger need room) ...
  let s = K - 2;
  while (s > 0 && cnt[s - 1] >= 0.5 * end) s--;
  const run = inside.filter((o) => o.t >= lo + s * beat);
  if (run.length < ROLL_MIN) return null;
  const half = Math.ceil((K - s) / 2);
  const denser = sum(cnt.slice(K - half)) / Math.max(1, sum(cnt.slice(s, s + half)));
  const swell = meanOver(hi, t - 2 * beat, t) - meanOver(hi, lo, lo + 2 * beat);
  const swells = swell >= ROLL_SWELL && (punch(run) >= ROLL_PUNCH || denser >= ROLL_DENSER);
  // ... but it starts where the density steps up: a 32nd-note fill over 16th hats is the fill, not the 2 bars of hats before it. Speeding up is judged from there.
  let from = K - 2;
  while (from > s && mean(cnt.slice(Math.max(s, from - 2), from)) * ROLL_STEP_UP > cnt[from]) from--;
  const roll = inside.filter((o) => o.t >= lo + from * beat);
  const fast = end >= ROLL_ACCEL * mean(cnt.slice(from, from + 2)) || gapSpeedup(roll) >= ROLL_ACCEL;
  if (!fast && !swells) return null;
  return roll.length >= ROLL_MIN ? roll : run;
}

/**
 * A fill into `t` (the end of the song): the onsets of the last two beats are fast (gaps of ROLL_GAP seconds or less on average, ROLL_MIN + 1 or more) and
 * the density STEPS UP against the two beats before (ROLL_STEP_UP times as many hits), the last one within a beat of `t`. A steady groove or a gradual build
 * to the end (a lift, 16th hats) does not step up, so it is no fill. Stricter than rollBefore: with no drop to confirm it, a fill must be unmistakable.
 */
function endFill(ons: Onset[], t: number, beat: number): Onset[] | null {
  const last = ons.filter((o) => o.t >= t - 2 * beat && o.t < t - ROLL_END);
  if (last.length < ROLL_MIN + 1 || t - last[last.length - 1].t > beat) return null;
  const prior = ons.filter((o) => o.t >= t - 4 * beat && o.t < t - 2 * beat).length;
  const gap = (last[last.length - 1].t - last[0].t) / (last.length - 1);
  if (gap > ROLL_GAP || last.length < ROLL_STEP_UP * Math.max(1, prior)) return null;
  return last;
}

/** How much faster the second half of a run of onsets is than the first, by the median gap (1 = no change, 0 = too few onsets to say). */
function gapSpeedup(on: Onset[]): number {
  const h = Math.floor(on.length / 2);
  if (h < 3) return 0;
  const gap = (a: Onset[]) => median(a.slice(1).map((o, i) => o.t - a[i].t));
  return gap(on.slice(0, h + 1)) / gap(on.slice(on.length - h - 1));
}

/** How much stronger the last third of a run of onsets is than the first third, by their mean rise (0 = too few onsets to say). */
function punch(on: Onset[]): number {
  const k = Math.floor(on.length / 3);
  return k < 2 ? 0 : mean(on.slice(-k).map((o) => o.v)) / Math.max(1e-6, mean(on.slice(0, k).map((o) => o.v)));
}

/** The rolls and drops of a song from its envelope and its beat (hits.ts above): `[]` when the beat is a guess or nothing qualifies. */
export function findHits(env: Env, d: Detected): Hit[] {
  if (d.conf < MIN_CONF || env.n < FPS * 8) return [];
  const down = downbeatsOf(d.beats, d.down);
  if (down.length < 4) return [];
  const beat = 60 / d.bpm;
  const barLen = 4 * beat;
  const songEnd = (env.n * HOP) / RATE;
  // Bars: one before the first downbeat when there is room for it (a song that opens on a one-bar build), then each downbeat to the next, the last up to the end.
  const starts = down[0] >= barLen * 0.75 ? [down[0] - barLen, ...down] : down;
  const level = starts.map((t, i) => meanOver(env.low, t, starts[i + 1] ?? Math.min(songEnd, t + barLen)));
  // The song's own bar-to-bar movement: the median step of the bass level.
  const typ = Math.max(0.06, median(level.slice(1).map((v, i) => Math.abs(v - level[i]))));
  const ons = onsetsOf(env.hi);
  const cands: Cand[] = [];
  for (let i = 1; i + 3 < level.length; i++) {
    const prev = level[i - 1];
    const next2 = (level[i] + level[i + 1]) / 2;
    const up = next2 - prev;
    if (level[i] - prev < ABRUPT * up) continue;
    if (i >= 2 && Math.abs(prev - level[i - 2]) > STEADY * up) continue;
    const held = level.slice(i, i + 4);
    if (Math.min(...held) < prev + 0.5 * up || Math.max(...held) - Math.min(...held) > PLATEAU * up) continue;
    const before = level.slice(Math.max(0, i - 5), i - 1);
    const lull = before.length >= 2 && prev < Math.max(...before) - 3 * typ;
    const step = up / typ;
    const score = step + (lull ? LULL_BONUS : 0);
    const roll = rollBefore(ons, env.hi, starts[i], beat);
    if (roll ? step >= ROLL_STEP : score >= DROP_MIN) cands.push({ t: starts[i], score, roll });
  }
  // A roll right before a bar is what a drop is announced by: such a bar outranks the others (the bar where the build starts steps up too).
  const picked: Cand[] = [];
  for (const c of cands.sort((a, b) => Number(!!b.roll) - Number(!!a.roll) || b.score - a.score)) {
    if (picked.every((p) => Math.abs(p.t - c.t) >= DROP_GAP)) picked.push(c);
  }
  const hits: Hit[] = [];
  for (const p of picked) {
    // The drop's time: the strongest onset within 60 ms of the downbeat (the crash or the kick), else the downbeat itself.
    const near = ons.filter((o) => Math.abs(o.t - p.t) <= 0.06).sort((a, b) => b.v - a.v)[0];
    const t = near ? near.t : p.t;
    for (const o of p.roll ?? []) if (o.t < t - ON_GAP) hits.push({ t: o.t, kind: 'roll' });
    hits.push({ t, kind: 'drop' });
  }
  // D-089: a fill into the END of the song (no drop follows), tried at the song's end and at its last bar line when that is within two beats of it.
  const lastDown = down[down.length - 1];
  const ends = [songEnd, ...(songEnd - lastDown <= 2 * beat && songEnd - lastDown > 0.1 ? [lastDown] : [])];
  const lastHit = hits.length ? hits[hits.length - 1].t : -Infinity;
  for (const t of ends) {
    if (lastHit > t - 2 * beat) break; // a drop's own roll already covers the end
    const fill = endFill(ons, t, beat);
    if (fill) {
      for (const o of fill) hits.push({ t: o.t, kind: 'roll' });
      break;
    }
  }
  // D-089: fills anywhere else (a mid-song section can end on one): fast, sharply denser runs into any beat, kept as `fill` hits. The plan uses them only
  // near the end of the chosen section, so a fill elsewhere changes nothing.
  const covered = (t: number) => hits.some((h) => Math.abs(h.t - t) < 2 * beat);
  const seen = new Set<number>(hits.map((h) => Math.round(h.t * 1000)));
  for (const t of d.beats) {
    if (t < 4 * beat || t > songEnd || covered(t)) continue;
    const fill = endFill(ons, t, beat);
    if (!fill) continue;
    for (const o of fill) if (!seen.has(Math.round(o.t * 1000))) (seen.add(Math.round(o.t * 1000)), hits.push({ t: o.t, kind: 'fill' }));
  }
  return hits.sort((a, b) => a.t - b.t);
}
