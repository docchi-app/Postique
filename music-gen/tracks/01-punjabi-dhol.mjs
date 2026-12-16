// Bollywood/Punjabi pop: dhol chaal (triplet shuffle) + tumbi riff + 808 + supersaw hook.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 57, SC = SCALES.minor; // A minor
const PROG = [0, 6, 5, 6]; // i VII VI VII
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'punjabi-dhol-bounce', title: 'Dhol Bounce', vibe: 'Bollywood/Punjabi pop', bpm: 100, key: 'A minor', seed: 101,
  sections: [
    { name: 'intro', bars: 4, energy: 0.3 }, { name: 'verse', bars: 4, energy: 0.55 }, { name: 'build', bars: 2, energy: 0.7 },
    { name: 'drop', bars: 8, energy: 1 }, { name: 'break', bars: 4, energy: 0.45 },
  ],
  notes: 'Synthesized dhol (dagga + tilli) playing a bhangra chaal on a triplet grid, a tumbi riff (additive plucked string with twang), tuned 808 bass, clap backbeat and a supersaw hook made by the melody rules (A-A\'-A-B, chord tones on strong beats). Riser + reverse cymbal into the drop.',
  compose(s) {
    const r = s.r, st = (bar, step) => s.t(bar, step / 3); // triplet grid: 12 steps per bar
    const chord = (bar) => PROG[bar % 4];
    // tumbi riff (2 bars, triplet grid), generated from seed
    const rhythm = [[0, 2, 3, 5, 6, 8, 9, 11], [0, 3, 5, 6, 8, 9, 11]];
    const riff = [];
    let d = 7;
    for (let b = 0; b < 2; b++) {
      const pos = rhythm[b];
      pos.forEach((p, k) => {
        if (k === 0) d = b === 0 ? 7 : 9;
        else d = Math.max(4, Math.min(11, d + [-1, 1, -2, 2, 0, -1, 1][Math.floor(r() * 7)]));
        if (b === 1 && k === pos.length - 1) d = 6;
        riff.push({ b, p, d, acc: p % 3 === 0 });
      });
    }
    const playRiff = (bar, gain, oct = 1) => {
      for (const x of riff) if (x.b === bar % 2) s.hit('lead', I.tumbi(N(x.d, oct), { dur: 0.18 }), st(bar, x.p), { gain: gain * (x.acc ? 1 : 0.7), pan: 0.15, jitter: 0.002 });
    };
    // dhol chaal
    const chaal = (bar, g, full = true) => {
      const dagga = full ? [[0, 1], [5, 0.7], [6, 0.9], [11, 0.5]] : [[0, 0.8], [6, 0.6]];
      const tilli = [[2, 0.5], [3, 1], [5, 0.6], [8, 0.5], [9, 1], [11, 0.6]];
      for (const [p, v] of dagga) s.hit('drums', I.dholBass({ v }), st(bar, p), { gain: g, pan: -0.1 });
      for (const [p, v] of tilli) s.hit('drums', I.dholTreble({ v }), st(bar, p), { gain: g * 0.55, pan: 0.2 });
    };
    s.eachBar(['intro'], (bar, i) => {
      playRiff(bar, 0.5);
      for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k, -1), { dur: s.barLen * 0.95, cut: 700 + i * 250 }), s.t(bar, 0), 0.5);
      if (i >= 2) for (const p of [3, 9]) s.hit('drums', I.dholTreble({ v: 0.6 }), st(bar, p), { gain: 0.35, pan: 0.2 });
      if (i === 3) s.hit('drums', I.dholBass({ v: 0.8 }), st(bar, 11), { gain: 0.8 });
    });
    s.eachBar(['verse'], (bar, i) => {
      chaal(bar, 0.85, i % 2 === 1);
      playRiff(bar, 0.42);
      s.hit('bass', I.bass808(N(chord(bar), -2), { dur: s.beat * 1.5 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808(N(chord(bar), -2), { dur: s.beat * 1.2 }), s.t(bar, 2), { gain: 0.7, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', I.clap(), s.t(bar, b), { gain: 0.35, pan: 0 });
    });
    s.eachBar(['build'], (bar, i) => {
      for (let p = 0; p < 12; p++) {
        const x = (i * 12 + p) / 24;
        s.hit('drums', I.dholTreble({ v: 0.5 + 0.5 * x }), st(bar, p), { gain: 0.4 + 0.3 * x, pan: 0.2 });
        if (p % 3 === 0) s.hit('drums', I.dholBass({ v: 0.6 + 0.4 * x }), st(bar, p), { gain: 0.6 + 0.3 * x });
      }
      playRiff(bar, 0.38 + 0.1 * i);
      if (i === 1) for (let p = 6; p < 12; p++) s.hit('drums', I.dholBass({ v: 0.9 }), st(bar, p), { gain: 0.7 });
    });
    const bs = s.section('build');
    s.addM('fx', I.riser(bs.bars * s.barLen), s.t(bs.start), 0.35);
    s.addM('fx', I.revCymbal(s.beat * 2), s.t(bs.end) - s.beat * 2, 0.4);
    const ds = s.section('drop');
    s.addM('fx', I.impact(), s.t(ds.start), 0.6); s.addM('fx', I.crash(), s.t(ds.start), 0.35, 0.2);
    s.addM('fx', I.crash(), s.t(ds.start + 4), 0.25, -0.2);
    // hook melody (8 bars) on supersaw lead
    const hook = melody(r, { chords: (b) => PROG[b % 4], cells: CELLS.pop, lo: 5, hi: 12, start: 7, end: 7 });
    s.eachBar(['drop'], (bar, i) => {
      chaal(bar, 1, true);
      playRiff(bar, 0.32, 1);
      s.pump.push(s.t(bar, 0), s.t(bar, 2));
      s.hit('kick', I.kick808(48, { decay: 0.25, punch: 2.8 }), s.t(bar, 0), { gain: 0.9, vel: 0 });
      s.hit('kick', I.kick808(48, { decay: 0.25, punch: 2.8 }), s.t(bar, 2), { gain: 0.8, vel: 0 });
      const c = chord(bar), b0 = N(c, -2);
      s.hit('bass', I.bass808(b0, { dur: s.beat * 1.6 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      s.hit('bass', I.bass808(b0, { dur: s.beat * 0.3 }), st(bar, 5), { gain: 0.6, vel: 0 });
      s.hit('bass', I.bass808(b0, { dur: s.beat * 1.3 }), s.t(bar, 2), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808([[0, b0], [s.beat * 0.2, N(chord(bar + 1), -2)]], { dur: s.beat * 0.6 }), st(bar, 11), { gain: 0.6, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', I.clap(), s.t(bar, b), { gain: 0.5, pan: 0 });
      for (let p = 0; p < 12; p++) s.hit('drums', I.shaker(), st(bar, p), { gain: p % 3 === 2 ? 0.22 : 0.12, pan: -0.3 });
      // chords
      for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen * 0.95 }), s.t(bar, 0), 0.5);
      for (const nt of hook.filter((x) => x.bar === i)) s.addSt('lead2', I.supersaw(N(nt.d), { dur: nt.dur * s.beat * 0.9, voices: 3, detune: 0.12, cut: 3200, cutEnv: 3000, cutDecay: 0.15, att: 0.005, rel: 0.1, seed: 11 }), s.t(bar, nt.beat), 0.6);
    });
    s.eachBar(['break'], (bar, i) => {
      playRiff(bar, 0.45);
      for (const [p, v] of [[0, 1], [6, 0.8]]) s.hit('drums', I.dholBass({ v }), st(bar, p), { gain: 0.8 });
      if (i < 3) for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k, -1), { dur: s.barLen * 0.95, cut: 900 }), s.t(bar, 0), 0.45);
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.5 },
      drums: { gain: 1, rev: 0.12, eq: [['ls', 140, 0.7, -3]], comp: { thr: -16, ratio: 3, att: 0.005, rel: 0.1 } },
      bass: { gain: 0.21, pump: 0.3, lp: 400 },
      music: { gain: 0.7, rev: 0.3, pump: 0.6, hp: 200 },
      lead: { gain: 0.9, rev: 0.2, dly: 0.12, hp: 300 },
      lead2: { gain: 1.3, rev: 0.25, dly: 0.2, hp: 250, pump: 0.3 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.7, damp: 0.5, gain: 0.9 }, dly: { time: (60 / 100) * 0.75, feedback: 0.3, gain: 0.7 }, pumpTimes: s.pump, pump: { depth: 0.8, recover: 0.22 } });
  },
};
