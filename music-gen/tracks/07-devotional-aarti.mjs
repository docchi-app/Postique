// Devotional/festive: aarti feel. Ringing hand bell, temple bell, tanpura, harmonium melody, dholak, manjira, group taali.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';
import { mtof } from '../lib/dsp.mjs';

const ROOT = 62, SC = SCALES.major; // D Bilawal (major)
const PROG = [0, 3, 0, 4]; // I IV I V
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'devotional-aarti-bells', title: 'Aarti Bells', vibe: 'Devotional/festive', bpm: 84, key: 'D major (Bilawal)', seed: 707,
  sections: [{ name: 'intro', bars: 4, energy: 0.35 }, { name: 'bhajan', bars: 8, energy: 0.6 }, { name: 'aarti', kind: 'drop', bars: 8, energy: 0.9 }],
  notes: 'Continuous aarti hand bell (inharmonic partials struck on 16ths with random accents), a big temple bell every two bars, tanpura drone (Pa-Sa-Sa-Sa\'), harmonium (two detuned additive reeds) playing an original rule-made bhajan melody over I-IV-I-V, dholak keherwa, manjira ching/chak, and layered group claps (taali) plus a shehnai double in the final section.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const bigBell = (time, g) => s.addM('music', I.bell(mtof(N(0, -1)), { decay: 4.5, bright: 0.8 }), time, g, -0.25);
    const ghantiBar = (bar, g) => { for (let k = 0; k < 16; k++) s.hit('bells', I.ghanti({ f: 2350 * (1 + (r() - 0.5) * 0.004), decay: 0.7 }), s.t(bar, k / 4), { gain: g * (k % 4 === 0 ? 1 : 0.55), pan: 0.35, jitter: 0.008, vel: 0.4 }); };
    const tanpuraBar = (bar) => { [[N(4, -1), 0], [N(0), 1], [N(0), 2], [N(0, -1), 3]].forEach(([m, b]) => s.addM('music', I.tanpura(m, { dur: 3 }), s.t(bar, b), 0.3, b % 2 ? 0.45 : -0.45)); };
    const harmChord = (bar, g, beats = 4) => { const c = chord(bar); for (const k of [0, 2, 4]) s.addM('harm', I.harmonium(N(c + k, -1), { dur: beats * s.beat - 0.05 }), s.t(bar, 0), g, -0.1); };
    const dholak = (bar, g, fill) => {
      const D = (b, st, v = 1) => s.hit('drums', I.tablaDayan(390, { stroke: st, v }), s.t(bar, b), { gain: g * 0.8, pan: 0.15 });
      const B = (b, o = {}) => s.hit('drums', I.tablaBayan({ f0: 110, decay: 0.3, ...o }), s.t(bar, b), { gain: g, pan: -0.1 });
      B(0); D(0, 'na'); D(0.75, 'ti', 0.6); B(1, { open: false }); D(1.5, 'na', 0.8); B(2, { glide: 0.5 }); D(2.5, 'tin', 0.8); B(3, { open: false });
      if (fill) { D(3.25, 'ti', 0.7); D(3.5, 'na', 0.9); D(3.75, 'ti', 0.8); } else D(3.5, 'na', 0.8);
    };
    const manjira = (bar, g) => { for (let b = 0; b < 4; b++) { s.hit('bells', I.manjira({ open: true }), s.t(bar, b), { gain: g, pan: -0.35 }); s.hit('bells', I.manjira({ open: false }), s.t(bar, b + 0.5), { gain: g * 0.6, pan: -0.35 }); } };
    s.eachBar(['intro'], (bar, i) => {
      ghantiBar(bar, 0.35); tanpuraBar(bar);
      if (i % 2 === 0) bigBell(s.t(bar, 0), 0.6);
      harmChord(bar, 0.35 + 0.08 * i);
      if (i === 3) for (const b of [2, 2.5, 3, 3.5]) s.hit('drums', I.tablaBayan({ f0: 110, glide: 0.4 }), s.t(bar, b), { gain: 0.3 + b * 0.04 });
    });
    const melA = melody(r, { chords: chord, cells: CELLS.long, lo: 0, hi: 8, start: 2, end: 0 });
    const bh = s.section('bhajan'), aa = s.section('aarti');
    for (const ph of legato(melA, (d) => N(d), s, { barOffset: bh.start })) s.addM('lead', I.harmonium(ph.pitch, { dur: ph.end - ph.start - 0.03, glide: 0.06 }), ph.start, 0.5, 0.1);
    s.eachBar(['bhajan'], (bar, i) => {
      dholak(bar, 0.85, i % 4 === 3); manjira(bar, 0.3); tanpuraBar(bar);
      harmChord(bar, 0.28);
      if (i % 2 === 0) s.hit('bells', I.ghanti({ decay: 0.8 }), s.t(bar, 0), { gain: 0.4, pan: 0.35 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.8, drive: 1.2 }), s.t(bar, 0), { gain: 0.7, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar) + 4, -3), { dur: s.beat * 1.5, drive: 1.2 }), s.t(bar, 2), { gain: 0.55, vel: 0 });
    });
    for (const ph of legato(melA, (d) => N(d), s, { barOffset: aa.start })) {
      s.addM('lead', I.harmonium(ph.pitch, { dur: ph.end - ph.start - 0.03, glide: 0.06 }), ph.start, 0.45, 0.1);
      s.addM('lead2', I.shehnai(ph.pitch.map(([t, m]) => [t, m + 12]), { dur: ph.end - ph.start - 0.03 }), ph.start, 0.4, -0.1);
    }
    s.eachBar(['aarti'], (bar, i) => {
      dholak(bar, 1, i % 4 === 3); manjira(bar, 0.38); tanpuraBar(bar); ghantiBar(bar, 0.2);
      harmChord(bar, 0.3);
      if (i % 2 === 0) bigBell(s.t(bar, 0), 0.5);
      for (const b of [1, 3]) for (let k = 0; k < 4; k++) s.hit('drums', I.clap({ decay: 0.1, f: 1100 + 250 * k, spread: 0.006 }), s.t(bar, b) + k * 0.007, { gain: 0.2, pan: (k - 1.5) * 0.4, jitter: 0.006 });
      s.hit('kick', I.kick808(45, { decay: 0.3 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
      s.hit('kick', I.kick808(45, { decay: 0.3 }), s.t(bar, 2), { gain: 0.5, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.8, drive: 1.3 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar) + 4, -3), { dur: s.beat * 1.5, drive: 1.3 }), s.t(bar, 2), { gain: 0.65, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.35 },
      drums: { gain: 1, rev: 0.18, comp: { thr: -18, ratio: 2.5, att: 0.005, rel: 0.12 } },
      bells: { gain: 0.8, rev: 0.3, hp: 1500 },
      bass: { gain: 0.2, lp: 300 },
      music: { gain: 0.6, rev: 0.35, hp: 120 },
      harm: { gain: 0.6, rev: 0.3, hp: 150 },
      lead: { gain: 0.9, rev: 0.3, hp: 200 },
      lead2: { gain: 0.5, rev: 0.4, dly: 0.15, hp: 400 },
    }, { rev: { room: 0.85, damp: 0.4, gain: 0.9 }, dly: { time: (60 / 84) * 0.75, feedback: 0.3, gain: 0.5 } });
  },
};
