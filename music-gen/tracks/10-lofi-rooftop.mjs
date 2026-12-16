// Lo-fi/chill: 94 BPM. Recorded CC0 tabla groove + recorded harmonium chords through tape wobble, crisp boom-bap, sitar melody.
import * as I from '../lib/inst.mjs';
import * as K from '../lib/kits.mjs';
import * as S from '../lib/sampler.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';

const ROOT = 61, SC = SCALES.dorian; // C# Kafi (dorian): the recorded dayan's own Sa
const PROG = [0, 3, 6, 4]; // i7 IV7 bVII v
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'lofi-rooftop-tabla', title: 'Rooftop Tabla', vibe: 'Lo-fi/chill', bpm: 94, key: 'C# dorian (Kafi)', seed: 1010, swing: 0.18,
  sections: [{ name: 'intro', bars: 2, energy: 0.45 }, { name: 'groove', bars: 6, energy: 0.7 }, { name: 'melody', kind: 'drop', bars: 8, energy: 0.8 }],
  changes: 'New in round 2: an extra lo-fi track built on the recorded tabla and harmonium.',
  notes: 'Recorded CC0 tabla (in its own tuning, Sa = C#) playing a soft keherwa with tirakita fills under a crisp swung kick/snare/clap and hats; recorded harmonium 7th chords low-passed with tape wobble; vinyl bed; sub bass; a synthesized sitar melody from the rules in the second half.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    s.addM('fx', I.vinyl(s.length + 2, { seed: 10 }), 0, 1);
    const T = (bar, b, st, g) => s.hit('tabla', K.tabla(st), s.t(bar, b), { gain: g, pan: 0.15, jitter: 0.005, vel: 0.2 });
    const tabla = (bar, i, g) => {
      T(bar, 0, 'dha', g); T(bar, 0.75, 'te', g * 0.5); T(bar, 1, 'na', g * 0.6); T(bar, 2, 'dhin', g * 0.8); T(bar, 2.5, 'ke', g * 0.6); T(bar, 3, 'na', g * 0.6);
      if (i % 2) [3.25, 3.5, 3.75].forEach((b, k) => T(bar, b, k === 1 ? 're' : 'te', g * 0.55));
    };
    const chords = (bar, g, hits) => { const c = chord(bar); for (const [b, d] of hits) for (const k of [0, 2, 4, 6]) s.addM('keys', S.harmonium(N(c + k, -1), { dur: d * s.beat - 0.05, att: 0.08 }), s.t(bar, b), g * (k === 0 ? 1 : 0.8), (k - 3) * 0.15); };
    const drums = (bar, i, full) => {
      for (const [b, g] of [[0, 1], [1.75, 0.6], [2.5, 0.85]]) s.hit('drums', I.kick808(52, { decay: 0.25, punch: 2.6, click: 0.6, drive: 2.2 }), s.t(bar, b), { gain: g, jitter: 0.003 });
      if (i % 2) s.hit('drums', I.kick808(52, { decay: 0.2, punch: 2.6, click: 0.6, drive: 2.2 }), s.t(bar, 3.75), { gain: 0.5 });
      for (const b of [1, 3]) { s.hit('drums', I.snare({ lpf: 11000, decay: 0.15, tone: 195, snap: 1.2 }), s.t(bar, b) + 0.006, { gain: 0.55 }); s.hit('drums', I.clap({ decay: 0.1 }), s.t(bar, b) + 0.006, { gain: 0.22 }); }
      for (let k = 0; k < (full ? 8 : 4); k++) s.hit('drums', I.hat({ decay: 0.028, tone: 1.05, metal: 0.4 }), s.t(bar, k * (full ? 0.5 : 1) + (full ? 0 : 0.5)), { gain: k % 2 ? 0.13 : 0.2, pan: 0.3, vel: 0.35 });
      const c = chord(bar);
      s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 1.5, drive: 1.2, rel: 0.08 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 0.9, drive: 1.2, rel: 0.08 }), s.t(bar, 2.5), { gain: 0.7, vel: 0 });
    };
    s.eachBar(['intro'], (bar, i) => { chords(bar, 0.5, [[0, 3.9]]); tabla(bar, i, 0.5); });
    s.eachBar(['groove'], (bar, i) => { chords(bar, 0.45, [[0, 1.5], [1.75, 0.7], [2.5, 1.4]]); tabla(bar, i, 0.55); drums(bar, i, true); });
    const ms = s.section('melody');
    const mel = melody(r, { chords: chord, cells: CELLS.sparse, bars: 8, lo: 2, hi: 9, start: 4, end: 0 });
    for (const nt of mel) s.addM('lead', I.sitar(r() < 0.35 ? [[0, N(nt.d + 1)], [0.06, N(nt.d)]] : N(nt.d), { dur: nt.dur * s.beat * 0.95, v: 0.9 }), s.t(ms.start + nt.bar, nt.beat), 0.6, -0.15);
    s.eachBar(['melody'], (bar, i) => { chords(bar, 0.4, [[0, 1.5], [1.75, 0.7], [2.5, 1.4]]); tabla(bar, i, 0.6); drums(bar, i, true); });
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.6, rate: 0.5 });
    wobble(s.b('lead'), { depthMs: 1.0, rate: 0.5 });
    return mixdown(s, {
      drums: { gain: 1, rev: 0.08, lp: 14000, comp: { thr: -20, ratio: 3, att: 0.003, rel: 0.1 } },
      tabla: { gain: 0.8, rev: 0.2, lp: 9000 },
      bass: { gain: 0.2, lp: 300 },
      keys: { gain: 0.45, rev: 0.25, lp: 3200, hp: 150 },
      lead: { gain: 0.9, rev: 0.3, dly: 0.18, hp: 250, lp: 7000 },
      fx: { gain: 2.2 },
    }, { rev: { room: 0.75, damp: 0.6, gain: 0.8, lp: 6000 }, dly: { time: (60 / 94) * 0.75, feedback: 0.35, gain: 0.5, lp: 2500 } });
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 10000, 0.7, -1]],
};
