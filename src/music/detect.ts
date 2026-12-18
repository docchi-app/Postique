/**
 * Beat detection for My songs (music R1, W3b §4.1). Pure functions over a streamed envelope: no DOM, no Mediabunny, so a Worker, the
 * main-thread fallback and the QA unit checks (qa/beatdetect.mjs) all run the same code.
 *
 *   envelope(L, R, state)  one chunk of PCM at 48 kHz -> 512-sample hops of log energy (the PCM can be dropped as soon as it is fed)
 *   detect(env, fps)       tempo (autocorrelation, prior around 115 BPM), phase, tracked beats, downbeat, confidence
 *   extendBeats(...)       the beats go on at the found tempo to the end of the song
 *
 * Memory: the envelope is one float per 10.7 ms hop (about 1,400 per 15 s), so a 4 minute song needs 22,500 floats per series. The code
 * never allocates `length x channels`.
 */

export const RATE = 48_000;
export const HOP = 512;
export const FPS = RATE / HOP;
/** Only the first 240 s are analysed (the mockup does the same); the beats then continue at the found tempo. */
export const MAX_ANALYSE_SECONDS = 240;
const MAX_HOPS = Math.floor((MAX_ANALYSE_SECONDS * RATE) / HOP);
const LP = 0.06;

/**
 * The streamed envelope: `e` is the mockup's `log(Σx²) + 1.5·log(Σlp²)` per hop; `low` is the low band alone (for the downbeat); `hi` is
 * the band above the one-pole low-pass (about 460 Hz up: snares, hats, claps) as `log(Σ(x − lp)²)`, for the hits (hits.ts).
 */
export type Env = { e: Float32Array; low: Float32Array; hi: Float32Array; n: number };
export type EnvState = {
  lp: number;
  /** Hop in progress. */
  fill: number;
  s: number;
  sl: number;
  sh: number;
  /** Growing output (doubles when full, never past MAX_HOPS). */
  e: Float32Array;
  low: Float32Array;
  hi: Float32Array;
  n: number;
  /** Samples seen so far, all of them (not only the analysed part). */
  samples: number;
};

export const newEnvState = (): EnvState => ({ lp: 0, fill: 0, s: 0, sl: 0, sh: 0, e: new Float32Array(2048), low: new Float32Array(2048), hi: new Float32Array(2048), n: 0, samples: 0 });

function grow(st: EnvState) {
  const len = Math.min(MAX_HOPS, st.e.length * 2);
  for (const k of ['e', 'low', 'hi'] as const) {
    const a = new Float32Array(len);
    a.set(st[k]);
    st[k] = a;
  }
}

/**
 * Feeds a chunk (left, right or null for mono, equal length, 48 kHz) into the envelope. Only the first 240 s become hops; `samples`
 * counts everything. Returns true while more audio is still useful (false once the analysed part is full).
 */
export function envelope(L: Float32Array, R: Float32Array | null, st: EnvState): boolean {
  const len = L.length;
  st.samples += len;
  if (st.n >= MAX_HOPS) return false;
  let { lp, fill, s, sl, sh } = st;
  for (let i = 0; i < len; i++) {
    const x = R ? (L[i] + R[i]) * 0.5 : L[i];
    lp += LP * (x - lp);
    s += x * x;
    sl += lp * lp;
    const h = x - lp;
    sh += h * h;
    if (++fill === HOP) {
      if (st.n >= st.e.length) {
        if (st.n >= MAX_HOPS) break;
        grow(st);
      }
      st.e[st.n] = Math.log(1e-6 + s) + 1.5 * Math.log(1e-6 + sl);
      st.low[st.n] = Math.log(1e-6 + sl);
      st.hi[st.n] = Math.log(1e-6 + sh);
      st.n++;
      fill = 0;
      s = 0;
      sl = 0;
      sh = 0;
    }
  }
  st.lp = lp;
  st.fill = fill;
  st.s = s;
  st.sl = sl;
  st.sh = sh;
  return st.n < MAX_HOPS;
}

export const envOf = (st: EnvState): Env => ({ e: st.e.subarray(0, st.n), low: st.low.subarray(0, st.n), hi: st.hi.subarray(0, st.n), n: st.n });

