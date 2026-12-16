// Postique beats generator: song grid, theory and rule-based composition helpers.
import { SR, Bus, rng } from './dsp.mjs';

export const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmMinor: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10], // raag Kafi
  mixo: [0, 2, 4, 5, 7, 9, 10], // raag Khamaj
  phrygDom: [0, 1, 4, 5, 7, 8, 10],
  bhairav: [0, 1, 4, 5, 7, 8, 11],
};

// scale degree (0-based, any integer) -> midi
export function deg(root, scale, d) {
  const n = scale.length, o = Math.floor(d / n), i = ((d % n) + n) % n;
  return root + 12 * o + scale[i];
}
// triad / 7th built on degree d
export function chordDegs(d, size = 3) { return Array.from({ length: size }, (_, k) => d + 2 * k); }

export class Song {
  constructor({ bpm, sections, seed = 1, tail = 4, swing = 0 }) {
    this.bpm = bpm; this.beat = 60 / bpm; this.barLen = this.beat * 4; this.swing = swing;
    this.sections = []; let b = 0;
    for (const s of sections) { this.sections.push({ ...s, start: b, end: b + s.bars }); b += s.bars; }
    this.bars = b; this.length = b * this.barLen; this.tail = tail;
    this.n = Math.round((this.length + tail) * SR);
    this.r = rng(seed); this.seed = seed;
    this.bus = {}; this.pump = [];
  }
  b(name) { return (this.bus[name] ??= new Bus(this.n)); }
  // time (s) of bar + beat (beats can be fractional); swing applies to 16th offbeats
  t(bar, beat = 0) {
    const fr = beat * 4, i = Math.floor(fr + 1e-9), rem = fr - i;
    let sw = 0;
    if (this.swing && i % 2 === 1 && rem < 1e-6) sw = this.swing * this.beat / 4;
    return (bar * 4 + beat) * this.beat + sw;
  }
  section(name) { return this.sections.find((s) => s.name === name); }
  secAt(bar) { return this.sections.find((s) => bar >= s.start && bar < s.end); }
  // iterate bars of sections whose name is in list (or all)
  eachBar(names, fn) {
    for (const s of this.sections) if (!names || names.includes(s.name)) for (let bar = s.start; bar < s.end; bar++) fn(bar, bar - s.start, s);
  }
  // place a mono hit with humanize
  hit(bus, sig, time, { gain = 1, pan = 0, jitter = 0.003, vel = 0.12 } = {}) {
    const j = (this.r() * 2 - 1) * jitter, g = gain * (1 - vel * this.r());
    this.b(bus).addMono(sig, Math.max(0, time + j) * SR, g, pan); // never start before 0 (would cut the attack at the loop seam)
  }
  addSt(bus, st, time, gain = 1) { this.b(bus).addStereo(st, time * SR, gain); }
  addM(bus, sig, time, gain = 1, pan = 0) { this.b(bus).addMono(sig, time * SR, gain, pan); }
  beatMap() {
    const beats = [], downbeats = [];
    for (let k = 0; k < this.bars * 4; k++) { const t = +(k * this.beat).toFixed(4); beats.push(t); if (k % 4 === 0) downbeats.push(t); }
    return {
      bpm: this.bpm, offset: 0, timeSignature: [4, 4], bars: this.bars, length: +this.length.toFixed(4), loop: true,
      beats, downbeats,
      sections: this.sections.map((s) => ({ name: s.name, kind: s.kind ?? s.name, startBar: s.start, bars: s.bars, start: +(s.start * this.barLen).toFixed(4), end: +(s.end * this.barLen).toFixed(4), energy: s.energy ?? null, ...(s.default ? { default: true } : {}) })),
      // the app's default section: the first drop (falls back to the first section)
      drop: +(((this.sections.find((x) => x.default) || this.sections.find((x) => (x.kind ?? x.name) === 'drop') || this.sections[0]).start) * this.barLen).toFixed(4),
    };
  }
}

