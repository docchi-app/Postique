// Lo-fi/chill: swung boom-bap, warm FM keys on maj7/min7 chords with tape wobble, vinyl, sitar melody.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';
import * as K from '../lib/kits.mjs';

const ROOT = 60, SC = SCALES.major; // C major
const PROG = [3, 2, 1, 0]; // IVmaj7 iii7 ii7 Imaj7
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'lofi-chai-break', title: 'Chai Break', vibe: 'Lo-fi/chill', bpm: 90, key: 'C major', seed: 313, swing: 0.22,
  sections: [{ name: 'intro', bars: 2, energy: 0.45 }, { name: 'groove', bars: 8, energy: 0.7 }, { name: 'melody', kind: 'drop', bars: 6, energy: 0.8 }],
  changes: 'Round 2: 82 → 90 BPM, intro 4 → 2 bars (the beat starts at 5 s, was 12 s), 47 s → 43 s. Crisper drums: brighter snare + clap layer, sharper hats, punchier kick, less top-end roll-off; recorded CC0 tabla te/re fills.',
  notes: 'Swung (22%) boom-bap with a punchy saturated kick, crisp snare + clap and bright hats; FM electric piano on IVmaj7-iii7-ii7-Imaj7 with added 9ths, run through tape wow/flutter; vinyl crackle bed; round sub bass; a sparse sitar melody from the rules for the last section. Recorded CC0 tabla te/re/ke fills between snares.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const keys = (bar, g, cut = false) => {
      const c = chord(bar), v = [N(c, -1), N(c + 2, -1) + 0, N(c + 4, -1), N(c + 6, -1), N(c + 8, -1)];
      const voicing = [v[0] - 12, v[1], v[3], v[4], v[2] + 12];
      const hits = cut ? [[0, 3.8]] : [[0, 1.6], [1.75, 0.6], [2.5, 1.4]];
      for (const [b, d] of hits) voicing.forEach((m, k) => s.addSt('keys', I.epiano(m, { dur: d * s.beat, v: 0.45 + 0.1 * r() }), s.t(bar, b) + k * 0.012, k === 0 ? 0.4 : 0.32));
    };
    s.addM('fx', I.vinyl(s.length + 2), 0, 1);
    s.eachBar(['intro'], (bar, i) => {
      keys(bar, 1, true);
      { // muffled "next room" drums
        for (const [b, g] of [[0, 1], [1.75, 0.6], [2.5, 0.85]]) s.hit('drumsLP', I.kickLofi(), s.t(bar, b), { gain: g });
        for (const b of [1, 3]) s.hit('drumsLP', I.snare({ lpf: 4000, decay: 0.2 }), s.t(bar, b), { gain: 0.6 });
      }
    });
    const groove = (bar, i, alt) => {
      const KK = (b, g = 1) => s.hit('drums', I.kick808(52, { decay: 0.25, punch: 2.6, click: 0.6, drive: 2.2 }), s.t(bar, b), { gain: 0.9 * g, jitter: 0.003 });
      KK(0); KK(1.75, 0.6); KK(2.5, 0.85); if (i % 2 === 1) KK(3.75, 0.5);
      for (const b of [1, 3]) { s.hit('drums', I.snare({ lpf: 11000, decay: 0.16, tone: 190, snap: 1.2 }), s.t(bar, b) + 0.006, { gain: 0.6, jitter: 0.004 }); s.hit('drums', I.clap({ decay: 0.1 }), s.t(bar, b) + 0.006, { gain: 0.25 }); }
      s.hit('tabla', K.tabla(i % 2 ? 're' : 'te', { tune: -1 }), s.t(bar, 1.5), { gain: 0.35, pan: 0.3 }); if (i % 2) s.hit('tabla', K.tabla('ke'), s.t(bar, 3.25), { gain: 0.3, pan: -0.3 });
      for (let k = 0; k < 8; k++) s.hit('drums', I.hat({ decay: 0.028, tone: 1.05, metal: 0.4 }), s.t(bar, k / 2 + (k % 2 ? 0 : 0)), { gain: k % 2 ? 0.14 : 0.22, pan: 0.3, jitter: 0.006, vel: 0.35 });
      if (alt) for (let k = 0; k < 4; k++) s.hit('drums', I.rim(), s.t(bar, k + 0.75), { gain: 0.15, pan: -0.3 });
      const c = chord(bar);
      s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 1.4, drive: 1.2, rel: 0.08 }), s.t(bar, 0), { gain: 0.85, vel: 0 });
      s.hit('bass', I.subBass(N(c + (alt ? 4 : 0), -2), { dur: s.beat * 0.9, drive: 1.2, rel: 0.08 }), s.t(bar, 2.5), { gain: 0.7, vel: 0 });
      if (alt) s.hit('bass', I.subBass(N(c - 1, -2), { dur: s.beat * 0.4, drive: 1.2 }), s.t(bar, 3.5), { gain: 0.55, vel: 0 });
      keys(bar, 1);
    };
    s.eachBar(['groove'], (bar, i) => groove(bar, i, false));
    const ms = s.section('melody');
    const mel = melody(r, { chords: chord, cells: CELLS.sparse, bars: 6, lo: 2, hi: 9, start: 4, end: 0 });
    for (const nt of mel) s.addM('lead', I.sitar(r() < 0.35 ? [[0, N(nt.d + 1)], [0.06, N(nt.d)]] : N(nt.d), { dur: nt.dur * s.beat * 0.95, v: 0.9 }), s.t(ms.start + nt.bar, nt.beat), 0.6, -0.15);
    s.eachBar(['melody'], (bar, i) => groove(bar, i, true));
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.6, rate: 0.5 });
    wobble(s.b('lead'), { depthMs: 1.2, rate: 0.5 });
    return mixdown(s, {
      drums: { gain: 1, rev: 0.08, lp: 14000, comp: { thr: -20, ratio: 3, att: 0.003, rel: 0.1 } },
      tabla: { gain: 2.3, rev: 0.2, lp: 9000 },
      bass: { gain: 0.2, lp: 300 },
      keys: { gain: 1.8, rev: 0.25, lp: 5000, hp: 120 },
      lead: { gain: 0.9, rev: 0.3, dly: 0.18, hp: 250, lp: 6000 },
      fx: { gain: 2.2 },
      drumsLP: { gain: 0.4, lp: 700, hp: 60 },
    }, { rev: { room: 0.75, damp: 0.6, gain: 0.8, lp: 6000 }, dly: { time: (60 / 90) * 0.75, feedback: 0.35, gain: 0.5, lp: 2500 } });
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 10000, 0.7, -1]],
};