export type Detected = {
  bpm: number;
  /** Beat times in seconds from the start of the file, over the analysed part. */
  beats: number[];
  /** Which of beats[0..3] (mod 4) is the first beat of a bar. */
  down: number;
  /** Best autocorrelation score over the median score of the tempo range: copy only ("Beat found" vs a hedge). */
  conf: number;
};

const STEP = 0.25;
const MIN_BPM = 70;
const MAX_BPM = 180;

/** Onset strength: the positive jump of the envelope, minus its mean. */
function onsets(e: Float32Array): Float32Array {
  const n = e.length;
  const on = new Float32Array(n);
  let sum = 0;
  for (let f = 1; f < n; f++) {
    on[f] = Math.max(0, e[f] - e[f - 1]);
    sum += on[f];
  }
  const m = sum / Math.max(1, n);
  for (let f = 0; f < n; f++) on[f] = Math.max(0, on[f] - m);
  return on;
}

/** `on` at a fractional hop (linear), 0 outside. */
const at = (on: Float32Array, x: number) => {
  if (x < 0 || x > on.length - 1) return 0;
  const i = Math.floor(x);
  const fr = x - i;
  return i + 1 < on.length ? on[i] * (1 - fr) + on[i + 1] * fr : on[i];
};

export function detect(env: Env, fps = FPS): Detected | null {
  const n = env.n;
  if (n < fps * 4) return null;
  const onE = onsets(env.e);
  // Phase and beat snapping read the broadband onsets plus the low band's twice over (a kick): the hi-hats and off-beat hits that
  // would win on the broadband alone do not.
  const onL = onsets(env.low);
  const peak = (a: Float32Array) => {
    let m = 1e-9;
    for (const v of a) if (v > m) m = v;
    return m;
  };
  const ne = peak(onE);
  const nl = peak(onL);
  const onP = new Float32Array(n);
  for (let i = 0; i < n; i++) onP[i] = onE[i] / ne + 2 * (onL[i] / nl);
  const minL = Math.round((fps * 60) / MAX_BPM);
  const maxL = Math.round((fps * 60) / MIN_BPM);
  // Autocorrelation at a (fractional) lag, linear between hops.
  const raw = (l: number) => {
    let s = 0;
    const li = Math.floor(l);
    const fr = l - li;
    for (let f = li + 1; f < n; f++) s += onE[f] * (onE[f - li] * (1 - fr) + onE[f - li - 1] * fr);
    return s;
  };
  // A pulse at lag l also shows at 2l, 3l and 4l; a spurious lag does not. The tempo is the lag with the best score over the four,
  // weighted by the log-Gaussian prior around 115 BPM (σ 0.9 octave). Quarter-hop steps: a whole lag is 1.5% of the tempo and the multiples would drift off.
  const prior = (l: number) => Math.exp(-0.5 * Math.pow(Math.log2((60 * fps) / l / 115) / 0.9, 2));
  const comb = (l: number) => raw(l) + 0.8 * raw(2 * l) + 0.6 * raw(3 * l) + 0.5 * raw(4 * l);
  const scores: number[] = [];
  let best = 0;
  let bl = minL;
  for (let l = minL; l <= maxL; l += STEP) {
    const s = comb(l) * prior(l);
    scores.push(s);
    if (s > best) {
      best = s;
      bl = l;
    }
  }
  // Reels music rarely has a pulse above 165: a pair of hits per beat (8th-note hats) makes the half-beat lag win, so take the beat above it.
  if ((60 * fps) / bl > 165 && 2 * bl <= maxL + 1) bl = 2 * bl;
  const sorted = [...scores].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)] || 1e-9;
  const conf = Math.max(best, scores[Math.min(scores.length - 1, Math.max(0, Math.round((bl - minL) / STEP)))] ?? 0) / median;
  // Fine: a twentieth of a hop around the winner.
  let lag = bl;
  let fine = comb(bl);
  for (let d = -1; d <= 1.0001; d += 0.05) {
    const l = bl + d;
    if (l < minL - 1 || l > maxL + 1) continue;
    const s = comb(l);
    if (s > fine) {
      fine = s;
      lag = l;
    }
  }
  // Phase: the offset in [0, lag) whose comb of beats collects the most onset.
  let ph = 0;
  let bp = -1;
  const steps = Math.ceil(lag * 2);
  for (let k = 0; k < steps; k++) {
    const p = (k / steps) * lag;
    let s = 0;
    for (let x = p; x < n; x += lag) s += at(onP, x);
    if (s > bp) {
      bp = s;
      ph = p;
    }
  }
  // Tracked beats, in two passes. Each beat is the strongest onset within ±12% of the grid spot `p0 + k·period`, moved by a slow correction
  // that follows what is seen (a song that drifts is followed, and a missing onset keeps the grid instead of jumping). The first pass
  // gives a straight line through the beats; the second snaps around that better grid.
  const rad = Math.max(2, Math.round(lag * 0.12));
  const track = (p0: number, per: number) => {
    const out: number[] = [];
    let corr = 0;
    for (let k = 0; p0 + k * per + corr < n; k++) {
      const grid = p0 + k * per;
      const expect = grid + corr;
      const c = Math.round(expect);
      let kk = -1;
      let mx = 0;
      for (let j = Math.max(1, c - rad); j <= Math.min(n - 1, c + rad); j++) {
        // A small pull towards the expected spot, so a stray onset at the edge of the window does not win over a clean one in the middle.
        const w = onP[j] * (1 - (0.35 * Math.abs(j - expect)) / (rad + 1));
        if (w > mx) {
          mx = w;
          kk = j;
        }
      }
      let pos = kk < 0 ? expect : kk;
      if (kk > 0 && kk < n - 1) {
        const a = onP[kk - 1];
        const b = onP[kk];
        const cc = onP[kk + 1];
        const den = a - 2 * b + cc;
        if (den < 0) pos = kk + Math.max(-0.5, Math.min(0.5, (0.5 * (a - cc)) / den));
      }
      if (kk >= 0) corr = Math.max(-rad * 0.8, Math.min(rad * 0.8, corr + 0.3 * (pos - grid - corr)));
      out.push(pos);
    }
    return out;
  };
  const fit = (pts: number[]) => {
    const m = pts.length;
    if (m < 8) return { slope: lag, icpt: ph };
    let sx = 0;
    let sy = 0;
    let sxx = 0;
    let sxy = 0;
    for (let i = 0; i < m; i++) {
      sx += i;
      sy += pts[i];
      sxx += i * i;
      sxy += i * pts[i];
    }
    const slope = (m * sxy - sx * sy) / (m * sxx - sx * sx);
    return { slope, icpt: (sy - slope * sx) / m };
  };
  let bt = track(ph, lag);
  const f1 = fit(bt);
  let slope = lag;
  if (Math.abs(f1.slope / lag - 1) < 0.03) {
    // The line may start before 0: keep its first beat inside the song.
    let p1 = f1.icpt;
    while (p1 < 0) p1 += f1.slope;
    bt = track(p1, f1.slope);
    slope = fit(bt).slope;
  }
  // A hit in hop f lands between f and f+1: the middle of the hop is the best single guess of its time.
  const beats = bt.map((f) => ((f + 0.5) * HOP) / RATE);
  const bpm = (60 * fps) / slope;
  // Downbeat: the position (mod 4) whose beats carry the biggest jump of the low band (the bass or kick that opens the bar).
  const jump = new Float64Array(4);
  const cnt = new Float64Array(4);
  bt.forEach((f, i) => {
    const c = Math.round(f);
    let j = 0;
    for (let x = Math.max(3, c - 2); x <= Math.min(n - 1, c + 2); x++) j = Math.max(j, env.low[x] - env.low[x - 3]);
    jump[i % 4] += j;
    cnt[i % 4]++;
  });
  let down = 0;
  let dv = -Infinity;
  for (let i = 0; i < 4; i++) {
    const v = jump[i] / Math.max(1, cnt[i]);
    if (v > dv) {
      dv = v;
      down = i;
    }
  }
  return { bpm, beats, down, conf };
}

