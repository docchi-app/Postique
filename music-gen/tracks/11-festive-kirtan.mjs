// Devotional/festive: kirtan-dance at 112 BPM. Recorded CC0 harmonium, tabla, ghanta and temple bell; kartal; a build that doubles its subdivisions; four-on-the-floor drop with a bansuri hook.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 62, SC = SCALES.major; // D major
const PROG = [0, 3, 4, 0]; // I IV V I
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'festive-kirtan-rush', title: 'Kirtan Rush', vibe: 'Devotional/festive', bpm: 112, key: 'D major', seed: 1111,
  sections: [
    { name: 'intro', bars: 2, energy: 0.5 }, { name: 'kirtan', bars: 4, energy: 0.7 }, { name: 'build', bars: 2, energy: 0.85 },
    { name: 'drop', bars: 8, energy: 1 }, { name: 'outro', bars: 2, energy: 0.6 },
  ],
  changes: 'New in round 2: an extra devotional/festive track built on the recorded harmonium, tabla and bells.',
  notes: 'Recorded CC0 harmonium pumping off-beat chords (kirtan style) over I-IV-V-I, recorded tabla (dha dhin dhin dha) tuned to D, recorded ghanta and temple bell, synthesized kartal (manjira) on 8ths and a bansuri hook; the build doubles the tabla from 8ths to 16ths to 32nds under a riser, then a four-on-the-floor drop with layered claps.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const T = (bar, b, st, g) => s.hit('tabla', K.tabla(st, { tune: 1 }), s.t(bar, b), { gain: g, pan: 0.12, jitter: 0.004 });
    const theka = (bar, g, fill) => {
      T(bar, 0, 'dha', g); T(bar, 0.5, 'ghe', g * 0.6); T(bar, 1, 'dhin', g * 0.85); T(bar, 1.5, 'te', g * 0.6);
      T(bar, 2, 'dhin', g * 0.85); T(bar, 2.5, 'ke', g * 0.7); T(bar, 3, 'dha', g * 0.9);
      if (fill) [3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, k === 1 ? 're' : 'te', g * 0.8)); else T(bar, 3.5, 'na', g * 0.7);
    };
    const harm = (bar, g, offbeat) => { const c = chord(bar); const hits = offbeat ? [[0, 0.45], [0.5, 0.45], [1.5, 0.45], [2, 0.45], [2.5, 0.45], [3.5, 0.45]] : [[0, 3.9]]; for (const [b, d] of hits) for (const k of [0, 2, 4]) s.addM('harm', S.harmonium(N(c + k, -1), { dur: d * s.beat, att: 0.02, rel: 0.06 }), s.t(bar, b), g, -0.1); };
    const kartal = (bar, g) => { for (let k = 0; k < 8; k++) s.hit('bells', I.manjira({ open: k % 2 === 1 }), s.t(bar, k / 2), { gain: g * (k % 2 ? 0.8 : 0.5), pan: -0.35 }); };
    const ring = (bar, g) => { for (let k = 0; k < 8; k++) s.hit('bells', K.ghanta({ len: 0.4 }), s.t(bar, k / 2), { gain: g, pan: 0.35, jitter: 0.006, vel: 0.35 }); };
    const big = (bar, g = 0.3) => s.hit('bells', K.templeBell({ which: 'bell01' }), s.t(bar, 0), { gain: g, pan: -0.2, vel: 0 });
    s.eachBar(['intro'], (bar, i) => { harm(bar, 0.45, false); ring(bar, 0.4); if (i === 0) big(bar); if (i === 1) [2, 2.5, 3, 3.25, 3.5, 3.75].forEach((b) => T(bar, b, 'dha', 0.75)); });
    s.eachBar(['kirtan'], (bar, i) => {
      theka(bar, 0.95, i === 3); harm(bar, 0.4, true); kartal(bar, 0.35);
      s.hit('kick', K.punchKick(46), s.t(bar, 0), { gain: 0.85, vel: 0 }); s.hit('kick', K.punchKick(46), s.t(bar, 2), { gain: 0.75, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', I.clap({ decay: 0.12 }), s.t(bar, b), { gain: 0.35 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.8, drive: 1.3 }), s.t(bar, 0), { gain: 0.75, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.5, drive: 1.3 }), s.t(bar, 2), { gain: 0.6, vel: 0 });
    });
    s.eachBar(['build'], (bar, i) => {
      const div = i === 0 ? 4 : 8;
      for (let k = 0; k < 4 * div; k++) { const x = (i * 4 * div + k) / (4 * div * 2); T(bar, k / div, k % div === 0 ? 'dha' : k % 2 ? 'te' : 'na', 0.5 + 0.45 * x); }
      for (let k = 0; k < (i ? 16 : 8); k++) s.hit('drums', I.snare({ decay: 0.08 }), s.t(bar, k / (i ? 4 : 2)), { gain: 0.08 + 0.12 * (i + k / 16) });
      harm(bar, 0.38, false); ring(bar, 0.3 + 0.15 * i);
    });
    const bs = s.section('build'), ds = s.section('drop');
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 350 }), s.t(bs.start), 0.32);
    s.addM('fx', I.impact(), s.t(ds.start), 0.55); s.addM('fx', I.crash(), s.t(ds.start), 0.3, 0.2);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 9, start: 4, end: 0 });
    for (const ph of legato(hook, (d) => N(d, 1), s, { barOffset: ds.start })) s.addM('lead', I.bansuri(ph.pitch, { dur: ph.end - ph.start, glide: 0.07 }), ph.start, 0.7, 0.05);
    s.eachBar(['drop'], (bar, i) => {
      theka(bar, 1, i % 4 === 3); harm(bar, 0.38, true); kartal(bar, 0.4);
      if (i % 4 === 0) big(bar, 0.25);
      for (let b = 0; b < 4; b++) { s.hit('kick', K.punchKick(46), s.t(bar, b), { gain: b % 2 ? 0.8 : 1, vel: 0, jitter: 0 }); s.pump.push(s.t(bar, b)); }
      for (const b of [1, 3]) s.hit('drums', K.bigClap(), s.t(bar, b), { gain: 0.55 });
      for (let b = 0; b < 4; b++) s.hit('drums', I.hat({ open: true, decay: 0.09 }), s.t(bar, b + 0.5), { gain: 0.15, pan: 0.3 });
      for (let b = 0; b < 4; b++) s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 0.4, rel: 0.03 }), s.t(bar, b + 0.5), { gain: 0.85, vel: 0 });
    });
    s.eachBar(['outro'], (bar, i) => {
      theka(bar, 0.75, i === 1); harm(bar, 0.42, false); ring(bar, 0.35);
      if (i === 0) big(bar);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.18 },
      tabla: { gain: 1.0, rev: 0.15, comp: { thr: -18, ratio: 2.5, att: 0.003, rel: 0.1 } },
      drums: { gain: 0.85, rev: 0.1, hp: 180 },
      bells: { gain: 0.7, rev: 0.3, hp: 900 },
      bass: { gain: 0.22, lp: 300, pump: 0.4 },
      harm: { gain: 0.55, rev: 0.25, hp: 150, pump: 0.3 },
      lead: { gain: 0.45, rev: 0.3, dly: 0.2, hp: 300 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.8, damp: 0.45, gain: 0.85 }, dly: { time: (60 / 112) * 0.75, feedback: 0.3, gain: 0.55 }, pumpTimes: s.pump, pump: { depth: 0.7, recover: 0.2 } });
  },
};
