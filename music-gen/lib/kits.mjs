// Postique beats generator: recorded CC0 kits built on lib/sampler.mjs (round-robin variants, tuning).
import { shot, layer } from './sampler.mjs';
import * as I from './inst.mjs';

let rr = 0;
const pick = (a) => a[rr++ % a.length];

// Tabla (mmiron "tabla bols", dayan tuned near C#4). tune = semitones to move Sa (e.g. +1 for D).
export function tabla(stroke, { tune = 0, v = 1 } = {}) {
  const o = { semis: tune, gain: v };
  switch (stroke) {
    case 'na': return shot(pick(['tabla_na', 'tabla_na', 'tabla_tas']), o);
    case 'na_open': return shot('tabla_na_open', o);
    case 'tin': return shot('tabla_na_sharp', o);
    case 'tun': return shot('tabla_tun', { ...o, maxDur: 1.2, fade: 0.3 });
    case 'te': return shot(pick(['tabla_te', 'tabla_te2']), o);
    case 're': return shot('tabla_re', o);
    case 'ke': return shot('tabla_ke', { gain: v });
    case 'ghe': return shot(pick(['tabla_ghe_short', 'tabla_ghe_high']), { gain: v, maxDur: 0.7, fade: 0.2 });
    case 'ghe_long': return shot(pick(['tabla_ghe', 'tabla_ghe_low']), { gain: v, maxDur: 1.5, fade: 0.4 });
    case 'dha': return layer(shot('tabla_na', o), shot(pick(['tabla_ghe_short', 'tabla_ghe_high']), { gain: v * 0.8, maxDur: 0.7, fade: 0.2 }));
    case 'dhin': return layer(shot('tabla_na_sharp', o), shot('tabla_ghe_short', { gain: v * 0.8, maxDur: 0.6, fade: 0.2 }));
    case 'dhec': return shot('tabla_dhec', { gain: v });
    default: throw new Error('tabla stroke ' + stroke);
  }
}

// Dhol built from recorded dholak strokes: bass = dholak bass stroke pitched down + bass-skin layer; treble = "tak" strokes.
export function dhol(stroke, { v = 1, weight = 1 } = {}) {
  if (stroke === 'bass') return layer(shot(pick(['dholak_bass', 'dholak_bass2']), { semis: -3, gain: v }), shot('dholak_skin', { semis: 2, gain: v * 0.55 * weight, maxDur: 0.5, fade: 0.2 }));
  if (stroke === 'tak') return shot(pick(['dholak_tak', 'dholak_tak2', 'dholak_tak3', 'dholak_tak4']), { semis: 1, gain: v });
  if (stroke === 'both') return layer(dhol('bass', { v, weight }), dhol('tak', { v: v * 0.8 }));
  throw new Error('dhol stroke ' + stroke);
}

// Bells: recorded temple bell and ghanta rings; small aarti ringing = short ghanta strikes.
export const templeBell = ({ v = 1, which = 'temple_bell' } = {}) => shot(which, { gain: v });
export const ghanta = ({ v = 1, len = 0.6 } = {}) => shot(pick(['ghanta', 'ghanta2']), { gain: v, semis: (rr % 3 - 1) * 0.08, maxDur: len, fade: len * 0.5 });

// Punchy pop drums shared by the round-2 tracks (EDM-reference punch): 808 body + click kick, clap+snare layer.
export const punchKick = (f0 = 50) => layer(I.kickPunch({ f0, decay: 0.28, click: 1, drive: 2.4 }), I.kick808(f0, { decay: 0.35, punch: 2.4, click: 0.2, drive: 1.5 }).map((x) => x * 0.6));
export const bigClap = () => layer(I.clap({ decay: 0.16 }), I.snare({ decay: 0.14, snap: 1.1 }).map((x) => x * 0.6));
