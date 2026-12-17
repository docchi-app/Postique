#!/usr/bin/env node
/*
 * B-048: the song's real hits (rolls, accents, drops) for the beats library. Run by hand; the output (new content-hashed beat maps and the
 * index that points at them) is committed. Needs ffmpeg on the PATH.
 *
 *   node scripts/music-hits.mjs                  analyse every track, print the hits and the self-check, write nothing
 *   node scripts/music-hits.mjs --write          add `hits` to every map as <id>.<hash8>.json and point index.json at it (old files stay: append-only)
 *   node scripts/music-hits.mjs --only <id>      one track
 *   node scripts/music-hits.mjs --check          verify the committed maps: hits sorted, inside the song, known kinds (no audio, no ffmpeg)
 *   --dir music/v1
 * Note: `music-index.mjs --from <generator out>` points a track at the generator's own (hitless) map again; run this script after it.
 *
 * How: the generator does not expose its events cleanly (every hit is humanised and mixed), so the times come from the audio itself:
 *   1. onsets: spectral flux of the decoded m4a (22.05 kHz mono, 512-sample frames every 128), peak-picked, then moved to the steepest rise of
 *      a 2 ms envelope, so the time is the attack and not the frame centre;
 *   2. what each onset is comes from the map's sections: `drop` = the start of every drop section; `roll` = onsets in the last 2 bars of a build (and in the last bar
 *      before a drop) in a run of 4 or more (16ths or faster, 0.4 beat apart; 0.6 bridges a gap) that speeds up (and only above 95 BPM); `accent` = the start of every
 *      other section after the first (a crash or a vocal chop);
 *   3. self-check: every hit must sit within 1 frame (33 ms) of the steepest rise of the plain full-band 1 ms envelope and have clearly more
 *      energy after it than before it. A hit that fails is not written; the script prints the count and the max error per track.
 * Rolls are stored as every detected hit; the plan (src/engine/beat/plan.ts) thins them to its minimum segment length.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const args = process.argv.slice(2);
const opt = (name) => {
  const i = args.indexOf('--' + name);
  return i < 0 ? undefined : args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '';
};
const dir = resolve(opt('dir') || 'music/v1');
const KINDS = ['roll', 'accent', 'drop'];
const FRAME_SEC = 1 / 30;
const RATE = 22050;
const N = 512;
const HOP = 128;

const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const sha8 = (buf) => createHash('sha256').update(buf).digest('hex').slice(0, 8);
const r4 = (n) => Math.round(n * 1e4) / 1e4;

/* ---------- --check ---------- */

/** Problems with the `hits` of one map (empty = fine). Absent `hits` is fine (an older map). */
function hitProblems(map) {
  if (map.hits === undefined) return [];
  if (!Array.isArray(map.hits)) return ['hits is not a list'];
  const bad = [];
  let prev = -1;
  map.hits.forEach((h, i) => {
    if (!h || typeof h.t !== 'number' || !Number.isFinite(h.t)) return bad.push(`hit ${i}: no time`);
    if (!KINDS.includes(h.kind)) bad.push(`hit ${i}: unknown kind ${h.kind}`);
    if (h.t < 0 || h.t > map.length) bad.push(`hit ${i}: ${h.t} is outside 0..${map.length}`);
    if (h.t < prev) bad.push(`hit ${i}: not sorted`);
    prev = h.t;
  });
  return bad;
}

if (args.includes('--check')) {
  const idx = readJson(join(dir, 'index.json'));
  const bad = [];
  let withHits = 0;
  for (const t of idx.tracks) {
    const map = readJson(join(dir, t.map));
    for (const p of hitProblems(map)) bad.push(`${t.id}: ${p}`);
    if (map.hits?.length) withHits++;
  }
  if (bad.length) {
    console.error('music-hits --check FAILED\n - ' + bad.join('\n - '));
    process.exit(1);
  }
  console.log(`music-hits --check ok: ${withHits} of ${idx.tracks.length} maps have hits`);
  process.exit(0);
}

/* ---------- decode ---------- */

