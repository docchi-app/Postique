// Lo-fi/chill: 94 BPM, Reels-first. Recorded CC0 tabla + recorded harmonium with tape wobble, crisp boom-bap, sitar hook, vocal chops.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';

const ROOT = 61, SC = SCALES.dorian, PROG = [0, 3, 6, 4]; // C# Kafi: i7 IV7 bVII v (the recorded dayan's own Sa)
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 6, sw: 4, drop2: 2, tail: 1 };

export default {
  id: 'lofi-rooftop-tabla', title: 'Rooftop Tabla', vibe: 'Lo-fi/chill', bpm: 94, key: 'C# dorian (Kafi)', seed: 1020, swing: 0.16,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the sitar hook over a 1-bar tabla roll; full beat at 2.6 s (the melody used to wait until 20 s); call-and-response switch (vocal chops vs tabla), second drop, tail; 36 s.',
  notes: 'Recorded CC0 tabla keherwa with tirakita fills (Sa = C#) under a crisp swung kick/snare/clap; recorded harmonium 7th chords low-passed with tape wobble; vinyl bed; sub bass; synthesized sitar hook; soft formant vocal chops answered by the tabla.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g) => s.hit('tabla', K.tabla(st), s.t(bar, b), { gain: g, pan: 0.15, jitter: 0.005, vel: 0.2 });
    s.addM('fx', I.vinyl(s.length + 2, { seed: 10 }), 0, 3);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 2, hi: 9, start: 4, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: 'boombap', kickF0: 52, chopOct: 0, chopGain: 0.3,
      perc: (bar, i, lvl) => {
        const g = 0.6 * lvl;
        T(bar, 0, 'dha', g); T(bar, 0.75, 'te', g * 0.5); T(bar, 1, 'na', g * 0.6); T(bar, 2, 'dhin', g * 0.8); T(bar, 2.5, 'ke', g * 0.6); T(bar, 3, 'na', g * 0.6);
        if (i % 2) [3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, k === 1 ? 're' : 'te', g * 0.55));
      },
      roll: (bar, x) => { for (let k = 0; k < 16; k++) T(bar, k / 4, k % 4 === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.35 + 0.35 * x * k / 16); },
      fill: (bar) => { [3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke'][k], 0.7)); },
      answer: (bar) => { [2, 2.25, 2.5, 2.75, 3, 3.5].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke', 'dhin', 'na'][k], 0.8)); },
      chords: (bar, lvl) => { const c = chord(bar); for (const [b, d] of [[0, 1.5], [1.75, 0.7], [2.5, 1.4]]) for (const k of [0, 2, 4, 6]) s.addM('keys', S.harmonium(N(c + k, -1), { dur: d * s.beat - 0.05, att: 0.08 }), s.t(bar, b), 0.42 * (k === 0 ? 1 : 0.8) * (0.7 + 0.3 * lvl), (k - 3) * 0.15); },
      bass: (bar, lvl) => { const c = chord(bar); s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 1.5, drive: 1.2, rel: 0.08 }), s.t(bar, 0), { gain: 0.85 * lvl, vel: 0 }); s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 0.9, drive: 1.2, rel: 0.08 }), s.t(bar, 2.5), { gain: 0.7 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => { for (const nt of notes) s.addM('lead', I.sitar(r() < 0.35 ? [[0, N(nt.d + 1, oct)], [0.06, N(nt.d, oct)]] : N(nt.d, oct), { dur: nt.dur * s.beat * 0.95, v: 0.9 }), s.t(off + nt.bar, nt.beat), 0.6 * g, -0.15); },
    });
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.6, rate: 0.5 }); wobble(s.b('lead'), { depthMs: 1.0, rate: 0.5 });
    const m = reelsMix(94, {
      kick: { gain: 0.24 },
      drums: { gain: 0.9, rev: 0.08, hp: 120, comp: { thr: -20, ratio: 3, att: 0.003, rel: 0.1 } },
      tabla: { gain: 0.8, rev: 0.2, lp: 9000 },
      bass: { gain: 0.2, lp: 300, pump: 0.2 },
      keys: { gain: 0.45, rev: 0.25, lp: 3200, hp: 150, pump: 0.3 },
      lead: { gain: 0.9, rev: 0.3, dly: 0.18, hp: 250, lp: 7000 },
      fx: { gain: 0.6 },
    });
    const o = m.opts(s); o.pump = { depth: 0.6, recover: 0.25 };
    return mixdown(s, m.spec, o);
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 10000, 0.7, -1]],
};
