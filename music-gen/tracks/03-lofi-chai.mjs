// Lo-fi/chill: 90 BPM, Reels-first. Crisp swung boom-bap, FM keys with tape wobble, recorded CC0 tabla, sitar hook, vocal chops.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';

const ROOT = 60, SC = SCALES.major, PROG = [3, 2, 1, 0]; // C major: IVmaj7 iii7 ii7 Imaj7
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 6, sw: 4, drop2: 2, tail: 1 };

export default {
  id: 'lofi-chai-break', title: 'Chai Break', vibe: 'Lo-fi/chill', bpm: 90, key: 'C major', seed: 333, swing: 0.2,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the sitar hook over a 1-bar tabla/snare roll; the full beat lands at 2.7 s (was 5.3 s; the melody used to wait until 27 s); call-and-response switch (vocal chops vs tabla), second drop, tail; 37 s.',
  notes: 'Swung boom-bap with a punchy saturated kick, crisp snare + clap and bright hats; recorded CC0 tabla te/re/ke fills and answers; FM electric piano on IVmaj7-iii7-ii7-Imaj7 with 9ths through tape wow; vinyl bed; synthesized sitar hook; soft formant vocal chops.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g) => s.hit('tabla', K.tabla(st, { tune: -1 }), s.t(bar, b), { gain: g, pan: 0.25, jitter: 0.004 });
    s.addM('fx', I.vinyl(s.length + 2), 0, 1.5);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 2, hi: 9, start: 4, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: 'boombap', kickF0: 52, chopOct: 0, chopGain: 0.3,
      perc: (bar, i, lvl) => { T(bar, 1.5, i % 2 ? 're' : 'te', 1.0 * lvl); T(bar, 2.75, 'te', 0.7 * lvl); if (i % 2) T(bar, 3.25, 'ke', 0.9 * lvl); },
      roll: (bar, x) => { for (let k = 0; k < 8; k++) T(bar, 2 + k / 4, k % 2 ? 'te' : 're', 0.4 + 0.4 * x * k / 8); },
      fill: (bar) => { [3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke'][k], 0.4)); },
      answer: (bar) => { [2, 2.25, 2.5, 3, 3.25, 3.5].forEach((b, k) => T(bar, b, ['na', 'te', 're', 'dha', 'te', 'ke'][k], 0.45)); },
      chords: (bar, lvl) => {
        const c = chord(bar), v = [N(c, -2), N(c + 2, -1), N(c + 6, -1), N(c + 8, -1), N(c + 4, 0)];
        for (const [b, d] of [[0, 1.6], [1.75, 0.6], [2.5, 1.4]]) v.forEach((m, k) => s.addSt('keys', I.epiano(m, { dur: d * s.beat, v: 0.45 + 0.1 * r() }), s.t(bar, b) + k * 0.012, (k === 0 ? 0.4 : 0.32) * (0.7 + 0.3 * lvl)));
      },
      bass: (bar, lvl) => { const c = chord(bar); s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 1.4, drive: 1.2, rel: 0.08 }), s.t(bar, 0), { gain: 0.85 * lvl, vel: 0 }); s.hit('bass', I.subBass(N(c + 4, -2), { dur: s.beat * 0.9, drive: 1.2, rel: 0.08 }), s.t(bar, 2.5), { gain: 0.7 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => { for (const nt of notes) s.addM('lead', I.sitar(r() < 0.35 ? [[0, N(nt.d + 1, oct)], [0.06, N(nt.d, oct)]] : N(nt.d, oct), { dur: nt.dur * s.beat * 0.95 }), s.t(off + nt.bar, nt.beat), 0.6 * g, -0.15); },
    });
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.6, rate: 0.5 }); wobble(s.b('lead'), { depthMs: 1.0, rate: 0.5 });
    const m = reelsMix(90, {
      kick: { gain: 0.24 },
      drums: { gain: 0.9, rev: 0.08, hp: 120, comp: { thr: -20, ratio: 3, att: 0.003, rel: 0.1 } },
      tabla: { gain: 1.0, rev: 0.2, lp: 9000 },
      bass: { gain: 0.2, lp: 300, pump: 0.2 },
      keys: { gain: 1.6, rev: 0.25, lp: 5000, hp: 120, pump: 0.3 },
      lead: { gain: 0.9, rev: 0.3, dly: 0.18, hp: 250, lp: 7000 },
      fx: { gain: 0.6, rev: 0.15 },
    });
    const o = m.opts(s); o.pump = { depth: 0.6, recover: 0.25 };
    return mixdown(s, m.spec, o);
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 10000, 0.7, -1]],
};
