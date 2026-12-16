// Devotional/festive: kirtan-dance at 112 BPM, Reels-first. Recorded CC0 harmonium, tabla and bells; kartal; bansuri hook; vocal chops; four-on-the-floor.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major, PROG = [0, 3, 4, 0]; // D major: I IV V I
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 8, sw: 4, drop2: 4, tail: 1 };

export default {
  id: 'festive-kirtan-rush', title: 'Kirtan Rush', vibe: 'Devotional/festive', bpm: 112, key: 'D major', seed: 1121,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the bansuri hook over a 1-bar tabla roll; drop at 2.1 s (was 17.1 s); call-and-response switch (vocal chops vs tabla), second drop with the hook an octave up, tail; 39 s.',
  notes: 'Recorded CC0 harmonium pumping off-beat chords (kirtan style) over I-IV-V-I, recorded tabla (dha dhin dhin dha) tuned to D, recorded ghanta and bell, synthesized kartal on 8ths, bansuri hook and formant vocal chops; four-on-the-floor kick and layered claps.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g) => s.hit('tabla', K.tabla(st, { tune: 1 }), s.t(bar, b), { gain: g, pan: 0.12, jitter: 0.004 });
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 9, start: 4, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: '4otf', kickF0: 46, chopOct: 1, chopGain: 0.4,
      perc: (bar, i, lvl) => {
        T(bar, 0, 'dha', lvl); T(bar, 0.5, 'ghe', 0.6 * lvl); T(bar, 1, 'dhin', 0.85 * lvl); T(bar, 1.5, 'te', 0.6 * lvl);
        T(bar, 2, 'dhin', 0.85 * lvl); T(bar, 2.5, 'ke', 0.7 * lvl); T(bar, 3, 'dha', 0.9 * lvl); T(bar, 3.5, 'na', 0.7 * lvl);
        for (let k = 0; k < 8; k++) s.hit('bells', I.manjira({ open: k % 2 === 1 }), s.t(bar, k / 2), { gain: 0.4 * lvl * (k % 2 ? 0.8 : 0.5), pan: -0.35 });
        if (i % 4 === 0) s.hit('bells', K.templeBell({ which: 'bell01' }), s.t(bar, 0), { gain: 0.25, pan: -0.2, vel: 0 });
        for (let k = 0; k < 4; k++) s.hit('bells', K.ghanta({ len: 0.4 }), s.t(bar, k + 0.5), { gain: 0.25 * lvl, pan: 0.35, vel: 0.3 });
      },
      roll: (bar, x) => { for (let k = 0; k < 16; k++) T(bar, k / 4, k % 4 === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.5 + 0.45 * x * k / 16); },
      fill: (bar) => { [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke'][k % 4], 0.85)); },
      answer: (bar) => { [2, 2.25, 2.5, 3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'dhin', 'te', 'na', 'ke'][k], 1)); },
      chords: (bar, lvl) => { const c = chord(bar); for (const [b, d] of [[0, 0.45], [0.5, 0.45], [1.5, 0.45], [2, 0.45], [2.5, 0.45], [3.5, 0.45]]) for (const k of [0, 2, 4]) s.addM('harm', S.harmonium(N(c + k, -1), { dur: d * s.beat, att: 0.02, rel: 0.06 }), s.t(bar, b), 0.38 * (0.7 + 0.3 * lvl), -0.1); },
      bass: (bar, lvl) => { for (let b = 0; b < 4; b++) s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 0.4, rel: 0.03 }), s.t(bar, b + 0.5), { gain: 0.85 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => { for (const ph of legato(notes, (d) => N(d, 1 + oct), s, { barOffset: off })) s.addM('lead', I.bansuri(ph.pitch, { dur: ph.end - ph.start, glide: 0.07 }), ph.start, 0.7 * g, 0.05); },
    });
  },
  mix(s) {
    const m = reelsMix(112, {
      kick: { gain: 0.18 },
      tabla: { gain: 1.0, rev: 0.15, comp: { thr: -18, ratio: 2.5, att: 0.003, rel: 0.1 } },
      bells: { gain: 0.7, rev: 0.3, hp: 900 },
      harm: { gain: 0.55, rev: 0.25, hp: 150, pump: 0.4 },
      lead: { gain: 0.45, rev: 0.3, dly: 0.2, hp: 300 },
    });
    return mixdown(s, m.spec, m.opts(s));
  },
};
