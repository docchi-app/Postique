// EDM/hype: desi festival trap. Half-time trap drums, sliding 808, shehnai hook in phrygian dominant, dhol hits, temple bell.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 61, SC = SCALES.phrygDom; // C# phrygian dominant
const PROG = [0, 1, 0, 6]; // I bII I bvii
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'edm-baraat-trap', title: 'Baraat Trap', vibe: 'EDM/hype', bpm: 145, key: 'C# phrygian dominant', seed: 606,
  sections: [
    { name: 'intro', bars: 4, energy: 0.35 }, { name: 'build', bars: 4, energy: 0.7 }, { name: 'drop', bars: 8, energy: 1 },
    { name: 'drop2', kind: 'drop', bars: 4, energy: 0.95 }, { name: 'break', bars: 4, energy: 0.45 },
  ],
  notes: 'Half-time trap at 145 BPM (snare on 3, hats with triplet and 32nd rolls), a gliding 808, dhol dagga accents, a temple bell on phrase starts and a shehnai hook (additive reed with nasal formants, vibrato and meend) in phrygian dominant over I-bII-I-bvii. Build = dhol roll + hats accelerating + riser; drop 2 adds bells and a busier 808.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const padBar = (bar, g, cut = 1400) => { const c = chord(bar); for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut }), s.t(bar, 0), g); };
    const trapHats = (bar, i, busy) => {
      for (let k = 0; k < 8; k++) {
        const b = k / 2;
        if (busy && k === 7 && i % 2 === 1) { for (let q = 0; q < 4; q++) s.hit('drums', I.hat({ decay: 0.02 }), s.t(bar, b + q / 8), { gain: 0.12 + 0.03 * q, pan: 0.25 }); continue; }
        if (busy && k === 3 && i % 4 === 2) { for (let q = 0; q < 3; q++) s.hit('drums', I.hat({ decay: 0.02 }), s.t(bar, b + q / 6), { gain: 0.16, pan: 0.25 }); continue; }
        s.hit('drums', I.hat({ decay: 0.03 }), s.t(bar, b), { gain: k % 2 ? 0.14 : 0.2, pan: 0.25 });
      }
    };
    // intro: shehnai alap over pad, temple bell
    const intro = s.section('intro');
    s.addM('music', I.bell(mtofSafe(N(0, -1)), { decay: 4 }), s.t(intro.start), 0.5, -0.2);
    s.addM('lead', I.shehnai([[0, N(4)], [s.beat * 2, N(5)], [s.beat * 3, N(4)], [s.beat * 4, N(2)], [s.beat * 6, N(1)], [s.beat * 7, N(0)]], { dur: s.barLen * 2 - 0.1, glide: 0.15 }), s.t(intro.start), 0.5);
    s.addM('lead', I.shehnai([[0, N(1)], [s.beat * 1.5, N(2)], [s.beat * 2, N(4)], [s.beat * 4, N(5)], [s.beat * 5, N(4)], [s.beat * 6, N(1)], [s.beat * 7, N(0)]], { dur: s.barLen * 2 - 0.1, glide: 0.12 }), s.t(intro.start + 2), 0.5);
    s.eachBar(['intro'], (bar, i) => { padBar(bar, 0.35, 900); if (i === 3) for (let k = 0; k < 4; k++) s.hit('drums', I.dholBass({ v: 0.6 + 0.1 * k }), s.t(bar, 2 + k / 2), { gain: 0.6 }); });
    const bs = s.section('build');
    s.eachBar(['build'], (bar, i) => {
      padBar(bar, 0.35, 1200 + 300 * i);
      const div = i < 2 ? 2 : i < 3 ? 4 : 8;
      for (let k = 0; k < 4 * div; k++) s.hit('drums', I.hat({ decay: 0.02 }), s.t(bar, k / div), { gain: 0.1 + 0.05 * i, pan: 0.2 });
      for (let k = 0; k < (i < 2 ? 4 : 8); k++) s.hit('drums', I.dholTreble({ v: 0.6 + 0.1 * i }), s.t(bar, k * (i < 2 ? 1 : 0.5)), { gain: 0.35 + 0.08 * i, pan: 0.15 });
      if (i >= 2) for (let k = 0; k < 4; k++) s.hit('drums', I.dholBass({ v: 0.8 }), s.t(bar, k), { gain: 0.55 });
    });
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 250, f1: 10000 }), s.t(bs.start), 0.4);
    const ds = s.section('drop');
    s.addM('fx', I.impact(), s.t(ds.start), 0.7); s.addM('fx', I.crash(), s.t(ds.start), 0.35);
    s.addM('music', I.bell(mtofSafe(N(0, -1)), { decay: 3.5 }), s.t(ds.start), 0.45, 0.2);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 0, hi: 8, start: 4, end: 0 });
    for (const ph of legato(hook, (d) => N(d), s, { barOffset: ds.start })) s.addM('lead', I.shehnai(ph.pitch, { dur: ph.end - ph.start - 0.02 }), ph.start, 0.55, 0.05);
    const drop = (bar, i, v2) => {
      const c = chord(bar);
      s.hit('kick', I.kickPunch({ f0: 48, decay: 0.3 }), s.t(bar, 0), { gain: 1, vel: 0 });
      s.hit('kick', I.kickPunch({ f0: 48, decay: 0.3 }), s.t(bar, 1.5), { gain: 0.75, vel: 0 });
      if (i % 2) s.hit('kick', I.kickPunch({ f0: 48, decay: 0.3 }), s.t(bar, 3.25), { gain: 0.6, vel: 0 });
      s.hit('drums', I.clap({ decay: 0.18 }), s.t(bar, 2), { gain: 0.7 }); s.hit('drums', I.snare({ decay: 0.15 }), s.t(bar, 2), { gain: 0.4 });
      trapHats(bar, i, true);
      for (const [b, v] of [[0, 1], [1.5, 0.7], [2.75, 0.6], [3.5, 0.8]]) s.hit('drums', I.dholBass({ v }), s.t(bar, b), { gain: 0.6, pan: -0.1 });
      for (const b of [1, 3]) s.hit('drums', I.dholTreble({ v: 0.8 }), s.t(bar, b + 0.5), { gain: 0.35, pan: 0.2 });
      const nxt = N(chord(bar + 1), -2);
      s.hit('bass', I.bass808(N(c, -2), { dur: s.beat * 1.4 }), s.t(bar, 0), { gain: 0.9, vel: 0 });
      s.hit('bass', I.bass808(v2 ? [[0, N(c, -2) + 12], [s.beat * 0.3, N(c, -2)]] : N(c, -2), { dur: s.beat * 1.2 }), s.t(bar, 1.5), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808([[0, N(c, -2)], [s.beat * 0.5, nxt]], { dur: s.beat * 0.9, glide: 0.1 }), s.t(bar, 3), { gain: 0.75, vel: 0 });
      padBar(bar, 0.35, 2200);
      if (v2) for (const b of [0.5, 1.5, 2.5, 3.5]) s.addM('music', I.ghanti({ f: 2350, decay: 0.5 }), s.t(bar, b), 0.25, 0.4);
    };
    s.eachBar(['drop'], (bar, i) => drop(bar, i, false));
    const d2 = s.section('drop2');
    for (const ph of legato(hook.filter((x) => x.bar < 4), (d) => N(d, 1), s, { barOffset: d2.start })) s.addM('lead', I.shehnai(ph.pitch, { dur: ph.end - ph.start - 0.02 }), ph.start, 0.4, -0.05);
    s.eachBar(['drop2'], (bar, i) => drop(bar, i, true));
    const br = s.section('break');
    s.addM('lead', I.shehnai([[0, N(4)], [s.beat * 3, N(2)], [s.beat * 4, N(1)], [s.beat * 6, N(0)]], { dur: s.barLen * 2 - 0.2 }), s.t(br.start), 0.45);
    s.eachBar(['break'], (bar, i) => {
      padBar(bar, 0.35, 1000);
      for (const [b, v] of [[0, 0.9], [1.5, 0.6]]) s.hit('drums', I.dholBass({ v }), s.t(bar, b), { gain: 0.6 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
      if (i === 0) s.addM('music', I.bell(mtofSafe(N(0, -1)), { decay: 4 }), s.t(bar, 0), 0.4);
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.3 },
      drums: { gain: 0.9, rev: 0.1, eq: [['ls', 140, 0.7, -3]], comp: { thr: -16, ratio: 3, att: 0.004, rel: 0.1 } },
      bass: { gain: 0.22, lp: 500 },
      music: { gain: 0.6, rev: 0.3, hp: 180 },
      lead: { gain: 0.5, rev: 0.3, dly: 0.15, hp: 300 },
      fx: { gain: 0.22, rev: 0.25 },
    }, { rev: { room: 0.8, damp: 0.45, gain: 0.85 }, dly: { time: (60 / 145) * 0.75, feedback: 0.3, gain: 0.55 } });
  },
};
function mtofSafe(m) { return 440 * Math.pow(2, (m - 69) / 12); }
