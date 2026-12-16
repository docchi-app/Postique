// Bollywood/Punjabi pop: 124 BPM bhangra. Recorded dhol strokes (CC0) on a triplet chaal, tumbi riff, 808, four-on-the-floor drop.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 57, SC = SCALES.minor; // A minor
const PROG = [0, 6, 5, 6]; // i VII VI VII
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'punjabi-dhol-bounce', title: 'Dhol Bounce', vibe: 'Bollywood/Punjabi pop', bpm: 124, key: 'A minor', seed: 111,
  sections: [
    { name: 'intro', bars: 2, energy: 0.5 }, { name: 'verse', bars: 4, energy: 0.65 }, { name: 'build', bars: 2, energy: 0.8 },
    { name: 'drop', bars: 8, energy: 1 }, { name: 'break', bars: 2, energy: 0.6 }, { name: 'drop2', kind: 'drop', bars: 4, energy: 1 },
  ],
  changes: 'Round 2: 100 → 124 BPM bhangra, intro 4 → 2 bars, drop moved from 24 s to 15.5 s, 53 s → 43 s. Dhol is now recorded dholak strokes (CC0), pitched down and layered with a recorded bass skin. Punchier kick/clap and a four-on-the-floor drop.',
  notes: 'Recorded CC0 dholak strokes (bass + "tak") pitched into a dhol, playing a bhangra chaal on a triplet grid; a synthesized tumbi riff; tuned 808; layered clap + snare; four-on-the-floor kick in the drops; a supersaw hook from the melody rules.',
  compose(s) {
    const r = s.r, st = (bar, step) => s.t(bar, step / 3), chord = (bar) => PROG[bar % 4];
    const rhythm = [[0, 2, 3, 5, 6, 8, 9, 11], [0, 3, 5, 6, 8, 9, 11]], riff = [];
    let d = 7;
    for (let b = 0; b < 2; b++) rhythm[b].forEach((p, k) => {
      if (k === 0) d = b === 0 ? 7 : 9; else d = Math.max(4, Math.min(11, d + [-1, 1, -2, 2, 0, -1, 1][Math.floor(r() * 7)]));
      if (b === 1 && k === rhythm[b].length - 1) d = 6;
      riff.push({ b, p, d, acc: p % 3 === 0 });
    });
    const playRiff = (bar, gain) => { for (const x of riff) if (x.b === bar % 2) s.hit('lead', I.tumbi(N(x.d, 1), { dur: 0.15 }), st(bar, x.p), { gain: gain * (x.acc ? 1 : 0.7), pan: 0.15, jitter: 0.002 }); };
    const chaal = (bar, g, full = true) => {
      const bass = full ? [[0, 1], [5, 0.7], [6, 0.9], [11, 0.55]] : [[0, 0.9], [6, 0.7]];
      const tak = [[2, 0.55], [3, 1], [5, 0.6], [8, 0.55], [9, 1], [11, 0.65]];
      for (const [p, v] of bass) s.hit('dhol', K.dhol('bass', { v }), st(bar, p), { gain: g, pan: -0.1 });
      for (const [p, v] of tak) s.hit('dhol', K.dhol('tak', { v }), st(bar, p), { gain: g * 0.6, pan: 0.18 });
    };
    const four = (bar, g = 1) => { for (let b = 0; b < 4; b++) { s.hit('kick', K.punchKick(48), s.t(bar, b), { gain: g, vel: 0, jitter: 0 }); s.pump.push(s.t(bar, b)); } };
    const pads = (bar, g, cut = 2200) => { for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k, -1), { dur: s.barLen * 0.95, cut }), s.t(bar, 0), g); };
    s.eachBar(['intro'], (bar, i) => { playRiff(bar, 0.55); chaal(bar, 0.7, i === 1); pads(bar, 0.4, 900); });
    s.eachBar(['verse'], (bar, i) => {
      chaal(bar, 0.9, true); playRiff(bar, 0.45); pads(bar, 0.35, 1200);
      s.hit('kick', K.punchKick(48), s.t(bar, 0), { gain: 0.9, vel: 0 }); s.hit('kick', K.punchKick(48), s.t(bar, 2), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808(N(chord(bar), -2), { dur: s.beat * 1.5 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808(N(chord(bar), -2), { dur: s.beat * 1.2 }), s.t(bar, 2), { gain: 0.7, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', K.bigClap(), s.t(bar, b), { gain: 0.45 });
    });
    s.eachBar(['build'], (bar, i) => {
      for (let p = 0; p < 12; p++) {
        const x = (i * 12 + p) / 24;
        s.hit('dhol', K.dhol('tak', { v: 0.5 + 0.5 * x }), st(bar, p), { gain: 0.45 + 0.35 * x, pan: 0.18 });
        if (p % 3 === 0 || (i === 1 && p >= 6)) s.hit('dhol', K.dhol('bass', { v: 0.7 + 0.3 * x }), st(bar, p), { gain: 0.7 + 0.3 * x });
      }
      for (let k = 0; k < (i ? 16 : 8); k++) s.hit('drums', I.snare({ decay: 0.08 }), s.t(bar, k / (i ? 4 : 2)), { gain: 0.08 + 0.12 * (i + k / 16) });
      playRiff(bar, 0.45); pads(bar, 0.35, 1500 + 1500 * i);
    });
    const bs = s.section('build');
    s.addM('fx', I.riser(bs.bars * s.barLen), s.t(bs.start), 0.35);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 5, hi: 12, start: 7, end: 7 });
    const drop = (bar, i, sec) => {
      chaal(bar, 1, true); playRiff(bar, 0.32); four(bar, 1);
      const c = chord(bar), b0 = N(c, -2);
      s.hit('bass', I.bass808(b0, { dur: s.beat * 0.9 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      s.hit('bass', I.bass808(b0, { dur: s.beat * 0.4 }), st(bar, 5), { gain: 0.6, vel: 0 });
      s.hit('bass', I.bass808(b0, { dur: s.beat * 0.9 }), s.t(bar, 2), { gain: 0.8, vel: 0 });
      s.hit('bass', I.bass808([[0, b0], [s.beat * 0.2, N(chord(bar + 1), -2)]], { dur: s.beat * 0.6 }), st(bar, 11), { gain: 0.6, vel: 0 });
      for (const b of [1, 3]) s.hit('drums', K.bigClap(), s.t(bar, b), { gain: 0.6 });
      for (let b = 0; b < 4; b++) s.hit('drums', I.hat({ open: true, decay: 0.09 }), s.t(bar, b + 0.5), { gain: 0.16, pan: -0.3 });
      pads(bar, 0.45);
      for (const nt of hook.filter((x) => x.bar === i % 8)) s.addSt('lead2', I.supersaw(N(nt.d), { dur: nt.dur * s.beat * 0.9, voices: 3, detune: 0.12, cut: 3200, cutEnv: 3000, cutDecay: 0.15, att: 0.005, rel: 0.1, seed: 11 }), s.t(bar, nt.beat), 0.6);
      if (i === 0) { s.addM('fx', I.impact(), s.t(bar), 0.6); s.addM('fx', I.crash(), s.t(bar), 0.35, 0.2); }
      void sec;
    };
    s.eachBar(['drop'], (bar, i, sec) => drop(bar, i, sec));
    s.eachBar(['break'], (bar, i) => {
      playRiff(bar, 0.5); pads(bar, 0.4, 1000);
      for (const [p, v] of [[0, 1], [6, 0.8]]) s.hit('dhol', K.dhol('bass', { v }), st(bar, p), { gain: 0.85 });
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 3.5 }), s.t(bar, 0), { gain: 0.6, vel: 0 });
      if (i === 1) for (let p = 6; p < 12; p++) s.hit('dhol', K.dhol('tak', { v: 0.9 }), st(bar, p), { gain: 0.6, pan: 0.18 });
    });
    s.eachBar(['drop2'], (bar, i, sec) => drop(bar, i + 4, sec));
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.22 },
      dhol: { gain: 1.45, rev: 0.12, comp: { thr: -16, ratio: 3, att: 0.003, rel: 0.1 } },
      drums: { gain: 0.9, rev: 0.1, hp: 150 },
      bass: { gain: 0.2, pump: 0.3, lp: 400 },
      music: { gain: 0.7, rev: 0.3, pump: 0.6, hp: 200 },
      lead: { gain: 0.9, rev: 0.2, dly: 0.12, hp: 300 },
      lead2: { gain: 1.2, rev: 0.25, dly: 0.2, hp: 250, pump: 0.3 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.7, damp: 0.5, gain: 0.9 }, dly: { time: (60 / 124) * 0.75, feedback: 0.3, gain: 0.7 }, pumpTimes: s.pump, pump: { depth: 0.8, recover: 0.18 } });
  },
};
