// EDM/hype: future-house style. Four-on-the-floor, snare-roll build, sidechained supersaw drop + pluck hook.
import * as I from '../lib/inst.mjs';
import { SCALES, deg, melody, CELLS } from '../lib/song.mjs';
import { mixdown } from '../render.mjs';

const ROOT = 53, SC = SCALES.minor; // F minor
const PROG = [0, 5, 2, 6]; // i VI III VII
const N = (d, o = 0) => deg(ROOT, SC, d) + 12 * o;

export default {
  id: 'edm-neon-drop', title: 'Neon Drop', vibe: 'EDM/hype', bpm: 126, key: 'F minor', seed: 505,
  sections: [
    { name: 'intro', bars: 4, energy: 0.4 }, { name: 'build', bars: 4, energy: 0.75 }, { name: 'drop', bars: 8, energy: 1 }, { name: 'outro', bars: 4, energy: 0.6 },
  ],
  notes: 'Punchy synth kick on every beat, clap on 2 and 4, off-beat open hats; i-VI-III-VII supersaw chords (7 detuned band-limited saws) ducked by a kick sidechain; a pluck hook from the melody rules; off-beat sub bass. Build = snare roll from 8ths to 32nds, rising noise riser and a low-pass sweep opening on the chords, then impact + crash on the drop downbeat.',
  compose(s) {
    const r = s.r, chord = (bar) => PROG[bar % 4];
    const chordNotes = (c) => [N(c, -1), N(c + 2, -1), N(c + 4, -1), N(c, 0)];
    const kick = (bar, g = 1) => { for (let b = 0; b < 4; b++) { s.hit('kick', I.kickPunch(), s.t(bar, b), { gain: g, vel: 0, jitter: 0 }); s.pump.push(s.t(bar, b)); } };
    const hats = (bar, g = 1) => { for (let b = 0; b < 4; b++) { s.hit('drums', I.hat({ open: true, decay: 0.12 }), s.t(bar, b + 0.5), { gain: 0.28 * g, pan: 0.2 }); s.hit('drums', I.hat({ decay: 0.03 }), s.t(bar, b + 0.25), { gain: 0.12 * g, pan: -0.3 }); s.hit('drums', I.hat({ decay: 0.03 }), s.t(bar, b + 0.75), { gain: 0.12 * g, pan: -0.3 }); } };
    // intro: filtered chords, kick from bar 2
    s.eachBar(['intro'], (bar, i) => {
      for (const m of chordNotes(chord(bar))) s.addSt('music', I.supersaw(m, { dur: s.barLen * 0.98, cut: 500 + i * 250, att: 0.02, rel: 0.2 }), s.t(bar, 0), 0.45);
      hats(bar, 0.6);
      if (i >= 2) kick(bar, 0.85);
      else for (let b = 0; b < 4; b++) s.pump.push(s.t(bar, b));
    });
    const bs = s.section('build');
    s.eachBar(['build'], (bar, i) => {
      const x = i / 4;
      for (const m of chordNotes(chord(bar))) s.addSt('music', I.supersaw(m, { dur: s.barLen * 0.98, cut: 1500 + 1500 * i, att: 0.01, rel: 0.1 }), s.t(bar, 0), 0.4);
      const div = i < 2 ? 2 : i < 3 ? 4 : 8;
      for (let k = 0; k < 4 * div; k++) s.hit('drums', I.snare({ decay: 0.09 }), s.t(bar, k / div), { gain: 0.08 + 0.17 * (x + k / (16 * div)), pan: 0 });
      if (i < 3) for (let b = 0; b < 4; b++) { s.hit('kick', I.kickPunch(), s.t(bar, b), { gain: 0.7, vel: 0 }); s.pump.push(s.t(bar, b)); }
      s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.barLen * 0.9 }), s.t(bar, 0), { gain: 0.6 * (1 - x), vel: 0 });
    });
    s.addM('fx', I.riser(bs.bars * s.barLen, { f0: 200, f1: 10000 }), s.t(bs.start), 0.45);
    const ds = s.section('drop');
    s.addM('fx', I.impact(), s.t(ds.start), 0.7); s.addM('fx', I.crash(), s.t(ds.start), 0.4, 0.15); s.addM('fx', I.crash(), s.t(ds.start + 4), 0.3, -0.15);
    const hook = melody(r, { chords: chord, cells: CELLS.edm, lo: 4, hi: 12, start: 7, end: 7 });
    s.eachBar(['drop'], (bar, i) => {
      kick(bar, 1); hats(bar, 1);
      for (const b of [1, 3]) s.hit('drums', I.clap({ decay: 0.16 }), s.t(bar, b), { gain: 0.6 });
      const c = chord(bar);
      for (const m of chordNotes(c)) s.addSt('music', I.supersaw(m, { dur: s.barLen * 0.98, cut: 5000, att: 0.003, rel: 0.15 }), s.t(bar, 0), 0.45);
      for (let b = 0; b < 4; b++) s.hit('bass', I.subBass(N(c, -2), { dur: s.beat * 0.4, rel: 0.03 }), s.t(bar, b + 0.5), { gain: 0.9, vel: 0 });
      for (const nt of hook.filter((x) => x.bar === i)) {
        s.addSt('lead', I.pluck(N(nt.d), { dur: nt.dur * s.beat * 0.8, cutEnv: 6000 }), s.t(bar, nt.beat), 0.7);
        s.addSt('lead', I.pluck(N(nt.d, 1), { dur: nt.dur * s.beat * 0.8, cutEnv: 4000, seed: 9 }), s.t(bar, nt.beat), 0.25);
      }
    });
    s.eachBar(['outro'], (bar, i) => {
      kick(bar, 0.9); hats(bar, 0.8);
      if (i === 3) for (let k = 0; k < 8; k++) s.hit('drums', I.snare({ decay: 0.08 }), s.t(bar, 2 + k / 4), { gain: 0.15 + 0.03 * k });
      for (const m of chordNotes(chord(bar))) s.addSt('music', I.supersaw(m, { dur: s.barLen * 0.98, cut: 1600 - i * 250, att: 0.01, rel: 0.2 }), s.t(bar, 0), 0.4);
      for (let b = 0; b < 4; b++) s.hit('bass', I.subBass(N(chord(bar), -2), { dur: s.beat * 0.4, rel: 0.03 }), s.t(bar, b + 0.5), { gain: 0.6, vel: 0 });
    });
  },
  mix(s) {
    return mixdown(s, {
      kick: { gain: 0.2 },
      drums: { gain: 0.9, rev: 0.1, hp: 200 },
      bass: { gain: 0.3, lp: 300, pump: 0.5 },
      music: { gain: 1.0, rev: 0.25, hp: 180, pump: 0.85 },
      lead: { gain: 1.3, rev: 0.25, dly: 0.25, hp: 300, pump: 0.4 },
      fx: { gain: 0.22, rev: 0.25 },
    }, { rev: { room: 0.8, damp: 0.4, gain: 0.8, pump: 0.6 }, dly: { time: (60 / 126) * 0.75, feedback: 0.35, gain: 0.6 }, pumpTimes: s.pump, pump: { depth: 0.85, recover: 0.2 } });
  },
};