function decode(file) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-f', 'f32le', '-ac', '1', '-ar', String(RATE), '-'], { maxBuffer: 1 << 30 });
  if (r.status !== 0) throw new Error('ffmpeg failed on ' + file + ': ' + String(r.stderr));
  const b = r.stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 4)));
}

/* ---------- onsets ---------- */

/** In-place radix-2 FFT of (re, im), length a power of two. */
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len;
    const wr = Math.cos(ang);
    const wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1;
      let ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k;
        const b = a + len / 2;
        const tr = re[b] * cr - im[b] * ci;
        const ti = re[b] * ci + im[b] * cr;
        re[b] = re[a] - tr;
        im[b] = im[a] - ti;
        re[a] += tr;
        im[a] += ti;
        const nr = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = nr;
      }
    }
  }
}

const HANN = Float32Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N));

/** Log-compressed spectral flux, one value per HOP; flux[k] describes the frame starting at k*HOP. */
function fluxOf(x) {
  const frames = Math.max(0, Math.floor((x.length - N) / HOP) + 1);
  const flux = new Float32Array(frames);
  let prev = new Float32Array(N / 2);
  const re = new Float32Array(N);
  const im = new Float32Array(N);
  for (let k = 0; k < frames; k++) {
    for (let i = 0; i < N; i++) {
      re[i] = x[k * HOP + i] * HANN[i];
      im[i] = 0;
    }
    fft(re, im);
    let s = 0;
    const cur = new Float32Array(N / 2);
    for (let b = 1; b < N / 2; b++) {
      cur[b] = Math.log(1 + 200 * Math.hypot(re[b], im[b]) / N);
      const d = cur[b] - prev[b];
      if (d > 0) s += d;
    }
    flux[k] = s;
    prev = cur;
  }
  return flux;
}

/** log of a smoothed rectified signal (after an optional first-difference, a crude high-pass), one value per sample. */
function logEnv(x, hp, win) {
  const out = new Float32Array(x.length);
  let acc = 0;
  const e = (i) => Math.abs(hp ? x[i] - (i ? x[i - 1] : 0) : x[i]);
  for (let i = 0; i < x.length; i++) {
    acc += e(i);
    if (i >= win) acc -= e(i - win);
    out[i] = Math.log(1e-3 + acc / win);
  }
  return out;
}

/** How much `env` rises over the next `ahead` samples, at every sample (log scale, so a kick under a loud riser counts). */
function riseOf(env, ahead) {
  const r = new Float32Array(env.length);
  for (let i = 0; i + ahead < env.length; i++) r[i] = env[i + ahead] - env[i];
  return r;
}

/** The time (s) of the steepest of the given rises within [t0, t1], or null if none rises by at least `min`. */
function steepest(rises, t0, t1, ahead, min = 0.25) {
  const a = Math.max(0, Math.floor(t0 * RATE));
  const b = Math.min(rises[0].length - 1, Math.floor(t1 * RATE));
  let best = min;
  let at = -1;
  for (const r of rises) for (let i = a; i < b; i++) if (r[i] > best) (best = r[i]), (at = i);
  return at < 0 ? null : (at + ahead / 2) / RATE;
}

/** The times (s) of local peaks of the given rises inside [t0, t1] that rise by at least `min`. */
function risePeaks(rises, t0, t1, ahead, min) {
  const a = Math.max(5, Math.floor(t0 * RATE));
  const b = Math.min(rises[0].length - 6, Math.floor(t1 * RATE));
  const out = [];
  for (const r of rises) {
    for (let i = a; i < b; i++) {
      if (r[i] < min) continue;
      let top = true;
      for (let j = -5; j <= 5 && top; j++) if (r[i + j] > r[i]) top = false;
      if (top) out.push({ t: (i + ahead / 2) / RATE, v: r[i] });
    }
  }
  return out;
}