/**
 * Beats for the whole song: the analysed ones, then the found tempo carried on to `length` (constant extrapolation, from a straight
 * line through the last 32 beats), so a section after 4:00 still has a grid. Beat time `i` is never accumulated.
 */
export function extendBeats(beats: number[], bpm: number, length: number): number[] {
  if (!beats.length) return [];
  const out = beats.slice();
  const tail = Math.min(beats.length, 32);
  let step = 60 / bpm;
  if (tail >= 8) step = (beats[beats.length - 1] - beats[beats.length - tail]) / (tail - 1);
  if (!(step > 0.2)) step = 60 / bpm;
  const last = beats[beats.length - 1];
  for (let i = 1; last + i * step < length; i++) out.push(last + i * step);
  return out;
}

/** The first beat of every bar, from the beat list and `down` (0..3). */
export const downbeatsOf = (beats: number[], down: number) => beats.filter((_, i) => i % 4 === down);

/** Peaks and per-second energy, built from the same stream (no whole-song buffer). */
export type PeakState = { sumsq: Float64Array; count: Float64Array; perSec: Float64Array; secCount: Float64Array; frames: number; rate: number; total: number };
/** `total` is the song's length in frames at `rate` when known (it sets the bucket size); otherwise the buckets are rebuilt by `finishPeaks` from a fine grid. */
export function newPeakState(rate: number, seconds: number): PeakState {
  return { sumsq: new Float64Array(FINE), count: new Float64Array(FINE), perSec: new Float64Array(Math.ceil(seconds) + 2), secCount: new Float64Array(Math.ceil(seconds) + 2), frames: 0, rate, total: Math.max(1, Math.round(seconds * rate)) };
}
const FINE = 4800;
/** Feed mono samples (already at `ps.rate`). Squares are binned on a fine grid of 4,800 slots over the song, so the output can be 480 buckets. */
export function feedPeaks(ps: PeakState, mono: Float32Array) {
  for (let i = 0; i < mono.length; i++) {
    const idx = ps.frames + i;
    const b = Math.min(FINE - 1, Math.floor((idx / ps.total) * FINE));
    const x = mono[i];
    ps.sumsq[b] += x * x;
    ps.count[b]++;
    const sec = Math.min(ps.perSec.length - 1, Math.floor(idx / ps.rate));
    ps.perSec[sec] += x * x;
    ps.secCount[sec]++;
  }
  ps.frames += mono.length;
}
/** 480 RMS buckets, normalised and `^0.8` (as the mockup); and the loudness of each second, 0..1. */
export function finishPeaks(ps: PeakState, buckets = 480): { peaks: Float32Array; energy: Float32Array } {
  const per = FINE / buckets;
  const peaks = new Float32Array(buckets);
  let mx = 1e-6;
  for (let i = 0; i < buckets; i++) {
    let s = 0;
    let c = 0;
    for (let j = i * per; j < (i + 1) * per; j++) {
      s += ps.sumsq[j];
      c += ps.count[j];
    }
    peaks[i] = c ? Math.sqrt(s / c) : 0;
    if (peaks[i] > mx) mx = peaks[i];
  }
  for (let i = 0; i < buckets; i++) peaks[i] = Math.pow(peaks[i] / mx, 0.8);
  const secs = Math.max(1, Math.ceil(ps.frames / ps.rate));
  const energy = new Float32Array(secs);
  let em = 1e-9;
  for (let i = 0; i < secs; i++) {
    energy[i] = ps.secCount[i] ? Math.sqrt(ps.perSec[i] / ps.secCount[i]) : 0;
    if (energy[i] > em) em = energy[i];
  }
  for (let i = 0; i < secs; i++) energy[i] /= em;
  return { peaks, energy };
}

/**
 * The default section start: the downbeat that starts the loudest 16-beat window between 15% and 70% of the song. `energy` is the loudness
 * per second (0..1). Falls back to the first downbeat past 15%, then to 0.
 */
export function hookOf(downbeats: number[], bpm: number, length: number, energy: Float32Array): number {
  if (!downbeats.length) return 0;
  const win = (16 * 60) / bpm;
  const loud = (t: number) => {
    let s = 0;
    for (let a = t; a < t + win; a += 0.25) s += energy[Math.min(energy.length - 1, Math.max(0, Math.floor(a)))] ?? 0;
    return s;
  };
  let best = -1;
  let hook = downbeats[0];
  for (const d of downbeats) {
    // The whole 16 beats must be in the song (a hook near the end would run out of audio).
    if (d < length * 0.15 || d > length * 0.7 || d + win > length) continue;
    const s = loud(d);
    if (s > best) {
      best = s;
      hook = d;
    }
  }
  if (best >= 0) return hook;
  // None qualifies (a short song): the first bar past 15% that still has 16 beats after it, else the first bar that does, else the first bar.
  const fits = downbeats.filter((d) => d + win <= length);
  return fits.find((d) => d >= length * 0.15) ?? fits[0] ?? downbeats[0];
}