// ---------- rule-based melody ----------
// rhythm cells: arrays of [startBeat, durBeats] within one bar
export const CELLS = {
  pop: [
    [[0, 0.75], [0.75, 0.75], [1.5, 0.5], [2, 1], [3, 0.5], [3.5, 0.5]],
    [[0, 1], [1, 0.5], [1.5, 0.5], [2, 0.75], [2.75, 1.25]],
    [[0.5, 0.5], [1, 0.5], [1.5, 1], [2.5, 0.5], [3, 1]],
    [[0, 0.5], [0.5, 0.5], [1, 1.5], [2.5, 0.5], [3, 0.5], [3.5, 0.5]],
  ],
  long: [
    [[0, 1.5], [1.5, 0.5], [2, 2]],
    [[0, 2], [2, 1], [3, 1]],
    [[0.5, 1.5], [2, 1.5], [3.5, 0.5]],
    [[0, 3], [3, 0.5], [3.5, 0.5]],
  ],
  edm: [
    [[0, 0.5], [0.75, 0.5], [1.5, 0.5], [2.25, 0.5], [3, 0.5], [3.5, 0.5]],
    [[0, 0.25], [0.5, 0.5], [1, 0.25], [1.5, 0.5], [2.5, 0.5], [3, 0.75]],
    [[0, 0.75], [0.75, 0.75], [1.5, 0.75], [2.5, 0.5], [3, 0.5]],
  ],
  sparse: [
    [[0, 1], [1.5, 0.5], [2, 1.5]],
    [[0.5, 0.5], [1, 1], [2.5, 1.5]],
    [[0, 2.5], [3, 1]],
  ],
};

// Generate an 8-bar (default) hook in scale degrees: A A' A B, chord tones on strong beats.
// chords: function(barIndex) -> chord root degree. Returns [{bar, beat, dur, d}]
export function melody(r, { chords, cells, bars = 8, lo = 0, hi = 9, start = 4, end = 0, motifBars = 2 }) {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const near = (target, prev) => { // nearest octave of target degree to prev, within range
    let best = target, bd = 1e9;
    for (let o = -3; o <= 3; o++) { const c = target + 7 * o; if (c < lo || c > hi) continue; const dd = Math.abs(c - prev); if (dd < bd) { bd = dd; best = c; } }
    return best;
  };
  const gen = (barOff, nb, prevIn, endOn) => {
    const notes = []; let prev = prevIn;
    for (let b = 0; b < nb; b++) {
      const cell = pick(cells), ch = chords(barOff + b), tones = [ch, ch + 2, ch + 4];
      cell.forEach(([beat, dur], k) => {
        let d;
        const last = b === nb - 1 && k === cell.length - 1;
        if (last && endOn != null) d = near(endOn, prev);
        else if (beat % 1 === 0) d = near(pick(tones), prev);
        else { const step = pick([-2, -1, -1, 1, 1, 2, 0]); d = Math.min(hi, Math.max(lo, prev + step)); }
        notes.push({ bar: barOff + b, beat, dur, d }); prev = d;
      });
    }
    return notes;
  };
  const A = gen(0, motifBars, start, null);
  const lastA = A[A.length - 1].d;
  const shift = (ns, by) => ns.map((x) => ({ ...x, bar: x.bar + by }));
  const out = [];
  const reps = Math.floor(bars / motifBars);
  for (let k = 0; k < reps; k++) {
    const off = k * motifBars;
    if (k === reps - 1) out.push(...shift(A.filter((x) => x.bar < motifBars - 1), off), ...gen(off + motifBars - 1, 1, lastA, end).map((x) => x)); // resolve
    else if (k % 2 === 1) out.push(...shift(A.filter((x) => x.bar < motifBars - 1), off), ...gen(off + motifBars - 1, 1, lastA, chords(off + motifBars - 1) + 4)); // answer
    else out.push(...shift(A, off));
  }
  return out;
}

// glide-aware pitch for reed/flute voices: consecutive legato notes become one voice with breakpoints
export function legato(notes, toMidi, song, { barOffset = 0, gap = 0.02 } = {}) {
  const phrases = []; let cur = null;
  for (const nt of notes) {
    const t0 = song.t(barOffset + nt.bar, nt.beat), t1 = song.t(barOffset + nt.bar, nt.beat + nt.dur);
    const m = toMidi(nt.d);
    const lastM = cur ? cur.pitch[cur.pitch.length - 1][1] : null;
    if (cur && m !== lastM && Math.abs(t0 - cur.end) < gap + 1e-3 && t0 - cur.start < 4 * song.beat) { cur.pitch.push([t0 - cur.start, m]); cur.end = t1; }
    else { cur = { start: t0, end: t1, pitch: [[0, m]] }; phrases.push(cur); }
  }
  return phrases;
}