/** Onsets: [{ t, s }] (seconds, strength), at least 45 ms apart; and the rises they were placed with. */
function onsetsOf(x) {
  const flux = fluxOf(x);
  const ahead = Math.round(0.004 * RATE);
  const rises = [riseOf(logEnv(x, false, Math.round(0.002 * RATE)), ahead), riseOf(logEnv(x, true, Math.round(0.002 * RATE)), ahead)];
  const w = Math.round(0.5 / (HOP / RATE));
  const out = [];
  for (let k = 1; k < flux.length - 1; k++) {
    if (!(flux[k] > flux[k - 1] && flux[k] >= flux[k + 1])) continue;
    let mean = 0;
    let c = 0;
    for (let j = Math.max(0, k - w); j < Math.min(flux.length, k + w); j++, c++) mean += flux[j];
    mean /= c;
    if (flux[k] < mean * 1.2 + 0.2) continue;
    // The frame starting at k*HOP saw the attack somewhere in its last stretch: look there, then take the steepest rise.
    const centre = (k * HOP + N / 2) / RATE;
    const t = steepest(rises, centre - 0.035, centre + 0.01, ahead);
    if (t !== null) out.push({ t, s: flux[k] });
  }
  out.sort((a, b) => a.t - b.t);
  const kept = [];
  for (const o of out) {
    const last = kept[kept.length - 1];
    if (last && o.t - last.t < 0.045) {
      if (o.s > last.s) kept[kept.length - 1] = o;
    } else kept.push(o);
  }
  return { ons: kept, rises, ahead };
}

/* ---------- what each onset is ---------- */

const MIN_RISE = { roll: 0.25, accent: 0.12, drop: 0.12 };

/** The attack that marks a section's start: the strongest rise within 50 ms of `t`, the closer the better. Not limited to the detected onsets (a kick under a riser is quiet). */
function markAt(det, t) {
  let best = null;
  let bestScore = 0;
  for (const p of risePeaks(det.rises, t - 0.05, t + 0.05, det.ahead, MIN_RISE.drop)) {
    const score = p.v * (1 - Math.abs(p.t - t) / 0.1);
    if (score > bestScore) (best = p.t), (bestScore = score);
  }
  return best;
}

/** The hits of one track: [{ t, kind }], unchecked. */
function classify(map, det) {
  const ons = det.ons.filter((o) => o.t > 0.03);
  const beat = 60 / map.bpm;
  const bar = beat * 4;
  const secs = map.sections ?? [];
  const hits = new Map(); // t -> kind; a drop outranks anything on the same onset
  const put = (t, kind) => {
    const key = r4(t);
    const old = hits.get(key);
    if (!old || (old === 'roll' && kind !== 'roll') || kind === 'drop') hits.set(key, kind);
  };
  // drops and accents: a section's start is a downbeat; the crash / impact / chop that marks it is the strongest onset next to it
  secs.forEach((s, i) => {
    const isDrop = s.kind === 'drop' || s.name === 'drop';
    if (i === 0 && !isDrop) return;
    const t = markAt(det, s.start);
    if (t !== null) put(t, isDrop ? 'drop' : 'accent');
  });
  // rolls: zones are the last 2 bars of each build and the last bar before each drop
  const zones = [];
  secs.forEach((s, i) => {
    if (s.kind === 'build') zones.push([Math.max(s.start, s.end - 2 * bar), s.end]); // a build's roll is its last 2 bars
    // The last bar before a drop that does not follow another drop (that one is a groove, not a roll).
    const prev = secs[i - 1];
    if ((s.kind === 'drop' || s.name === 'drop') && prev && prev.kind !== 'drop') zones.push([Math.max(0, s.start - bar), s.start - 0.03]);
  });
  const inZone = (t) => zones.some(([a, b]) => t >= a - 0.02 && t <= b);
  const zoned = ons.filter((o) => inZone(o.t));
  // A run is onsets at most 0.6 beat apart. It is a roll when it has 4 or more, it speeds up (the second half's usual gap is at most 0.75 of the
  // first's: a build or a fill, not a groove that happens to be busy) and the song is faster than 95 BPM (a slow lo-fi kit has no roll to cut on).
  const gaps = (r) => r.slice(1).map((o, i) => (o.t - r[i].t) / beat);
  const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const speedsUp = (r) => {
    const g = gaps(r);
    const h = Math.floor(g.length / 2);
    return median(g.slice(h)) <= 0.75 * median(g.slice(0, h));
  };
  let run = [];
  const flush = () => {
    // The run starts where the hits first come at most 0.4 beat apart (16ths or faster): the 8th-note hats before that are the groove.
    while (run.length > 1 && run[1].t - run[0].t > 0.4 * beat) run.shift();
    while (run.length > 1 && run[run.length - 1].t - run[run.length - 2].t > 0.4 * beat) run.pop();
    if (run.length >= 4 && map.bpm > 95 && speedsUp(run)) for (const o of run) put(o.t, 'roll');
    run = [];
  };
  for (const o of zoned) {
    if (run.length && o.t - run[run.length - 1].t > 0.6 * beat) flush();
    run.push(o);
  }
  flush();
  return [...hits].map(([t, kind]) => ({ t, kind })).sort((a, b) => a.t - b.t);
}

