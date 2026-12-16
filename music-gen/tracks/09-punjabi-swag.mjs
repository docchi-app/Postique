// Bollywood/Punjabi pop: 104 BPM Punjabi hip-hop, Reels-first. Recorded CC0 dhol, tumbi riff, bansuri hook, 808 slides, vocal chops.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 52, SC = SCALES.minor, PROG = [0, 5, 3, 4]; // E minor: i VI iv v
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 8, sw: 4, drop2: 2, tail: 1 };

export default {
  id: 'punjabi-desi-swag', title: 'Desi Swag', vibe: 'Bollywood/Punjabi pop', bpm: 104, key: 'E minor', seed: 929,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the tumbi hook over a 1-bar dhol roll; drop at 2.3 s (was 13.8 s); call-and-response switch, second drop, tail; fills and risers every 4 bars; 37 s.',
  notes: 'Punjabi hip-hop: hard 808 slides, layered clap/snare backbeat, recorded CC0 dholak strokes as dhol on a 16th grid, synthesized tumbi riff and bansuri (algoza-style) hook, formant vocal chops answered by the dhol.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const riff = []; let d = 7;
    [[0, 2, 3, 6, 8, 10, 11, 14], [0, 3, 4, 6, 8, 11, 12, 14]].forEach((pos, b) => pos.forEach((p, k) => {
      d = k === 0 ? 7 : Math.max(3, Math.min(11, d + [-1, 1, -2, 2, 0, -1, 1, 3][Math.floor(r() * 8)]));
      if (b === 1 && k === pos.length - 1) d = 4;
      riff.push({ b, p, d });
    }));
    const tumbi = (bar, g) => { for (const x of riff) if (x.b === bar % 2) s.hit('lead', I.tumbi(N(x.d, 1), { dur: 0.12 }), s.t(bar, x.p / 4), { gain: g * (x.p % 4 === 0 ? 1 : 0.75), pan: 0.15, jitter: 0.002 }); };
    const B = (bar, b, v, g = 1) => s.hit('dhol', K.dhol('bass', { v }), s.t(bar, b), { gain: g, pan: -0.1 });
    const T = (bar, b, v, g = 0.6) => s.hit('dhol', K.dhol('tak', { v }), s.t(bar, b), { gain: g, pan: 0.2 });
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 2, hi: 10, start: 7, end: 7 });
    arrangeReels(s, {
      N, chord, hook, kick: 'hiphop', kickF0: 46, chopOct: 1, chopGain: 0.45,
      perc: (bar, i, lvl) => {
        for (const [b, v] of [[0, 1], [0.75, 0.7], [2, 0.9], [2.75, 0.7]]) B(bar, b, v, lvl);
        for (const [b, v] of [[0.5, 0.6], [1.5, 1], [2.25, 0.5], [3.5, 1], [3.75, 0.6]]) T(bar, b, v, 0.6 * lvl);
        tumbi(bar, 0.32 * lvl);
      },
      roll: (bar, x) => { for (let k = 0; k < 16; k++) { T(bar, k / 4, 0.5 + 0.5 * x * k / 16 + 0.2, 0.55); if (k % 4 === 0) B(bar, k / 4, 0.9); } tumbi(bar, 0.5); },
      fill: (bar) => { [3, 3.25, 3.5, 3.75].forEach((b, k) => (k % 2 ? T : B)(bar, b, 1, k % 2 ? 0.75 : 1)); },
      answer: (bar) => { [2, 2.25, 2.5, 2.75, 3, 3.5, 3.75].forEach((b, k) => (k % 3 === 0 ? B : T)(bar, b, 1, k % 3 === 0 ? 1 : 0.75)); },
      chords: (bar, lvl) => { for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k), { dur: s.barLen, cut: 900 + 1500 * lvl }), s.t(bar, 0), 0.4); },
      bass: (bar, lvl) => {
        const b0 = N(chord(bar), -1), nx = N(chord(bar + 1), -1);
        s.hit('bass', I.bass808(b0, { dur: s.beat * 1.6 }), s.t(bar, 0), { gain: 0.85 * lvl, vel: 0 });
        s.hit('bass', I.bass808([[0, b0], [s.beat * 0.6, nx]], { dur: s.beat * 1.3, glide: 0.09 }), s.t(bar, 2.5), { gain: 0.8 * lvl, vel: 0 });
      },
      lead: (notes, off, oct, g) => { for (const ph of legato(notes, (d) => N(d, 2 + oct), s, { barOffset: off })) s.addM('lead2', I.bansuri(ph.pitch, { dur: ph.end - ph.start, glide: 0.06 }), ph.start, 0.7 * g, -0.05); },
    });
  },
  mix(s) {
    const m = reelsMix(104, {
      kick: { gain: 0.24 },
      drums: { gain: 0.65, rev: 0.1, hp: 150 },
      dhol: { gain: 1.2, rev: 0.12, comp: { thr: -16, ratio: 3, att: 0.003, rel: 0.1 } },
      music: { gain: 0.6, rev: 0.3, hp: 200, pump: 0.6 },
      lead: { gain: 0.9, rev: 0.2, dly: 0.12, hp: 300 },
      lead2: { gain: 0.4, rev: 0.3, dly: 0.2, hp: 300 },
    });
    return mixdown(s, m.spec, m.opts(s));
  },
};
