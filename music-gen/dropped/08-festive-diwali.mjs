// Devotional/festive: Diwali/garba at 120 BPM, Reels-first. Recorded CC0 dhol gallop, harmonium and bells; shehnai hook; vocal chops; four-on-the-floor.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.mixo, PROG = [0, 6, 3, 0]; // D Khamaj: I bVII IV I
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 2, drop: 8, sw: 4, drop2: 4, tail: 1 };

export default {
  id: 'festive-diwali-dhamaka', title: 'Diwali Dhamaka', vibe: 'Devotional/festive', bpm: 120, key: 'D Khamaj (mixolydian)', seed: 828,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the shehnai hook over a 2-bar dhol roll; drop at 4.0 s (was 16 s); call-and-response switch (vocal chops vs dhol), second drop with the hook an octave up, tail; 38 s.',
  notes: 'Garba-style galloping dhol (recorded CC0 dholak strokes) on a triplet grid, recorded harmonium chords on I-bVII-IV-I in raag Khamaj, recorded temple bell and ghanta, synthesized shehnai hook, manjira and formant vocal chops; four-on-the-floor kick, layered claps, pumping pad.',
  compose(s) {
    const r = s.r, st = (bar, k) => s.t(bar, k / 3), chord = (bar) => PROG[bar % 4];
    const B = (bar, k, v, g = 1) => s.hit('dhol', K.dhol('bass', { v }), st(bar, k), { gain: g, pan: -0.1 });
    const T = (bar, k, v, g = 0.5) => s.hit('dhol', K.dhol('tak', { v }), st(bar, k), { gain: g, pan: 0.2 });
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 9, start: 4, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: '4otf', kickF0: 50, chopOct: 1, chopGain: 0.4,
      perc: (bar, i, lvl) => {
        for (let h = 0; h < 2; h++) { const o = h * 6; B(bar, o, 1, lvl); B(bar, o + 4, 0.5, 0.7 * lvl); for (const [k, v] of [[2, 0.6], [3, 1], [5, 0.7]]) T(bar, o + k, v, 0.5 * lvl); }
        for (let b = 0; b < 4; b++) s.hit('bells', I.manjira({ open: b % 2 === 1 }), s.t(bar, b + 0.5), { gain: 0.35 * lvl, pan: -0.35 });
        if (i % 4 === 0) s.hit('bells', K.templeBell(), s.t(bar, 0), { gain: 0.3, pan: -0.2, vel: 0 });
        if (i % 2 === 1) s.hit('bells', K.ghanta({ len: 1.2 }), s.t(bar, 3.5), { gain: 0.35, pan: 0.3 });
      },
      roll: (bar, x) => { for (let k = 0; k < 12; k++) { T(bar, k, 0.5 + 0.5 * x, 0.35 + 0.3 * x); if (k % 3 === 0) B(bar, k, 0.7 + 0.3 * x, 0.6 + 0.3 * x); } },
      fill: (bar) => { for (let k = 6; k < 12; k++) (k % 2 ? T : B)(bar, k, 0.95, k % 2 ? 0.6 : 0.9); },
      answer: (bar) => { [6, 7, 8, 9, 10, 11].forEach((k) => (k % 3 === 0 ? B : T)(bar, k, 1, k % 3 === 0 ? 1 : 0.65)); B(bar, 0, 0.9); },
      chords: (bar, lvl) => {
        const c = chord(bar);
        for (const [b, d] of [[0, 1.5], [1.5, 1], [2.5, 1.5]]) for (const k of [0, 2, 4]) s.addM('harm', S.harmonium(N(c + k, -1), { dur: d * s.beat - 0.06 }), s.t(bar, b), 0.25 * (0.7 + 0.3 * lvl), -0.1);
        for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut: 1200 + 1300 * lvl }), s.t(bar, 0), 0.35);
      },
      bass: (bar, lvl) => { for (let b = 0; b < 4; b++) s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 0.4, rel: 0.03 }), s.t(bar, b + 0.5), { gain: 0.85 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => { for (const ph of legato(notes, (d) => N(d, oct), s, { barOffset: off })) s.addM('lead', I.shehnai(ph.pitch, { dur: ph.end - ph.start - 0.02 }), ph.start, 0.55 * g, 0.05); },
    });
  },
  mix(s) {
    const m = reelsMix(120, {
      kick: { gain: 0.16 },
      dhol: { gain: 1.0, rev: 0.12, eq: [['ls', 140, 0.7, -2]], comp: { thr: -16, ratio: 3, att: 0.003, rel: 0.1 } },
      bells: { gain: 0.8, rev: 0.3, hp: 1500 },
      music: { gain: 0.55, rev: 0.3, hp: 150, pump: 0.65 },
      harm: { gain: 0.6, rev: 0.25, hp: 150, pump: 0.35 },
      lead: { gain: 0.42, rev: 0.3, dly: 0.15, hp: 300 },
    });
    return mixdown(s, m.spec, m.opts(s));
  },
};