/* ---------- self-check ---------- */

/** Keeps the hits that sit within 1 frame of a real transient; reports the worst error of the kept ones and how many were dropped. */
function verify(x, hits) {
  // A different smoothing (1 ms) and a different look-ahead (3 ms) than the one that placed the hits.
  const ahead = Math.round(0.003 * RATE);
  const rises = [riseOf(logEnv(x, false, Math.round(0.001 * RATE)), ahead), riseOf(logEnv(x, true, Math.round(0.001 * RATE)), ahead)];
  const kept = [];
  let worst = 0;
  let dropped = 0;
  for (const h of hits) {
    let err = Infinity;
    for (const p of risePeaks(rises, h.t - FRAME_SEC, h.t + FRAME_SEC, ahead, MIN_RISE[h.kind])) err = Math.min(err, Math.abs(p.t - h.t));
    if (args.includes('--verbose')) console.log(`  ${h.kind[0]} ${h.t} err ${err === Infinity ? 'none' : (err * 1000).toFixed(1)} ms`);
    if (err <= FRAME_SEC) {
      kept.push(h);
      worst = Math.max(worst, err);
    } else dropped++;
  }
  return { kept, worst, dropped };
}

/* ---------- run ---------- */

const idx = readJson(join(dir, 'index.json'));
const only = opt('only');
if (only === '' || opt('dir') === '') {
  console.error('--only and --dir need a value');
  process.exit(2);
}
const write = args.includes('--write');
let changed = 0;
let failed = false;
const rows = [];
for (const t of idx.tracks) {
  if (only && t.id !== only) continue;
  const map = readJson(join(dir, t.map));
  const audioFile = join(dir, t.file);
  if (!existsSync(audioFile)) throw new Error(audioFile + ' is missing');
  const x = decode(audioFile);
  const det = onsetsOf(x);
  const found = classify(map, det);
  const { kept, worst, dropped } = verify(x, found);
  const hits = kept.filter((h) => h.t >= 0 && h.t <= map.length);
  const n = (k) => hits.filter((h) => h.kind === k).length;
  rows.push(`${t.id.padEnd(22)} onsets ${String(det.ons.length).padStart(4)}  hits ${String(hits.length).padStart(3)} (drop ${n('drop')}, accent ${n('accent')}, roll ${n('roll')})  max error ${(worst * 1000).toFixed(1)} ms  dropped ${dropped}`);
  if (map.sections?.some((s) => s.kind === 'drop') && !n('drop')) {
    console.error(`${t.id}: no drop hit found`);
    failed = true;
  }
  if (args.includes('--list')) console.log(t.id, hits.map((h) => `${h.t}${h.kind[0]}`).join(' '));
  if (write) {
    const { hits: _old, ...rest } = map;
    const text = JSON.stringify({ ...rest, hits }) + '\n';
    const old = JSON.stringify(map) + '\n';
    if (text === old) continue;
    const name = `${t.id}.${sha8(text)}.json`;
    if (!existsSync(join(dir, name))) writeFileSync(join(dir, name), text);
    t.map = name;
    changed++;
  }
}
console.log(rows.join('\n'));
if (failed) process.exit(1);
if (write && changed) {
  idx.rev += 1;
  idx.updated = new Date().toISOString().slice(0, 10);
  writeFileSync(join(dir, 'index.json'), JSON.stringify(idx, null, 1) + '\n');
  console.log(`music-hits: ${changed} maps rewritten, index rev ${idx.rev}`);
} else if (write) console.log('music-hits: nothing to change');
