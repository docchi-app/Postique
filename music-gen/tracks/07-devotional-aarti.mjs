// Devotional/festive: aarti feel at 104 BPM. Recorded CC0 ghanta, temple bell, harmonium and tabla; taali claps; festive build into a full aarti drop.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major; // D Bilawal (major)
const PROG = [0, 3, 0, 4]; // I IV I V
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'devotional-aarti-bells', title: 'Aarti Bells', vibe: 'Devotional/festive', bpm: 104, key: 'D major (Bilawal)', seed: 717,
  sections: [
    { name: 'intro', bars: 2, energy: 0.5 }, { name: 'bhajan', bars: 4, energy: 0.65 }, { name: 'build', bars: 2, energy: 0.8 },
    { name: 'aarti', kind: 'drop', bars: 8, energy: 1 }, { name: 'outro', bars: 2, energy: 0.6 },
  ],
  changes: 'Round 2: 84 → 104 BPM, intro 4 → 2 bars, full section moved from 34 s to 18.5 s, 57 s → 41.5 s. Bells, harmonium and tabla are now recorded CC0 samples; a festive build (tabla roll + snare roll + riser); a kick and layered taali claps in the drop.',
  notes: 'Recorded CC0 ghanta rung on 16ths, a recorded temple bell on phrase starts, a recorded harmonium (multi-sampled reed organ every 3 semitones) playing chords and an original rule-made bhajan melody over I-IV-I-V, recorded tabla keherwa tuned to Sa = D; synthesized manjira, shehnai double and tanpura; layered group claps.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g = 1) => s.hit('tabla', K.tabla(st, { tune: 1 }), s.t(bar, b), { gain: g, pan: 0.12, jitter: 0.004 });
    const theka = (bar, g, fill) => {
      T(bar, 0, 'dha', g); T(bar, 0.5, 'ghe', g * 0.7); T(bar, 1, 'na', g * 0.8); T(bar, 1.5, 'te', g * 0.7);
      T(bar, 2, 'dha', g * 0.9); T(bar, 2.5, 'ke', g * 0.8); T(bar, 3, 'dhin', g * 0.9);
      if (fill) [3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, k === 1 ? 're' : 'te', g * 0.8)); else T(bar, 3.5, 'na', g * 0.8);
    };
    const ring = (bar, g) => { for (let k = 0; k < 16; k++) s.hit('bells', K.ghanta({ len: 0.45 }), s.t(bar, k / 4), { gain: g * (k % 4 === 0 ? 1 : 0.55), pan: 0.35, jitter: 0.006, vel: 0.35 }); };
    const big = (bar) => s.hit('bells', K.templeBell({ which: 'temple_bell' }), s.t(bar, 0), { gain: 0.5, pan: -0.25, vel: 0 });
    const harmChord = (bar, g, pat = [[0, 4]]) => { const c = chord(bar); for (const [b, d] of pat) for (const k of [0, 2, 4]) s.addM('harm', S.harmonium(N(c + k, -1), { dur: d * s.beat - 0.05 }), s.t(bar, b), g, -0.1); };
    const manjira = (bar, g) => { for (let b = 0; b < 4; b++) { s.hit('bells', I.manjira({ open: true }), s.t(bar, b), { gain: g, pan: -0.35 }); s.hit('bells', I.manjira({ open: false }), s.t(bar, b + 0.5), { gain: g * 0.6, pan: -0.35 }); } };
    const tanpura = (bar) => { [[N(4, -1), 0], [N(0), 1], [N(0), 2], [N(0, -1), 3]].forEach(([m, b]) => s.addM('music', I.tanpura(m, { dur: 2.5 }), s.t(bar, b), 0.25, b % 2 ? 0.45 : -0.45)); };
    const taali = (bar, g) => { for (const b of [1, 3]) for (let k = 0; k < 4; k++) s.hit('drums', I.clap({ decay: 0.1, f: 1100 + 250 * k, spread: 0.006 }), s.t(bar, b) + k * 0.007, { gain: g, pan: (k - 1.5) * 0.4, jitter: 0.005 }); };
    s.eachBar(['intro'], (bar, i) => { ring(bar, 0.45); tanpura(bar); harmChord(bar, 0.4); if (i === 0) big(bar); if (i === 1) [2, 2.5, 3, 3.5].forEach((b) => T(bar, b, 'dha', 0.7)); });
    const mel = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 8, start: 2, end: 0 });
    const bh = s.section('bhajan'), aa = s.section('aarti');
    const harmLine = (notes, off, g) => { for (const nt of notes) s.addM('lead', S.harmonium(N(nt.d), { dur: nt.dur * s.beat - 0.04, att: 0.03 }), s.t(off + nt.bar, nt.beat), g, 0.1); };
    harmLine(mel.filter((x) => x.bar < 4), bh.start, 0.55);
    s.eachBar(['bhajan'], (bar, i) => {
      theka(bar, 0.9, i === 3); manjira(bar, 0.3); tanpura(bar); harmChord(bar, 0.3);
      s.hit('kick', K.punchKick(45), s.t(bar, 0), { gain: 0.8, vel: 0 }); s.hit('kick', K.punchKick(45), s.t(bar, 2), { gain: 0.7, vel: 0 });
      taali(bar, 0.12);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.8, drive: 1.3 }), s.t(bar, 0), { gain: 0.75, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar) + 4, -3), { dur: s.beat * 1.5, drive: 1.3 }), s.t(bar, 2), { gain: 0.6, vel: 0 });
    });
    s.eachBar(['build'], (bar, i) => {
      for (let k = 0; k < 16; k++) { const x = (i * 16 + k) / 32; T(bar, k / 4, k % 4 === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.6 + 0.4 * x); }
      for (let k = 0; k < (i ? 16 : 8); k++) s.hit('drums', I.snare({ decay: 0.08 }), s.t(bar, k / (i ? 4 : 2)), { gain: 0.08 + 0.12 * (i + k / 16) });
      ring(bar, 0.3 + 0.15 * i); harmChord(bar, 0.32);
    });
    const bs = s.section('build');
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 350 }), s.t(bs.start), 0.3);
    s.addM('fx', I.impact(), s.t(aa.start), 0.5); s.addM('fx', I.crash(), s.t(aa.start), 0.3, 0.2);
    harmLine(mel, aa.start, 0.5);
    for (const ph of legato(mel, (d) => N(d), s, { barOffset: aa.start })) {
      s.addM('lead2', I.shehnai(ph.pitch.map(([t, m]) => [t, m + 12]), { dur: ph.end - ph.start - 0.03 }), ph.start, 0.35, -0.1);
    }
    s.eachBar(['aarti'], (bar, i) => {
      theka(bar, 1, i % 4 === 3); manjira(bar, 0.38); tanpura(bar); ring(bar, 0.22); harmChord(bar, 0.3, [[0, 1.5], [1.5, 1], [2.5, 1.5]]);
      if (i % 2 === 0) big(bar);
      taali(bar, 0.2);
      for (let b = 0; b < 4; b++) { s.hit('kick', K.punchKick(45), s.t(bar, b), { gain: b % 2 ? 0.75 : 1, vel: 0, jitter: 0 }); s.pump.push(s.t(bar, b)); }
      s.hit('bass', I.bass808(N(chord(bar), -2), { dur: s.beat * 1.6 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808(N(chord(bar) + 4, -3), { dur: s.beat * 1.4 }), s.t(bar, 2), { gain: 0.7, vel: 0 });
    });
    s.eachBar(['outro'], (bar, i) => {
      theka(bar, 0.7, i === 1); ring(bar, 0.4); tanpura(bar); harmChord(bar, 0.35);
      if (i === 0) big(bar);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.22 },
      tabla: { gain: 1.0, rev: 0.18, comp: { thr: -18, ratio: 2.5, att: 0.003, rel: 0.1 } },
      drums: { gain: 1, rev: 0.15, hp: 200 },
      bells: { gain: 0.75, rev: 0.3, hp: 900 },
      bass: { gain: 0.2, lp: 300, pump: 0.3 },
      music: { gain: 0.6, rev: 0.35, hp: 120, pump: 0.3 },
      harm: { gain: 0.55, rev: 0.3, hp: 150, pump: 0.3 },
      lead: { gain: 0.6, rev: 0.3, hp: 200 },
      lead2: { gain: 0.45, rev: 0.4, dly: 0.15, hp: 400 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.85, damp: 0.4, gain: 0.9 }, dly: { time: (60 / 104) * 0.75, feedback: 0.3, gain: 0.5 }, pumpTimes: s.pump, pump: { depth: 0.6, recover: 0.2 } });
  },
};
