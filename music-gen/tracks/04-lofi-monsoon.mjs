// Lo-fi/chill: monsoon rain, slow swung beat with tabla touches, Kafi (dorian) keys and a bansuri melody.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, legato, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';
import { wobble } from '../lib/dsp.mjs';

const ROOT = 62, SC = SCALES.dorian; // D Kafi / dorian
const PROG = [0, 3, 6, 4]; // i9 IV9 bVII v
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'lofi-monsoon-window', title: 'Monsoon Window', vibe: 'Lo-fi/chill', bpm: 72, key: 'D dorian (Kafi)', seed: 404, swing: 0.22,
  sections: [{ name: 'intro', bars: 2, energy: 0.25 }, { name: 'groove', bars: 6, energy: 0.55 }, { name: 'melody', kind: 'drop', bars: 6, energy: 0.7 }],
  notes: 'Rain bed (filtered noise + random droplets), lazy swung kick/rim/shaker with tabla "na" and bayan glides as fills, FM keys on i9-IV9-bVII-v in raag Kafi (dorian) with tape wobble, warm pad, sub bass, and a bansuri melody (sine + breath noise, vibrato, meend glides) in the last section.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    s.addM('fx', I.rain(s.length + 2), 0, 1);
    s.addM('fx', I.vinyl(s.length + 2, { seed: 4 }), 0, 0.6);
    const keys = (bar, hits) => {
      const c = chord(bar), vo = [N(c, -2) + 12, N(c + 2, -1), N(c + 4, -1), N(c + 6, -1), N(c + 8, -1)];
      for (const [b, d] of hits) vo.forEach((m, k) => s.addSt('keys', I.epiano(m, { dur: d * s.beat, v: 0.4 + 0.1 * r() }), s.t(bar, b) + k * 0.018, 0.32));
    };
    const padBar = (bar, g) => { const c = chord(bar); for (const k of [0, 2, 4, 6]) s.addSt('music', I.pad(N(c + k, -1), { dur: s.barLen, cut: 1100 }), s.t(bar, 0), g); };
    s.eachBar(['intro'], (bar) => { keys(bar, [[0, 3.9]]); padBar(bar, 0.3); });
    const groove = (bar, i, mel) => {
      const K = (b, g = 1) => s.hit('drums', I.kickLofi(), s.t(bar, b), { gain: g, jitter: 0.005 });
      K(0); K(2.5, 0.8); if (i % 2) K(3.25, 0.5);
      for (const b of [1, 3]) { s.hit('drums', I.rim(), s.t(bar, b), { gain: 0.35, pan: -0.15 }); s.hit('drums', I.snare({ lpf: 3500, decay: 0.25, snap: 0.6 }), s.t(bar, b) + 0.01, { gain: mel ? 0.45 : 0.3 }); }
      for (let k = 0; k < 8; k++) s.hit('drums', I.shaker({ decay: 0.05 }), s.t(bar, k / 2 + 0.25), { gain: 0.14, pan: 0.35, vel: 0.4 });
      s.hit('drums', I.tablaDayan(N(0, 0) > 0 ? 293.66 : 293.66, { stroke: 'na', v: 0.7 }), s.t(bar, 1.75), { gain: 0.35, pan: 0.25 });
      if (i % 2 === 1) s.hit('drums', I.tablaBayan({ f0: 92, glide: 0.6 }), s.t(bar, 3.5), { gain: 0.6, pan: -0.2 });
      const c = chord(bar);
      s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 2.2, drive: 1.2, rel: 0.1 }), s.t(bar, 0), { gain: 0.8, vel: 0 });
      s.hit('bass', I.subBass(N(c + 4, -3), { dur: s.beat * 1, drive: 1.2, rel: 0.1 }), s.t(bar, 2.5), { gain: 0.6, vel: 0 });
      keys(bar, [[0, 1.4], [1.5, 1], [2.75, 1.2]]);
      padBar(bar, 0.22);
    };
    s.eachBar(['groove'], (bar, i) => groove(bar, i, false));
    const ms = s.section('melody');
    const mel = melody(r, { chords: chord, cells: CELLS.long, bars: 6, lo: 0, hi: 8, start: 4, end: 0, motifBars: 2 });
    for (const ph of legato(mel, (d) => N(d, 1), s, { barOffset: ms.start })) s.addM('lead', I.bansuri(ph.pitch, { dur: ph.end - ph.start }), ph.start, 0.7, 0.1);
    s.eachBar(['melody'], (bar, i) => groove(bar, i, true));
  },
  mix(s) {
    wobble(s.b('keys'), { depthMs: 1.8, rate: 0.4 });
    return mixdown(s, {
      drums: { gain: 1, rev: 0.12, lp: 8000, comp: { thr: -20, ratio: 3, att: 0.008, rel: 0.12 } },
      bass: { gain: 0.2, lp: 280 },
      keys: { gain: 1.7, rev: 0.3, lp: 4500, hp: 120 },
      music: { gain: 0.6, rev: 0.4, hp: 200 },
      lead: { gain: 0.38, rev: 0.4, dly: 0.2, hp: 300 },
      fx: { gain: 0.07, hp: 300 },
    }, { rev: { room: 0.85, damp: 0.55, gain: 0.85, lp: 6000 }, dly: { time: (60 / 72) * 0.75, feedback: 0.35, gain: 0.5, lp: 3000 } });
  },
  masterEq: [['ls', 110, 0.7, -1], ['hs', 9000, 0.7, -3]],
};
