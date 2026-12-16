// Bollywood dance-pop: 108 BPM, Reels-first. Recorded CC0 tabla, bansuri hook, electric piano, sitar, vocal chops.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major, PROG = [0, 4, 5, 3]; // D major: I V vi IV
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 8, sw: 4, drop2: 2, tail: 1 };

export default {
  id: 'bollywood-tabla-romance', title: 'Tabla Romance', vibe: 'Bollywood/Punjabi pop', bpm: 108, key: 'D major', seed: 222,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the hook over a 1-bar tabla roll; drop at 2.2 s (was 17.8 s); call-and-response switch (vocal chops vs tabla), second drop, tail; a fill or riser every 4 bars; four-on-the-floor kick with pumping keys; 36 s.',
  notes: 'Recorded CC0 tabla (keherwa, tirakita fills, tuned to Sa = D), synthesized bansuri hook and sitar answers, FM electric piano on I-V-vi-IV, formant vocal chops answered by the tabla, four-on-the-floor punch kick, layered claps, 808.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g = 1) => s.hit('tabla', K.tabla(st, { tune: 1 }), s.t(bar, b), { gain: g, pan: 0.12, jitter: 0.004 });
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 9, start: 4, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: '4otf', kickF0: 45, chopOct: 1, chopGain: 0.4,
      perc: (bar, i, lvl) => {
        T(bar, 0, 'dha', lvl); T(bar, 0.5, 'ghe', 0.7 * lvl); T(bar, 1, 'na', 0.8 * lvl); T(bar, 1.5, 'te', 0.7 * lvl);
        T(bar, 2, 'na', 0.8 * lvl); T(bar, 2.5, 'ke', 0.8 * lvl); T(bar, 3, 'dhin', 0.9 * lvl); T(bar, 3.5, 'na', 0.8 * lvl);
        if (i % 8 === 7) s.addM('lead', I.sitar([[0, N(4)], [0.12, N(5)], [0.4, N(4)]], { dur: s.beat * 1.5 }), s.t(bar, 2.5), 0.4, -0.3);
      },
      roll: (bar, x) => { for (let k = 0; k < 16; k++) T(bar, k / 4, k % 4 === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.55 + 0.45 * (x * k / 16 + 0.3)); },
      fill: (bar) => { [2, 2.25, 2.5, 2.75, 3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke'][k % 4], 0.85)); },
      answer: (bar) => { [2, 2.25, 2.5, 3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'dhin', 'te', 'na', 'ke'][k], 1)); },
      chords: (bar, lvl) => {
        const c = chord(bar);
        for (const [b, d] of [[0, 1.5], [1.5, 1], [2.5, 1.5]]) for (const k of [0, 2, 4]) s.addSt('keys', I.epiano(N(c + k, k === 0 ? -1 : 0) - (k === 4 ? 12 : 0), { dur: d * s.beat, v: 0.6 }), s.t(bar, b), 0.45);
        for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut: 1000 + 1500 * lvl }), s.t(bar, 0), 0.35);
      },
      bass: (bar, lvl) => { const c = N(chord(bar), -2); s.hit('bass', I.bass808(c, { dur: s.beat * 1.4 }), s.t(bar, 0), { gain: 0.85 * lvl, vel: 0 }); s.hit('bass', I.bass808(c, { dur: s.beat * 1.3 }), s.t(bar, 2.5), { gain: 0.75 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => { for (const ph of legato(notes, (d) => N(d, 1 + oct), s, { barOffset: off })) s.addM('lead2', I.bansuri(ph.pitch, { dur: ph.end - ph.start, glide: 0.07 }), ph.start, 0.7 * g, 0.05); },
    });
  },
  mix(s) {
    const m = reelsMix(108, {
      tabla: { gain: 1.0, rev: 0.15, comp: { thr: -18, ratio: 2.5, att: 0.003, rel: 0.1 } },
      keys: { gain: 0.7, rev: 0.25, hp: 150, pump: 0.4 },
      music: { gain: 0.55, rev: 0.35, hp: 150, pump: 0.6 },
      lead: { gain: 1.0, rev: 0.3, dly: 0.15, hp: 200 },
      lead2: { gain: 0.45, rev: 0.35, dly: 0.2, hp: 300 },
    });
    return mixdown(s, m.spec, m.opts(s));
  },
};
