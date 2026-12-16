// Bollywood dance-pop: 108 BPM. Recorded tabla (CC0) keherwa tuned to Sa, bansuri hook, sitar, electric piano, punchy 808 drop.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major; // D major (Sa = D)
const PROG = [0, 4, 5, 3]; // I V vi IV
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;
const TUNE = 1; // recorded dayan sits near C#4 -> +1 semitone = D

export default {
  id: 'bollywood-tabla-romance', title: 'Tabla Romance', vibe: 'Bollywood/Punjabi pop', bpm: 108, key: 'D major', seed: 212,
  sections: [
    { name: 'intro', bars: 2, energy: 0.5 }, { name: 'verse', bars: 4, energy: 0.65 }, { name: 'build', bars: 2, energy: 0.8 },
    { name: 'drop', bars: 8, energy: 1 }, { name: 'outro', bars: 2, energy: 0.6 },
  ],
  changes: 'Round 2: 92 → 108 BPM, intro 4 → 2 bars, drop moved from 26 s to 17.8 s, 57 s → 40 s. Tabla is now a recorded CC0 tabla (tuned to Sa = D), with punchier kick/clap and hats in the verse.',
  notes: 'Recorded CC0 tabla strokes (na, tin, tun, te, re, ke, ghe; dha = na + ghe) playing keherwa with tirakita fills, tuned up a semitone to Sa = D; synthesized bansuri hook, sitar and FM electric piano on I-V-vi-IV; 808 + punch kick, layered clap/snare.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, stroke, g = 1, v = 1, pan = 0.12) => s.hit('tabla', K.tabla(stroke, { tune: TUNE, v }), s.t(bar, b), { gain: g, pan, jitter: 0.004 });
    const keherwa = (bar, g = 1, fill = false) => {
      T(bar, 0, 'dha', g); T(bar, 0.5, 'ghe', g * 0.7, 1, -0.1); T(bar, 1, 'na', g * 0.8); T(bar, 1.5, 'te', g * 0.7);
      T(bar, 2, 'na', g * 0.8); T(bar, 2.5, 'ke', g * 0.8, 1, -0.1); T(bar, 3, 'dhin', g * 0.9);
      if (fill) [3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, k === 1 ? 're' : 'te', g * 0.8)); else T(bar, 3.5, 'na', g * 0.8);
    };
    const ep = (bar, g, pattern = [[0, 1.5], [1.5, 1], [2.5, 1.5]]) => { const c = chord(bar); for (const [b, d] of pattern) for (const k of [0, 2, 4]) s.addSt('keys', I.epiano(N(c + k, k === 0 ? -1 : 0) - (k === 4 ? 12 : 0), { dur: d * s.beat, v: 0.6 }), s.t(bar, b), g); };
    const pad = (bar, g, cut = 1800) => { for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k, -1), { dur: s.barLen, cut }), s.t(bar, 0), g); };
    const sit = melody(r, { chords: chord, cells: CELLS.sparse, bars: 2, lo: 0, hi: 8, start: 4, end: 0, motifBars: 2 });
    const intro = s.section('intro');
    for (const nt of sit) s.addM('lead', I.sitar(r() < 0.3 ? [[0, N(nt.d + 1)], [0.05, N(nt.d)]] : N(nt.d), { dur: nt.dur * s.beat }), s.t(intro.start + nt.bar, nt.beat), 0.55, -0.25);
    s.eachBar(['intro'], (bar, i) => { keherwa(bar, 0.6, i === 1); pad(bar, 0.35, 1000); });
    s.eachBar(['verse'], (bar, i) => {
      keherwa(bar, 0.9, i === 3); ep(bar, 0.55);
      for (let k = 0; k < 8; k++) s.hit('drums', I.hat({ decay: 0.03 }), s.t(bar, k / 2 + 0.5 * 0), { gain: k % 2 ? 0.2 : 0.12, pan: -0.3 });
      s.hit('kick', K.punchKick(45), s.t(bar, 0), { gain: 0.85, vel: 0 }); s.hit('kick', K.punchKick(45), s.t(bar, 2.5), { gain: 0.7, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.8 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.2 }), s.t(bar, 2.5), { gain: 0.7, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', I.clap(), s.t(bar, b), { gain: 0.35 });
    });
    s.eachBar(['build'], (bar, i) => {
      for (let k = 0; k < 16; k++) { const x = (i * 16 + k) / 32; T(bar, k / 4, k % 4 === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.6 + 0.4 * x); }
      for (let k = 0; k < (i ? 16 : 8); k++) s.hit('drums', I.snare({ decay: 0.08 }), s.t(bar, k / (i ? 4 : 2)), { gain: 0.08 + 0.12 * (i + k / 16) });
      ep(bar, 0.45, [[0, 4]]); pad(bar, 0.35, 1500 + 1500 * i);
    });
    const bs = s.section('build'), ds = s.section('drop');
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 400 }), s.t(bs.start), 0.3);
    s.addM('fx', I.impact(), s.t(ds.start), 0.5); s.addM('fx', I.crash(), s.t(ds.start), 0.3, 0.2);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 9, start: 4, end: 0 });
    for (const ph of legato(hook, (d) => N(d, 1), s, { barOffset: ds.start })) s.addM('lead2', I.bansuri(ph.pitch, { dur: ph.end - ph.start }), ph.start, 0.7, 0.05);
    s.eachBar(['drop'], (bar, i) => {
      keherwa(bar, 0.85, i % 4 === 3); ep(bar, 0.45); pad(bar, 0.4, 2400);
      const c = chord(bar);
      s.pump.push(s.t(bar, 0), s.t(bar, 1), s.t(bar, 2), s.t(bar, 3));
      for (let b = 0; b < 4; b++) s.hit('kick', K.punchKick(45), s.t(bar, b), { gain: b % 2 ? 0.8 : 1, vel: 0, jitter: 0 });
      s.hit('bass', I.bass808(N(c, -2), { dur: s.beat * 1.4 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      s.hit('bass', I.bass808(N(c, -2), { dur: s.beat * 1.3 }), s.t(bar, 2.5), { gain: 0.75, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', K.bigClap(), s.t(bar, b), { gain: 0.55 });
      for (let k = 0; k < 8; k++) s.hit('drums', I.hat({ decay: k % 2 ? 0.08 : 0.03, open: false }), s.t(bar, k / 2), { gain: k % 2 ? 0.22 : 0.12, pan: 0.3 });
      if (i === 3 || i === 7) s.addM('lead', I.sitar([[0, N(4)], [0.12, N(5)], [0.4, N(4)]], { dur: s.beat * 1.5 }), s.t(bar, 2.5), 0.4, -0.3);
    });
    s.eachBar(['outro'], (bar, i) => {
      keherwa(bar, 0.7, i === 1); ep(bar, 0.4, [[0, 4]]); pad(bar, 0.35, 1200);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.22 },
      tabla: { gain: 1.1, rev: 0.15, comp: { thr: -18, ratio: 2.5, att: 0.003, rel: 0.1 } },
      drums: { gain: 0.9, rev: 0.1, hp: 150 },
      bass: { gain: 0.2, pump: 0.25, lp: 450 },
      keys: { gain: 0.8, rev: 0.25, hp: 150, pump: 0.3 },
      music: { gain: 0.6, rev: 0.35, hp: 150, pump: 0.4 },
      lead: { gain: 1.0, rev: 0.3, dly: 0.15, hp: 200 },
      lead2: { gain: 0.45, rev: 0.35, dly: 0.2, hp: 300 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.8, damp: 0.45, gain: 0.9 }, dly: { time: (60 / 108) * 0.75, feedback: 0.3, gain: 0.6 }, pumpTimes: s.pump, pump: { depth: 0.7, recover: 0.2 } });
  },
};
