// Bollywood/Punjabi pop: 104 BPM Punjabi hip-hop. Hard 808 + clap, recorded CC0 dhol accents, tumbi riff, bansuri hook, stop-time into the drop.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 52, SC = SCALES.minor; // E minor
const PROG = [0, 5, 3, 4]; // i VI iv v
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'punjabi-desi-swag', title: 'Desi Swag', vibe: 'Bollywood/Punjabi pop', bpm: 104, key: 'E minor', seed: 909,
  sections: [{ name: 'intro', bars: 2, energy: 0.55 }, { name: 'verse', bars: 4, energy: 0.75 }, { name: 'drop', bars: 8, energy: 1 }, { name: 'drop2', kind: 'drop', bars: 4, energy: 0.95 }],
  changes: 'New in round 2: an extra Punjabi track for more choice.',
  notes: 'Punjabi hip-hop at 104 BPM: hard 808 slides and a layered clap/snare backbeat, recorded CC0 dholak strokes as dhol accents, a synthesized tumbi riff on a 16th grid, and a bansuri (algoza-style) hook from the melody rules. The verse ends with a one-beat stop before the drop.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const pos = [[0, 2, 3, 6, 8, 10, 11, 14], [0, 3, 4, 6, 8, 11, 12, 14]], riff = [];
    let d = 7;
    for (let b = 0; b < 2; b++) pos[b].forEach((p, k) => {
      if (k === 0) d = 7; else d = Math.max(3, Math.min(11, d + [-1, 1, -2, 2, 0, -1, 1, 3][Math.floor(r() * 8)]));
      if (b === 1 && k === pos[b].length - 1) d = 4;
      riff.push({ b, p, d });
    });
    const tumbi = (bar, g, oct = 1) => { for (const x of riff) if (x.b === bar % 2) s.hit('lead', I.tumbi(N(x.d, oct), { dur: 0.12 }), s.t(bar, x.p / 4), { gain: g * (x.p % 4 === 0 ? 1 : 0.75), pan: 0.15, jitter: 0.002 }); };
    const dholFill = (bar, g) => {
      for (const [b, v] of [[0, 1], [0.75, 0.7], [2, 0.9], [2.75, 0.7]]) s.hit('dhol', K.dhol('bass', { v }), s.t(bar, b), { gain: g, pan: -0.1 });
      for (const [b, v] of [[0.5, 0.6], [1.5, 1], [2.25, 0.5], [3.5, 1], [3.75, 0.6]]) s.hit('dhol', K.dhol('tak', { v }), s.t(bar, b), { gain: g * 0.6, pan: 0.2 });
    };
    const hats = (bar, roll) => {
      for (let k = 0; k < 8; k++) {
        if (roll && k === 7) { for (let q = 0; q < 4; q++) s.hit('drums', I.hat({ decay: 0.02 }), s.t(bar, 3.5 + q / 8), { gain: 0.12 + 0.03 * q, pan: 0.3 }); continue; }
        s.hit('drums', I.hat({ decay: 0.03 }), s.t(bar, k / 2), { gain: k % 2 ? 0.15 : 0.2, pan: 0.3 });
      }
    };
    const beat = (bar, i, stopLast = false) => {
      const c = chord(bar), b0 = N(c, -1), nx = N(chord(bar + 1), -1);
      for (const [b, g] of [[0, 1], [1.75, 0.7], [2.5, 0.85]]) s.hit('kick', K.punchKick(46), s.t(bar, b), { gain: g, vel: 0, jitter: 0 });
      for (const b of stopLast ? [1] : [1, 3]) s.hit('drums', K.bigClap(), s.t(bar, b), { gain: 0.65 });
      s.hit('bass', I.bass808(b0, { dur: s.beat * 1.6 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      if (!stopLast) s.hit('bass', I.bass808([[0, b0], [s.beat * 0.6, nx]], { dur: s.beat * 1.3, glide: 0.09 }), s.t(bar, 2.5), { gain: 0.8, vel: 0 });
      hats(bar, i % 2 === 1 && !stopLast);
      s.pump.push(s.t(bar, 0), s.t(bar, 1.75), s.t(bar, 2.5));
    };
    const pad = (bar, g, cut) => { for (const k of [0, 2, 4]) s.addSt('music', I.pad(N(chord(bar) + k), { dur: s.barLen, cut }), s.t(bar, 0), g); };
    s.eachBar(['intro'], (bar, i) => { tumbi(bar, 0.55); pad(bar, 0.35, 900 + 500 * i); if (i === 1) for (const b of [2, 2.5, 3, 3.25, 3.5, 3.75]) s.hit('dhol', K.dhol('tak', { v: 0.9 }), s.t(bar, b), { gain: 0.6, pan: 0.2 }); });
    s.eachBar(['verse'], (bar, i) => { beat(bar, i, i === 3); tumbi(bar, 0.45); pad(bar, 0.3, 1400); if (i % 2 === 1) dholFill(bar, 0.7); });
    const vs = s.section('verse'), ds = s.section('drop');
    s.addM('fx', I.riser(s.barLen, { f0: 500 }), s.t(vs.end - 1), 0.3);
    s.addM('fx', I.impact(), s.t(ds.start), 0.55); s.addM('fx', I.crash(), s.t(ds.start), 0.3, 0.2);
    const hook = melody(r, { chords: chord, cells: CELLS.pop, lo: 2, hi: 10, start: 7, end: 7 });
    for (const ph of legato(hook, (d) => N(d, 2), s, { barOffset: ds.start })) s.addM('lead2', I.bansuri(ph.pitch, { dur: ph.end - ph.start, glide: 0.06 }), ph.start, 0.7, -0.05);
    const d2 = s.section('drop2');
    for (const ph of legato(hook.filter((x) => x.bar < 4), (d) => N(d, 2), s, { barOffset: d2.start })) s.addM('lead2', I.bansuri(ph.pitch, { dur: ph.end - ph.start, glide: 0.06 }), ph.start, 0.6, 0.05);
    const drop = (bar, i) => { beat(bar, i); dholFill(bar, 1); tumbi(bar, 0.32, 1); pad(bar, 0.4, 2200); };
    s.eachBar(['drop'], drop);
    s.eachBar(['drop2'], (bar, i) => { drop(bar, i); tumbi(bar, 0.25, 2); if (i === 0) s.addM('fx', I.crash(), s.t(bar), 0.3, -0.2); });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.24 },
      dhol: { gain: 1.3, rev: 0.12, comp: { thr: -16, ratio: 3, att: 0.003, rel: 0.1 } },
      drums: { gain: 0.65, rev: 0.1, hp: 150 },
      bass: { gain: 0.22, lp: 500 },
      music: { gain: 0.6, rev: 0.3, hp: 200, pump: 0.5 },
      lead: { gain: 0.9, rev: 0.2, dly: 0.12, hp: 300 },
      lead2: { gain: 0.45, rev: 0.3, dly: 0.2, hp: 300 },
      fx: { gain: 0.3, rev: 0.2 },
    }, { rev: { room: 0.7, damp: 0.5, gain: 0.85 }, dly: { time: (60 / 104) * 0.75, feedback: 0.3, gain: 0.6 }, pumpTimes: s.pump, pump: { depth: 0.7, recover: 0.2 } });
  },
};
