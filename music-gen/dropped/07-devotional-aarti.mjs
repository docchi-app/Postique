// Devotional/festive: aarti at 104 BPM, Reels-first. Recorded CC0 ghanta, temple bell, harmonium and tabla; manjira; vocal chops; four-on-the-floor drop.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major, PROG = [0, 3, 0, 4]; // D Bilawal: I IV I V
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 8, sw: 4, drop2: 2, tail: 1 };

export default {
  id: 'devotional-aarti-bells', title: 'Aarti Bells', vibe: 'Devotional/festive', bpm: 104, key: 'D major (Bilawal)', seed: 727,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the harmonium hook with ringing ghanta over a 1-bar tabla roll; drop at 2.3 s (was 18.5 s); call-and-response switch (vocal chops vs tabla), second drop with a shehnai double, tail; 37 s.',
  notes: 'Recorded CC0 ghanta rung on 8ths and a temple bell on phrase starts, recorded harmonium chords and an original rule-made bhajan hook over I-IV-I-V, recorded tabla tuned to Sa = D; synthesized manjira, shehnai double and formant vocal chops; four-on-the-floor punch kick with layered taali claps.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g = 1) => s.hit('tabla', K.tabla(st, { tune: 1 }), s.t(bar, b), { gain: g, pan: 0.12, jitter: 0.004 });
    const ring = (bar, g) => { for (let k = 0; k < 8; k++) s.hit('bells', K.ghanta({ len: 0.45 }), s.t(bar, k / 2), { gain: g * (k % 2 ? 0.55 : 1), pan: 0.35, jitter: 0.006, vel: 0.35 }); };
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 8, start: 2, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: '4otf', kickF0: 45, chopOct: 1, chopGain: 0.4,
      perc: (bar, i, lvl) => {
        T(bar, 0, 'dha', lvl); T(bar, 0.5, 'ghe', 0.7 * lvl); T(bar, 1, 'na', 0.8 * lvl); T(bar, 1.5, 'te', 0.7 * lvl);
        T(bar, 2, 'dha', 0.9 * lvl); T(bar, 2.5, 'ke', 0.8 * lvl); T(bar, 3, 'dhin', 0.9 * lvl); T(bar, 3.5, 'na', 0.8 * lvl);
        for (let b = 0; b < 4; b++) { s.hit('bells', I.manjira({ open: true }), s.t(bar, b + 0.5), { gain: 0.3 * lvl, pan: -0.35 }); }
        ring(bar, 0.2 * lvl);
        if (i % 4 === 0) s.hit('bells', K.templeBell(), s.t(bar, 0), { gain: 0.35, pan: -0.25, vel: 0 });
      },
      roll: (bar, x) => { for (let k = 0; k < 16; k++) T(bar, k / 4, k % 4 === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.55 + 0.45 * x * k / 16); ring(bar, 0.4); s.hit('bells', K.templeBell(), s.t(bar, 0), { gain: 0.4, pan: -0.25, vel: 0 }); },
      fill: (bar) => { [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke'][k % 4], 0.85)); },
      answer: (bar) => { [2, 2.25, 2.5, 3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'dhin', 'te', 'na', 'ke'][k], 1)); },
      chords: (bar, lvl) => { const c = chord(bar); for (const [b, d] of [[0, 1.5], [1.5, 1], [2.5, 1.5]]) for (const k of [0, 2, 4]) s.addM('harm', S.harmonium(N(c + k, -1), { dur: d * s.beat - 0.05 }), s.t(bar, b), 0.3 * (0.7 + 0.3 * lvl), -0.1); },
      bass: (bar, lvl) => { const c = chord(bar); s.hit('bass', I.bass808(N(c, -2), { dur: s.beat * 1.6 }), s.t(bar, 0), { gain: 0.8 * lvl, vel: 0 }); s.hit('bass', I.bass808(N(c + 4, -3), { dur: s.beat * 1.4 }), s.t(bar, 2), { gain: 0.7 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => {
        for (const nt of notes) s.addM('lead', S.harmonium(N(nt.d, oct), { dur: nt.dur * s.beat - 0.04, att: 0.03 }), s.t(off + nt.bar, nt.beat), 0.5 * g, 0.1);
        if (oct) for (const ph of legato(notes, (d) => N(d, 1), s, { barOffset: off })) s.addM('lead2', I.shehnai(ph.pitch, { dur: ph.end - ph.start - 0.03 }), ph.start, 0.35 * g, -0.1);
      },
    });
  },
  mix(s) {
    const m = reelsMix(104, {
      tabla: { gain: 1.0, rev: 0.18, comp: { thr: -18, ratio: 2.5, att: 0.003, rel: 0.1 } },
      bells: { gain: 0.75, rev: 0.3, hp: 900 },
      harm: { gain: 0.55, rev: 0.3, hp: 150, pump: 0.4 },
      lead: { gain: 0.6, rev: 0.3, hp: 200 },
      lead2: { gain: 0.45, rev: 0.4, dly: 0.15, hp: 400 },
    });
    return mixdown(s, m.spec, m.opts(s));
  },
};
