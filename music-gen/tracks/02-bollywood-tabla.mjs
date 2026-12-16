// Bollywood romantic pop: tabla keherwa + bansuri hook + sitar + electric piano + 808.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major; // D major (Sa = D)
const PROG = [0, 4, 5, 3]; // I V vi IV
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const SA = 293.66;

export default {
  id: 'bollywood-tabla-romance', title: 'Tabla Romance', vibe: 'Bollywood/Punjabi pop', bpm: 92, key: 'D major', seed: 202,
  sections: [
    { name: 'intro', bars: 4, energy: 0.3 }, { name: 'verse', bars: 4, energy: 0.55 }, { name: 'build', bars: 2, energy: 0.7 },
    { name: 'drop', bars: 8, energy: 1 }, { name: 'outro', bars: 4, energy: 0.45 },
  ],
  notes: 'Synthesized tabla (dayan tuned to Sa with harmonic partials, bayan with gamak glide) playing keherwa (dha ge na ti na ka dhi na), tanpura drone, sitar with a moving jawari formant and meend, FM electric piano on I-V-vi-IV, and a bansuri hook from the melody rules. 808 kick/bass and clap enter at the drop.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const dayan = (st, v = 1) => I.tablaDayan(SA, { stroke: st, v });
    const bayan = (o = {}) => I.tablaBayan({ f0: 98, ...o });
    const keherwa = (bar, g = 1, fill = false) => {
      const T = (b, sig, gg = 1, pan = 0.15) => s.hit('drums', sig, s.t(bar, b), { gain: g * gg, pan, jitter: 0.004 });
      T(0, dayan('na')); T(0, bayan({ v: 1 }), 0.9, -0.1);
      T(0.5, bayan({ v: 0.6 }), 0.8, -0.1);
      T(1, dayan('na', 0.8)); T(1.5, dayan('ti', 0.7));
      T(2, dayan('na', 0.8)); T(2.5, bayan({ open: false }), 0.7, -0.1);
      T(3, dayan('tin')); T(3, bayan({ v: 0.8, glide: 0.5 }), 0.8, -0.1);
      if (fill) { [3.25, 3.5, 3.75].forEach((b, k) => T(b, dayan(k === 1 ? 'tin' : 'ti', 0.7))); }
      else T(3.5, dayan('na', 0.8));
    };
    // tanpura drone: Pa Sa Sa Sa' cycle
    const tanpuraBars = (bar) => { [[N(4, -1), 0], [N(0), 1], [N(0), 2], [N(0, -1), 3]].forEach(([m, b]) => s.addM('music', I.tanpura(m, { dur: 3 }), s.t(bar, b), 0.32, b % 2 ? 0.4 : -0.4)); };
    // sitar motif (1 bar, sparse), reused as intro/outro signature
    const sit = melody(r, { chords: chord, cells: CELLS.sparse, bars: 4, lo: 0, hi: 8, start: 4, end: 0, motifBars: 2 });
    const playSitar = (barOff, gain) => { for (const nt of sit) { const prev = nt.d + (r() < 0.3 ? 1 : 0); s.addM('lead', I.sitar(prev !== nt.d ? [[0, N(prev)], [0.05, N(nt.d)]] : N(nt.d), { dur: nt.dur * s.beat }), s.t(barOff + nt.bar, nt.beat), gain, -0.25); } };
    const ep = (bar, g, pattern = [[0, 1.5], [1.5, 1], [2.5, 1.5]]) => {
      const c = chord(bar);
      for (const [b, d] of pattern) for (const k of [0, 2, 4]) s.addSt('keys', I.epiano(N(c + k, k === 0 ? -1 : 0) - (k === 4 ? 12 : 0), { dur: d * s.beat, v: 0.6 }), s.t(bar, b), g);
    };
    const intro = s.section('intro');
    playSitar(intro.start, 0.5);
    s.eachBar(['intro'], (bar, i) => {
      tanpuraBars(bar);
      if (i >= 2) { s.hit('drums', dayan('na', 0.7), s.t(bar, 0), { gain: 0.5 }); s.hit('drums', dayan('tun', 0.6), s.t(bar, 2), { gain: 0.5 }); }
      for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k, -1), { dur: s.barLen, cut: 900 }), s.t(bar, 0), 0.35);
    });
    s.eachBar(['verse'], (bar, i) => {
      keherwa(bar, 0.85, i === 3);
      ep(bar, 0.55);
      for (let k = 0; k < 8; k++) s.hit('drums', I.shaker(), s.t(bar, k / 2 + 0.25), { gain: k % 2 ? 0.18 : 0.1, pan: -0.35 });
      tanpuraBars(bar);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.8 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.2 }), s.t(bar, 2.5), { gain: 0.7, vel: 0 });
      s.hit('kick', I.kick808(45, { decay: 0.3 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
    });
    s.eachBar(['build'], (bar, i) => {
      for (let k = 0; k < 16; k++) {
        const x = (i * 16 + k) / 32, b = k / 4;
        s.hit('drums', dayan(k % 4 === 0 ? 'na' : k % 2 ? 'ti' : 'tin', 0.5 + 0.5 * x), s.t(bar, b), { gain: 0.6 + 0.4 * x, pan: 0.15 });
        if (k % 4 === 0) s.hit('drums', bayan({ v: 0.6 + 0.4 * x, glide: 0.2 + x }), s.t(bar, b), { gain: 0.8 });
      }
      ep(bar, 0.45, [[0, 4]]);
    });
    const bs = s.section('build'), ds = s.section('drop');
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 400 }), s.t(bs.start), 0.3);
    s.addM('fx', I.impact(), s.t(ds.start), 0.5); s.addM('fx', I.crash(), s.t(ds.start), 0.3, 0.2);
    const hook = melody(r, { chords: chord, cells: CELLS.long, lo: 0, hi: 9, start: 4, end: 0 });
    for (const ph of legato(hook, (d) => N(d, 1), s, { barOffset: ds.start })) s.addM('lead2', I.bansuri(ph.pitch, { dur: ph.end - ph.start }), ph.start, 0.7, 0.05);
    s.eachBar(['drop'], (bar, i) => {
      keherwa(bar, 0.8, i % 4 === 3);
      ep(bar, 0.45);
      const c = chord(bar);
      s.pump.push(s.t(bar, 0), s.t(bar, 2.5));
      s.hit('kick', I.kick808(45, { decay: 0.35, punch: 2.6 }), s.t(bar, 0), { gain: 0.9, vel: 0 });
      s.hit('kick', I.kick808(45, { decay: 0.3, punch: 2.6 }), s.t(bar, 2.5), { gain: 0.75, vel: 0 });
      s.hit('bass', I.bass808(N(c, -2), { dur: s.beat * 2.2 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      s.hit('bass', I.bass808(N(c, -2), { dur: s.beat * 1.3 }), s.t(bar, 2.5), { gain: 0.75, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', I.clap({ decay: 0.18 }), s.t(bar, b), { gain: 0.45 });
      for (let k = 0; k < 8; k++) s.hit('drums', I.hat({ decay: 0.035 }), s.t(bar, k / 2), { gain: k % 2 ? 0.25 : 0.15, pan: 0.35 });
      for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen }), s.t(bar, 0), 0.4);
      if (i === 3 || i === 7) s.addM('lead', I.sitar([[0, N(4)], [0.12, N(5)], [0.4, N(4)]], { dur: s.beat * 1.5 }), s.t(bar, 2.5), 0.4, -0.3);
    });
    const out = s.section('outro');
    playSitar(out.start, 0.5);
    s.eachBar(['outro'], (bar, i) => {
      keherwa(bar, 0.6, i === 3);
      tanpuraBars(bar);
      ep(bar, 0.35, [[0, 4]]);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.55 },
      drums: { gain: 1, rev: 0.15, comp: { thr: -18, ratio: 2.5, att: 0.004, rel: 0.12 } },
      bass: { gain: 0.22, pump: 0.25, lp: 450 },
      keys: { gain: 0.8, rev: 0.25, hp: 150, pump: 0.25 },
      music: { gain: 0.6, rev: 0.35, hp: 150, pump: 0.3 },
      lead: { gain: 1.0, rev: 0.3, dly: 0.15, hp: 200 },
      lead2: { gain: 0.45, rev: 0.35, dly: 0.2, hp: 300 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.8, damp: 0.45, gain: 0.9 }, dly: { time: (60 / 92) * 0.75, feedback: 0.3, gain: 0.6 }, pumpTimes: s.pump, pump: { depth: 0.7, recover: 0.25 } });
  },
};
