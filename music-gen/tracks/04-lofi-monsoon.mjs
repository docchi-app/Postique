// Lo-fi/chill: monsoon rain, slow swung beat with tabla touches, Kafi (dorian) keys and a bansuri melody.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';
import * as KT from '../lib/kits.mjs';

const ROOT = 62, SC = SCALES.dorian; // D Kafi / dorian
const PROG = [0, 3, 6, 4]; // i9 IV9 bVII v
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'lofi-monsoon-window', title: 'Monsoon Window', vibe: 'Lo-fi/chill', bpm: 92, key: 'D dorian (Kafi)', seed: 414, swing: 0.2,
  sections: [{ name: 'intro', bars: 2, energy: 0.4 }, { name: 'groove', bars: 6, energy: 0.65 }, { name: 'melody', kind: 'drop', bars: 8, energy: 0.8 }],
  changes: 'Round 2: 72 → 92 BPM, melody section reached at 18 s (was 27 s), 47 s → 42 s. Tabla is now recorded CC0 strokes; crisper drums (punchy kick, bright snare + clap instead of rim + dull snare, sharper shaker).',
  notes: 'Rain bed (filtered noise + random droplets), swung punchy kick, crisp snare + clap and shaker with recorded CC0 tabla na/te and bayan ghe fills, FM keys on i9-IV9-bVII-v in raag Kafi (dorian) with tape wobble, warm pad, sub bass, and a bansuri melody (sine + breath noise, vibrato, meend glides) in the last section.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    s.addM('fx', I.rain(s.length + 2), 0, 1);
    s.addM('fx', I.vinyl(s.length + 2, { seed: 4 }), 0, 0.6);
    const keys = (bar, hits) => {
      const c = chord(bar), vo = [N(c, -2) + 12, N(c + 2, -1), N(c + 4, -1), N(c + 6, -1), N(c + 8, -1)];
      for (const [b, d] of hits) vo.forEach((m, k) => s.addSt('keys', I.epiano(m, { dur: d * s.beat, v: 0.4 + 0.1 * r() }), s.t(bar, b) + k * 0.018, 0.32));
    };
    const padBar = (bar, g) => { const c = chord(bar); for (const k of [0, 2, 4, 6]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut: 1100 }), s.t(bar, 0), g); };
    s.eachBar(['intro'], (bar, i) => { keys(bar, [[0, 3.9]]); padBar(bar, 0.3); for (let k = 0; k < 8; k++) s.hit('drums', I.shaker({ decay: 0.05 }), s.t(bar, k / 2 + 0.25), { gain: 0.1 + 0.04 * i, pan: 0.35, vel: 0.4 }); if (i === 1) s.hit('drums', I.snare({ lpf: 11000, decay: 0.15, snap: 1.2 }), s.t(bar, 3), { gain: 0.4 }); });
    const groove = (bar, i, mel) => {
      const K = (b, g = 1) => s.hit('drums', I.kick808(52, { decay: 0.25, punch: 2.6, click: 0.6, drive: 2.2 }), s.t(bar, b), { gain: g, jitter: 0.003 });
      K(0); K(2.5, 0.8); if (i % 2) K(3.25, 0.5);
      for (const b of [1, 3]) { s.hit('drums', I.snare({ lpf: 11000, decay: 0.15, tone: 200, snap: 1.2 }), s.t(bar, b) + 0.006, { gain: mel ? 0.6 : 0.5 }); s.hit('drums', I.clap({ decay: 0.1 }), s.t(bar, b) + 0.006, { gain: 0.22 }); }
      for (let k = 0; k < 8; k++) s.hit('drums', I.shaker({ decay: 0.05 }), s.t(bar, k / 2 + 0.25), { gain: 0.14, pan: 0.35, vel: 0.4 });
      s.hit('tabla', KT.tabla('na', { tune: 1 }), s.t(bar, 1.75), { gain: 0.5, pan: 0.25 }); s.hit('tabla', KT.tabla('te', { tune: 1 }), s.t(bar, 3.75), { gain: 0.35, pan: 0.25 });
      if (i % 2 === 1) s.hit('tabla', KT.tabla('ghe_long'), s.t(bar, 3.5), { gain: 0.6, pan: -0.2 });
      const c = chord(bar);
      s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 2.2, drive: 1.2, rel: 0.1 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.subBass(N(c + 4, -3), { dur: s.beat * 1, drive: 1.2, rel: 0.1 }), s.t(bar, 2.5), { gain: 0.6, vel: 0 });
      keys(bar, [[0, 1.4], [1.5, 1], [2.75, 1.2]]);
      padBar(bar, 0.22);
    };
    s.eachBar(['groove'], (bar, i) => groove(bar, i, false));
    const ms = s.section('melody');
    const mel = melody(r, { chords: chord, cells: CELLS.long, bars: 8, lo: 0, hi: 8, start: 4, end: 0, motifBars: 2 });
    for (const ph of legato(mel, (d) => N(d, 1), s, { barOffset: ms.start })) s.addM('lead', I.bansuri(ph.pitch, { dur: ph.end - ph.start }), ph.start, 0.7, 0.1);
    s.eachBar(['melody'], (bar, i) => groove(bar, i, true));
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.8, rate: 0.4 });
    return mixdown(s, {
      tabla: { gain: 0.5, rev: 0.25, lp: 9000 },
      drums: { gain: 1, rev: 0.12, lp: 14000, comp: { thr: -20, ratio: 3, att: 0.008, rel: 0.12 } },
      bass: { gain: 0.2, lp: 280 },
      keys: { gain: 1.7, rev: 0.3, lp: 4500, hp: 120 },
      music: { gain: 0.6, rev: 0.4, hp: 200 },
      lead: { gain: 0.38, rev: 0.4, dly: 0.2, hp: 300 },
      fx: { gain: 0.07, hp: 300 },
    }, { rev: { room: 0.85, damp: 0.55, gain: 0.85, lp: 6000 }, dly: { time: (60 / 92) * 0.75, feedback: 0.35, gain: 0.5, lp: 3000 } });
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 10000, 0.7, -1]],
};
