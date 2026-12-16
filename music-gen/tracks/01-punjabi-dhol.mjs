// Bollywood/Punjabi pop: 124 BPM bhangra, Reels-first. Recorded CC0 dhol strokes, tumbi riff, supersaw hook, vocal chops.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 57, SC = SCALES.minor, PROG = [0, 6, 5, 6]; // A minor: i VII VI VII
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 2, drop: 8, sw: 4, drop2: 4, tail: 1 };

export default {
  id: 'punjabi-dhol-bounce', title: 'Dhol Bounce', vibe: 'Bollywood/Punjabi pop', bpm: 124, key: 'A minor', seed: 121,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the hook over a 2-bar dhol roll; drop at 3.9 s (was 15.5 s); call-and-response switch (vocal chops vs dhol), second drop, 1-bar tail; a fill or riser every 4 bars; 37 s.',
  notes: 'Recorded CC0 dholak strokes pitched into a dhol (bhangra chaal on a triplet grid), synthesized tumbi riff and supersaw hook, formant vocal chops answered by the dhol, four-on-the-floor kick, pumping pads, tuned 808.',
  compose(s) {
    const r = s.r, st = (bar, k) => s.t(bar, k / 3), chord = (bar) => PROG[bar % 4];
    const riff = []; let d = 7;
    [[0, 2, 3, 5, 6, 8, 9, 11], [0, 3, 5, 6, 8, 9, 11]].forEach((pos, b) => pos.forEach((p, k) => {
      d = k === 0 ? (b ? 9 : 7) : Math.max(4, Math.min(11, d + [-1, 1, -2, 2, 0, -1, 1][Math.floor(r() * 7)]));
      if (b === 1 && k === pos.length - 1) d = 6;
      riff.push({ b, p, d, acc: p % 3 === 0 });
    }));
    const tumbi = (bar, g) => { for (const x of riff) if (x.b === bar % 2) s.hit('lead', I.tumbi(N(x.d, 1), { dur: 0.14 }), st(bar, x.p), { gain: g * (x.acc ? 1 : 0.7), pan: 0.15, jitter: 0.002 }); };
    const B = (bar, k, v, g = 1) => s.hit('dhol', K.dhol('bass', { v }), st(bar, k), { gain: g, pan: -0.1 });
    const T = (bar, k, v, g = 0.6) => s.hit('dhol', K.dhol('tak', { v }), st(bar, k), { gain: g, pan: 0.18 });
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 5, hi: 12, start: 7, end: 7 });
    arrangeReels(s, {
      N, chord, hook, kick: 'bhangra', chopOct: 0, chopGain: 0.45,
      perc: (bar, i, lvl) => {
        for (const [k, v] of [[0, 1], [5, 0.7], [6, 0.9], [11, 0.55]]) B(bar, k, v, lvl);
        for (const [k, v] of [[2, 0.55], [3, 1], [5, 0.6], [8, 0.55], [9, 1], [11, 0.65]]) T(bar, k, v, 0.6 * lvl);
        tumbi(bar, 0.3 * lvl);
      },
      roll: (bar, x) => { for (let k = 0; k < 12; k++) { T(bar, k, 0.5 + 0.5 * x, 0.45 + 0.3 * x); if (k % 3 === 0) B(bar, k, 0.7 + 0.3 * x, 0.8); } tumbi(bar, 0.45); },
      fill: (bar) => { for (let k = 6; k < 12; k++) (k % 2 ? T : B)(bar, k, 0.95, k % 2 ? 0.7 : 0.9); },
      answer: (bar) => { [6, 7, 8, 9, 10, 11].forEach((k) => (k % 3 === 0 ? B : T)(bar, k, 1, k % 3 === 0 ? 1 : 0.75)); B(bar, 0, 0.9); },
      chords: (bar, lvl) => { for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k, -1), { dur: s.barLen * 0.95, cut: 900 + 1800 * lvl }), s.t(bar, 0), 0.42); },
      bass: (bar, lvl) => {
        const b0 = N(chord(bar), -2);
        s.hit('bass', I.bass808(b0, { dur: s.beat * 0.9 }), s.t(bar, 0), { gain: 0.85 * lvl, vel: 0 });
        s.hit('bass', I.bass808(b0, { dur: s.beat * 0.4 }), st(bar, 5), { gain: 0.6 * lvl, vel: 0 });
        s.hit('bass', I.bass808(b0, { dur: s.beat * 0.9 }), s.t(bar, 2), { gain: 0.8 * lvl, vel: 0 });
        s.hit('bass', I.bass808([[0, b0], [s.beat * 0.2, N(chord(bar + 1), -2)]], { dur: s.beat * 0.6 }), st(bar, 11), { gain: 0.6 * lvl, vel: 0 });
      },
      lead: (notes, off, oct, g) => { for (const nt of notes) s.addSt('lead2', I.supersaw(N(nt.d, oct), { dur: nt.dur * s.beat * 0.9, voices: 3, detune: 0.12, cut: 3200, cutEnv: 3000, cutDecay: 0.15, att: 0.005, rel: 0.1, seed: 11 }), s.t(off + nt.bar, nt.beat), 0.6 * g); },
    });
  },
  mix(s) {
    const m = reelsMix(124, {
      dhol: { gain: 1.15, rev: 0.12, comp: { thr: -16, ratio: 3, att: 0.003, rel: 0.1 } },
      music: { gain: 0.65, rev: 0.3, pump: 0.65, hp: 200 },
      lead: { gain: 0.85, rev: 0.2, dly: 0.12, hp: 300 },
      lead2: { gain: 1.1, rev: 0.25, dly: 0.2, hp: 250, pump: 0.3 },
    });
    return mixdown(s, m.spec, m.opts(s));
  },
};
