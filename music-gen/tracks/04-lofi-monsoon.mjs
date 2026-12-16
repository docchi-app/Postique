// Lo-fi/chill: 92 BPM, Reels-first. Rain bed, crisp swung beat, recorded CC0 tabla, Kafi keys with tape wobble, bansuri hook, vocal chops.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { arrangeReels, reelsSections, reelsMix } from '../lib/reels.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';

const ROOT = 62, SC = SCALES.dorian, PROG = [0, 3, 6, 4]; // D Kafi: i9 IV9 bVII v
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const BARS = { build: 1, drop: 6, sw: 4, drop2: 2, tail: 1 };

export default {
  id: 'lofi-monsoon-window', title: 'Monsoon Window', vibe: 'Lo-fi/chill', bpm: 92, key: 'D dorian (Kafi)', seed: 444, swing: 0.18,
  sections: reelsSections(BARS),
  changes: 'Round 3: Reels-first. Starts on the bansuri hook over a 1-bar tabla roll; full beat at 2.6 s (the melody used to wait until 21 s); call-and-response switch (vocal chops vs tabla), second drop, tail; 37 s.',
  notes: 'Rain bed, swung punchy kick with crisp snare + clap and shaker, recorded CC0 tabla na/te/ghe, FM keys on i9-IV9-bVII-v in raag Kafi with tape wobble, warm pad, sub bass, synthesized bansuri hook with meend, soft formant vocal chops.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g) => s.hit('tabla', K.tabla(st, { tune: 1 }), s.t(bar, b), { gain: g, pan: 0.25, jitter: 0.004 });
    s.addM('fx', I.rain(s.length + 2), 0, 1);
    const hook = melody(r, { chords: chord, cells: CELLS.long, lo: 0, hi: 8, start: 4, end: 0 });
    arrangeReels(s, {
      N, chord, hook, kick: 'boombap', kickF0: 52, chopOct: 0, chopGain: 0.3,
      perc: (bar, i, lvl) => {
        T(bar, 1.75, 'na', 0.5 * lvl); T(bar, 3.75, 'te', 0.35 * lvl); if (i % 2) T(bar, 3.5, 'ghe_long', 0.5 * lvl);
        for (let k = 0; k < 8; k++) s.hit('drums', I.shaker({ decay: 0.05 }), s.t(bar, k / 2 + 0.25), { gain: 0.12 * lvl, pan: 0.35, vel: 0.4 });
      },
      roll: (bar, x) => { for (let k = 0; k < 8; k++) T(bar, 2 + k / 4, k % 2 ? 'te' : 'na', 0.4 + 0.4 * x * k / 8); },
      fill: (bar) => { [3, 3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, ['dha', 'te', 're', 'ke'][k], 0.7)); },
      answer: (bar) => { [2, 2.5, 2.75, 3, 3.5].forEach((b, k) => T(bar, b, ['dha', 'te', 'na', 'ghe', 'na'][k], 0.8)); },
      chords: (bar, lvl) => {
        const c = chord(bar), vo = [N(c, -2) + 12, N(c + 2, -1), N(c + 4, -1), N(c + 6, -1), N(c + 8, -1)];
        for (const [b, d] of [[0, 1.4], [1.5, 1], [2.75, 1.2]]) vo.forEach((m, k) => s.addSt('keys', I.epiano(m, { dur: d * s.beat, v: 0.4 + 0.1 * r() }), s.t(bar, b) + k * 0.018, 0.3 * (0.7 + 0.3 * lvl)));
        for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut: 1100 }), s.t(bar, 0), 0.22);
      },
      bass: (bar, lvl) => { const c = chord(bar); s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 2.2, drive: 1.2, rel: 0.1 }), s.t(bar, 0), { gain: 0.8 * lvl, vel: 0 }); s.hit('bass', I.subBass(N(c + 4, -3), { dur: s.beat, drive: 1.2, rel: 0.1 }), s.t(bar, 2.5), { gain: 0.6 * lvl, vel: 0 }); },
      lead: (notes, off, oct, g) => { for (const ph of legato(notes, (d) => N(d, 1 + oct), s, { barOffset: off })) s.addM('lead', I.bansuri(ph.pitch, { dur: ph.end - ph.start }), ph.start, 0.7 * g, 0.1); },
    });
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.8, rate: 0.4 });
    const m = reelsMix(92, {
      kick: { gain: 0.24 },
      drums: { gain: 0.9, rev: 0.1, hp: 120, comp: { thr: -20, ratio: 3, att: 0.003, rel: 0.1 } },
      tabla: { gain: 0.6, rev: 0.25, lp: 9000 },
      bass: { gain: 0.2, lp: 280, pump: 0.2 },
      keys: { gain: 1.6, rev: 0.3, lp: 4500, hp: 120, pump: 0.3 },
      music: { gain: 0.6, rev: 0.4, hp: 200, pump: 0.4 },
      lead: { gain: 0.38, rev: 0.4, dly: 0.2, hp: 300 },
      fx: { gain: 0.07, hp: 300 },
    });
    const o = m.opts(s); o.pump = { depth: 0.6, recover: 0.25 };
    return mixdown(s, m.spec, o);
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 10000, 0.7, -1]],
};
