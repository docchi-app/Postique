// Devotional/festive: Diwali/garba celebration. Triplet-feel dhol, four-on-the-floor drop, shehnai hook (Khamaj), harmonium, bells.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';

const ROOT = 62, SC = SCALES.mixo; // D Khamaj (mixolydian)
const PROG = [0, 6, 3, 0]; // I bVII IV I
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'festive-diwali-dhamaka', title: 'Diwali Dhamaka', vibe: 'Devotional/festive', bpm: 120, key: 'D Khamaj (mixolydian)', seed: 818,
  sections: [
    { name: 'intro', bars: 2, energy: 0.5 }, { name: 'verse', bars: 4, energy: 0.65 }, { name: 'build', bars: 2, energy: 0.8 },
    { name: 'drop', bars: 8, energy: 1 }, { name: 'break', bars: 2, energy: 0.6 }, { name: 'drop2', kind: 'drop', bars: 4, energy: 1 },
  ],
  changes: 'Round 2: 118 → 120 BPM, intro 4 → 2 bars, drop moved from 20 s to 16 s, second drop added, 45 s → 44 s. Dhol, harmonium and bells are now recorded CC0 samples; punchier kick and layered clap/snare; shehnai stays synthesized (no CC0 shehnai exists).',
  notes: 'Garba-style galloping dhol (recorded CC0 dholak strokes) on a triplet grid, recorded harmonium chords on I-bVII-IV-I in raag Khamaj (mixolydian), a synthesized shehnai hook from the melody rules, recorded temple bell and ghanta, manjira, and a four-on-the-floor kick with claps and sidechained pad in the drop. Build = dhol roll + riser; break keeps the dhol gallop and shehnai.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4], st = (bar, k) => s.t(bar, k / 3);
    const gallop = (bar, g, full = true) => {
      for (let h = 0; h < 2; h++) {
        const o = h * 6;
        s.hit('drums', K.dhol('bass', { v: 1 }), st(bar, o), { gain: g, pan: -0.1 });
        if (full) s.hit('drums', K.dhol('bass', { v: 0.5 }), st(bar, o + 4), { gain: g * 0.7, pan: -0.1 });
        for (const [k, v] of [[2, 0.6], [3, 1], [5, 0.7]]) s.hit('drums', K.dhol('tak', { v }), st(bar, o + k), { gain: g * 0.5, pan: 0.2 });
      }
    };
    const harm = (bar, g, pat = [[0, 2], [2, 2]]) => { const c = chord(bar); for (const [b, d] of pat) for (const k of [0, 2, 4]) s.addM('harm', S.harmonium(N(c + k, -1), { dur: d * s.beat - 0.06 }), s.t(bar, b), g, -0.1); };
    const manj = (bar, g) => { for (let b = 0; b < 4; b++) s.hit('bells', I.manjira({ open: b % 2 === 1 }), s.t(bar, b + 0.5), { gain: g, pan: -0.35 }); };
    const intro = s.section('intro');
    s.addM('music', K.templeBell(), s.t(intro.start), 0.3, -0.2);
    // shehnai alap
    s.addM('lead', I.shehnai([[0, N(0)], [s.beat * 1, N(1)], [s.beat * 1.5, N(2)], [s.beat * 3, N(4)], [s.beat * 5, N(5)], [s.beat * 5.5, N(4)], [s.beat * 6.5, N(2)]], { dur: s.barLen * 2 - 0.15, glide: 0.12 }), s.t(intro.start), 0.5);
    s.eachBar(['intro'], (bar, i) => { harm(bar, 0.25, [[0, 4]]); if (i >= 2) gallop(bar, 0.45, false); });
    s.eachBar(['verse'], (bar, i) => {
      gallop(bar, 0.85, true); harm(bar, 0.28); manj(bar, 0.3);
      for (const b of [1, 3]) s.hit('drums', I.clap({ decay: 0.12 }), s.t(bar, b), { gain: 0.35 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.7 }), s.t(bar, 0), { gain: 0.7, vel: 0 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 1.7 }), s.t(bar, 2), { gain: 0.6, vel: 0 });
      if (i === 3) s.hit('bells', K.ghanta({ len: 1.2 }), s.t(bar, 0), { gain: 0.4, pan: 0.3 });
    });
    const bs = s.section('build');
    s.eachBar(['build'], (bar, i) => {
      for (let k = 0; k < 12; k++) {
        const x = (i * 12 + k) / 24;
        s.hit('drums', K.dhol('tak', { v: 0.5 + 0.5 * x }), st(bar, k), { gain: 0.35 + 0.3 * x, pan: 0.2 });
        if (k % 3 === 0) s.hit('drums', K.dhol('bass', { v: 0.7 + 0.3 * x }), st(bar, k), { gain: 0.6 + 0.3 * x });
      }
      harm(bar, 0.28, [[0, 4]]);
    });
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 300 }), s.t(bs.start), 0.35);
    s.addM('fx', I.revCymbal(s.beat * 2), s.t(bs.end) - s.beat * 2, 0.35);
    const ds = s.section('drop');
    s.addM('fx', I.impact(), s.t(ds.start), 0.55); s.addM('fx', I.crash(), s.t(ds.start), 0.35, 0.2);
    s.addM('music', K.templeBell(), s.t(ds.start), 0.3, -0.2);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 9, start: 4, end: 0 });
    for (const ph of legato(hook, (d) => N(d), s, { barOffset: ds.start })) s.addM('lead', I.shehnai(ph.pitch, { dur: ph.end - ph.start - 0.02 }), ph.start, 0.55, 0.05);
    const dropBar = (bar, i) => {
      gallop(bar, 0.85, true); manj(bar, 0.35);
      for (let b = 0; b < 4; b++) { s.hit('kick', K.punchKick(50), s.t(bar, b), { gain: 1, vel: 0, jitter: 0 }); s.pump.push(s.t(bar, b)); }
      for (const b of [1, 3]) s.hit('drums', K.bigClap(), s.t(bar, b), { gain: 0.55 });
      for (let b = 0; b < 4; b++) s.hit('drums', I.hat({ open: true, decay: 0.1 }), s.t(bar, b + 0.5), { gain: 0.16, pan: 0.3 });
      const c = chord(bar);
      for (let b = 0; b < 4; b++) s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 0.4, rel: 0.03 }), s.t(bar, b + 0.5), { gain: 0.85, vel: 0 });
      harm(bar, 0.25, [[0, 1.5], [1.5, 1], [2.5, 1.5]]);
      for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut: 2500 }), s.t(bar, 0), 0.35);
      if (i % 2 === 1) s.hit('bells', K.ghanta({ len: 1.2 }), s.t(bar, 3.5), { gain: 0.35, pan: 0.3 });
    };
    s.eachBar(['drop'], dropBar);
    const d2 = s.section('drop2');
    for (const ph of legato(hook.filter((x) => x.bar < 4), (d) => N(d, 1), s, { barOffset: d2.start })) s.addM('lead', I.shehnai(ph.pitch, { dur: ph.end - ph.start - 0.02 }), ph.start, 0.4, -0.05);
    s.eachBar(['drop2'], (bar, i) => { dropBar(bar, i + 4); if (i === 0) s.addM('fx', I.crash(), s.t(bar), 0.3, -0.2); });
    const br = s.section('break');
    s.addM('lead', I.shehnai([[0, N(4)], [s.beat * 2, N(5)], [s.beat * 3, N(4)], [s.beat * 4, N(2)], [s.beat * 6, N(1)], [s.beat * 7, N(0)]], { dur: s.barLen * 2 - 0.15 }), s.t(br.start), 0.45);
    s.eachBar(['break'], (bar, i) => {
      gallop(bar, 0.7, i % 2 === 0); harm(bar, 0.25, [[0, 4]]);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.55, vel: 0 });
      if (i === 0) s.addM('music', K.templeBell(), s.t(bar, 0), 0.3, -0.2);
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.15 },
      drums: { gain: 1, rev: 0.12, eq: [['ls', 140, 0.7, -3]], comp: { thr: -16, ratio: 3, att: 0.005, rel: 0.1 } },
      bells: { gain: 0.8, rev: 0.3, hp: 1500 },
      bass: { gain: 0.22, lp: 300, pump: 0.4 },
      music: { gain: 0.55, rev: 0.3, hp: 150, pump: 0.6 },
      harm: { gain: 0.65, rev: 0.25, hp: 150, pump: 0.3 },
      lead: { gain: 0.42, rev: 0.3, dly: 0.15, hp: 300 },
      fx: { gain: 0.25, rev: 0.25 },
    }, { rev: { room: 0.8, damp: 0.45, gain: 0.85 }, dly: { time: (60 / 120) * 0.75, feedback: 0.3, gain: 0.55 }, pumpTimes: s.pump, pump: { depth: 0.75, recover: 0.2 } });
  },
};
