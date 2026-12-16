// Postique beats generator: synthesized instruments (no samples).
// Each returns a mono Float32Array (or {L,R} for stereo voices) starting at the note onset.
import { SR, TAU, Biquad, SVF, sat, polyblep, mtof } from './dsp.mjs';

const len = (s) => Math.max(1, Math.round(s * SR));
const exp = Math.exp, sin = Math.sin;

// shared noise source (deterministic per call via seed)
function noiseGen(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x / 4294967296) * 2 - 1; }; }
let NSEED = 1;
export const resetNoise = (seed = 1) => { NSEED = seed; }; // per-track determinism, independent of render order
const noise = () => noiseGen(NSEED++);

// ---------------- drums ----------------
export function kick808(f0 = 50, { decay = 0.7, punch = 2.6, click = 0.5, drive = 1.6, dur } = {}) {
  const n = len(dur ?? decay * 4), o = new Float32Array(n), nz = noise();
  let ph = 0; const hp = new Biquad('hp', 1500);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f0 * (1 + (punch - 1) * exp(-t / 0.035));
    ph += TAU * f / SR;
    const a = exp(-t / decay) * Math.min(1, t / 0.0015);
    let y = sin(ph) * a;
    if (t < 0.006) y += hp.p(nz()) * click * (1 - t / 0.006);
    o[i] = sat(y, drive) * 0.9;
  }
  if (dur) for (let i = Math.max(0, n - len(0.03)); i < n; i++) o[i] *= (n - i) / len(0.03);
  return o;
}

export function kickPunch({ f0 = 52, decay = 0.32, click = 0.8, drive = 2.2 } = {}) {
  const n = len(decay * 3.5), o = new Float32Array(n), nz = noise();
  let ph = 0; const bp = new Biquad('bp', 3500, 0.8);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const f = f0 + 190 * exp(-t / 0.018) + 40 * exp(-t / 0.08);
    ph += TAU * f / SR;
    let y = sin(ph) * exp(-t / decay) * Math.min(1, t / 0.001);
    if (t < 0.01) y += bp.p(nz()) * click * exp(-t / 0.002);
    o[i] = sat(y, drive);
  }
  return o;
}

export function kickLofi() {
  const k = kick808(55, { decay: 0.22, punch: 2.2, click: 0.25, drive: 2.5 });
  const lp = new Biquad('lp', 2200);
  for (let i = 0; i < k.length; i++) k[i] = lp.p(k[i]);
  return k;
}

export function snare({ tone = 185, decay = 0.17, snap = 1, body = 0.6, lpf = 9000 } = {}) {
  const n = len(decay * 4), o = new Float32Array(n), nz = noise();
  const bp = new Biquad('bp', 4200, 0.6), hp = new Biquad('hp', 900), lp = new Biquad('lp', lpf);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p1 += TAU * tone * (1 + 0.3 * exp(-t / 0.01)) / SR; p2 += TAU * tone * 1.7 / SR;
    const b = (sin(p1) + 0.5 * sin(p2)) * exp(-t / 0.05) * body;
    const s = hp.p(bp.p(nz()) * 2 + nz() * 0.3) * exp(-t / decay) * snap;
    o[i] = lp.p(sat(b + s, 1.3)) * 0.8;
  }
  return o;
}

export function clap({ decay = 0.14, f = 1300, spread = 0.009 } = {}) {
  const n = len(decay * 4 + 0.04), o = new Float32Array(n), nz = noise();
  const bp = new Biquad('bp', f, 1.1), hp = new Biquad('hp', 500), lp = new Biquad('lp', 8000);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let e = 0;
    for (let k = 0; k < 3; k++) { const tk = t - k * spread; if (tk >= 0 && tk < spread) e = Math.max(e, exp(-tk / 0.003)); }
    const tl = t - 3 * spread; if (tl >= 0) e = Math.max(e, exp(-tl / decay));
    o[i] = lp.p(hp.p(bp.p(nz()))) * e * 2.2;
  }
  return o;
}

const METAL = [205.3, 304.4, 369.6, 522.7, 540, 800];
export function hat({ decay = 0.045, open = false, tone = 1, metal = 0.5 } = {}) {
  const d = open ? Math.max(decay, 0.28) : decay;
  const n = len(d * 4), o = new Float32Array(n), nz = noise();
  const hp = new Biquad('hp', 7000 * tone, 0.8), bp = new Biquad('bp', 10500 * tone, 0.7), hp2 = new Biquad('hp', 6000);
  const ph = METAL.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let m = 0;
    for (let k = 0; k < 6; k++) { ph[k] += METAL[k] * 1.6 * tone / SR; m += (ph[k] % 1) < 0.5 ? 1 : -1; }
    const x = bp.p(m / 6 * metal + nz() * (1 - metal * 0.5));
    o[i] = hp2.p(hp.p(x)) * exp(-t / d) * Math.min(1, t / 0.0008) * 1.3;
  }
  return o;
}

export function shaker({ decay = 0.06, f = 6500 } = {}) {
  const n = len(decay * 4 + 0.02), o = new Float32Array(n), nz = noise();
  const bp = new Biquad('bp', f, 0.9), hp = new Biquad('hp', 3000);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const e = t < 0.012 ? t / 0.012 : exp(-(t - 0.012) / decay);
    o[i] = hp.p(bp.p(nz())) * e * 1.4;
  }
  return o;
}

export function rim() {
  const n = len(0.08), o = new Float32Array(n), nz = noise(); let p = 0;
  const bp = new Biquad('bp', 2000, 3);
  for (let i = 0; i < n; i++) { const t = i / SR; p += TAU * 1650 / SR; o[i] = (sin(p) * 0.6 + bp.p(nz()) * 1.5) * exp(-t / 0.012); }
  return o;
}

export function crash({ decay = 1.6 } = {}) {
  const n = len(decay * 3), o = new Float32Array(n), nz = noise();
  const hp = new Biquad('hp', 4500), bp = new Biquad('bp', 7500, 0.5);
  const ph = METAL.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR; let m = 0;
    for (let k = 0; k < 6; k++) { ph[k] += METAL[k] * 2.3 / SR; m += (ph[k] % 1) < 0.5 ? 1 : -1; }
    o[i] = hp.p(bp.p(nz() * 0.8 + m / 6 * 0.4)) * exp(-t / decay) * Math.min(1, t / 0.002) * 1.2;
  }
  return o;
}

// ---------------- membrane helper ----------------
function membrane(f0, { modes, amps, decays, bend = 0.3, bendT = 0.03, dur = 1 }) {
  const n = len(dur), o = new Float32Array(n), ph = modes.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR, b = 1 + bend * exp(-t / bendT);
    let y = 0;
    for (let k = 0; k < modes.length; k++) { ph[k] += TAU * f0 * modes[k] * b / SR; y += sin(ph[k]) * amps[k] * exp(-t / decays[k]); }
    o[i] = y * Math.min(1, t / 0.0008);
  }
  return o;
}

// ---------------- dhol ----------------
export function dholBass({ f0 = 78, v = 1 } = {}) { // dagga
  const o = membrane(f0, { modes: [1, 1.59, 2.14, 2.3], amps: [1, 0.35, 0.18, 0.12], decays: [0.32, 0.12, 0.07, 0.05], bend: 0.55, bendT: 0.04, dur: 1.1 });
  const nz = noise(), lp = new Biquad('lp', 1200), bp = new Biquad('bp', 220, 1.2);
  for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = sat(o[i] * 1.3 + lp.p(nz()) * 0.5 * exp(-t / 0.012) + bp.p(nz()) * 0.6 * exp(-t / 0.05), 1.4) * v; }
  return o;
}
export function dholTreble({ f0 = 420, v = 1 } = {}) { // tilli (thin stick)
  const o = membrane(f0, { modes: [1, 1.5, 2.0, 2.65], amps: [0.6, 0.4, 0.3, 0.15], decays: [0.09, 0.06, 0.045, 0.03], bend: 0.12, bendT: 0.01, dur: 0.45 });
  const nz = noise(), bp = new Biquad('bp', 2600, 0.9), hp = new Biquad('hp', 180);
  for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = hp.p(o[i] + bp.p(nz()) * 1.6 * exp(-t / 0.018)) * v; }
  return o;
}

// ---------------- tabla / dholak ----------------
export function tablaDayan(f0 = 300, { stroke = 'na', v = 1 } = {}) {
  const cfg = {
    na: { amps: [1, 0.55, 0.45, 0.28, 0.18], decays: [0.55, 0.35, 0.22, 0.15, 0.1], click: 0.5 },
    tin: { amps: [0.7, 0.6, 0.2, 0.1, 0.05], decays: [0.18, 0.12, 0.08, 0.06, 0.05], click: 0.4 },
    tun: { amps: [1, 0.2, 0.08, 0.04, 0.02], decays: [0.9, 0.4, 0.2, 0.1, 0.08], click: 0.2 },
    ti: { amps: [0.3, 0.3, 0.25, 0.15, 0.1], decays: [0.04, 0.035, 0.03, 0.025, 0.02], click: 0.8 },
  }[stroke];
  const o = membrane(f0, { modes: [1, 2, 3, 4, 5.02], amps: cfg.amps, decays: cfg.decays, bend: 0.03, bendT: 0.012, dur: Math.max(...cfg.decays) * 4 });
  const nz = noise(), bp = new Biquad('bp', 3200, 1), hp = new Biquad('hp', 150);
  for (let i = 0; i < o.length; i++) { const t = i / SR; o[i] = hp.p(o[i] * 0.8 + bp.p(nz()) * cfg.click * exp(-t / 0.006)) * v; }
  return o;
}
export function tablaBayan({ f0 = 95, glide = 0.35, decay = 0.45, v = 1, open = true } = {}) {
  const n = len(open ? decay * 3.5 : 0.15), o = new Float32Array(n), nz = noise();
  let p1 = 0, p2 = 0; const lp = new Biquad('lp', 700);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    if (open) {
      const f = f0 * (1 + glide * (1 - exp(-t / 0.12))) * (1 + 0.15 * exp(-t / 0.01));
      p1 += TAU * f / SR; p2 += TAU * f * 2.02 / SR;
      o[i] = (sin(p1) + 0.25 * sin(p2)) * exp(-t / decay) * Math.min(1, t / 0.002) + lp.p(nz()) * 0.4 * exp(-t / 0.01);
    } else { // ka: flat slap
      p1 += TAU * 140 / SR;
      o[i] = (lp.p(nz()) * 1.2 + sin(p1) * 0.5) * exp(-t / 0.025);
    }
    o[i] *= v;
  }
  return o;
}

// ---------------- metal ----------------
const BELL = [0.56, 0.92, 1.19, 1.71, 2, 2.74, 3, 3.76, 4.07];
const BELLA = [1, 0.67, 1, 1.8, 2.67, 1.67, 1.46, 1.33, 1.33];
const BELLD = [1, 0.9, 0.65, 0.55, 0.325, 0.35, 0.25, 0.2, 0.15];
export function bell(f = 880, { decay = 3, v = 1, bright = 1 } = {}) {
  const n = len(decay * 2.2), o = new Float32Array(n), ph = BELL.map(() => 0), nz = noise();
  const bp = new Biquad('bp', f * 3, 2);
  for (let i = 0; i < n; i++) {
    const t = i / SR; let y = 0;
    for (let k = 0; k < BELL.length; k++) {
      const fk = f * BELL[k] + (k === 1 ? 1 : k === 2 ? 1.7 : 0);
      if (fk > SR * 0.45) continue;
      ph[k] += TAU * fk / SR;
      y += sin(ph[k]) * BELLA[k] * Math.pow(bright, k / 4) * exp(-t / (decay * BELLD[k]));
    }
    o[i] = (y * 0.12 + bp.p(nz()) * 0.3 * exp(-t / 0.004)) * Math.min(1, t / 0.0005) * v;
  }
  return o;
}
// small aarti hand bell (ghanti): bright, rung continuously by the caller
export function ghanti({ f = 2350, decay = 0.9, v = 1 } = {}) {
  const P = [1, 1.47, 2.09, 2.56, 3.39], A = [1, 0.5, 0.6, 0.3, 0.25], D = [1, 0.7, 0.5, 0.35, 0.25];
  const n = len(decay * 3), o = new Float32Array(n), ph = P.map(() => 0);
  for (let i = 0; i < n; i++) {
    const t = i / SR; let y = 0;
    for (let k = 0; k < 5; k++) { const fk = f * P[k]; if (fk > SR * 0.45) continue; ph[k] += TAU * fk / SR; y += sin(ph[k]) * A[k] * exp(-t / (decay * D[k])); }
    o[i] = y * 0.25 * Math.min(1, t / 0.0006) * v;
  }
  return o;
}
// manjira / kartal: small cymbals; open = ring, closed = chik
export function manjira({ open = true, v = 1 } = {}) {
  const P = [2630, 3910, 5120, 6680, 8270, 9540], n = len(open ? 1.2 : 0.12), o = new Float32Array(n), ph = P.map(() => 0), nz = noise();
  const hp = new Biquad('hp', 2000);
  const d = open ? 0.35 : 0.03;
  for (let i = 0; i < n; i++) {
    const t = i / SR; let y = 0;
    for (let k = 0; k < P.length; k++) { ph[k] += TAU * P[k] / SR; y += sin(ph[k] + 0.3 * sin(ph[(k + 1) % 6])) * exp(-t / (d * (1 - k * 0.1))); }
    o[i] = hp.p(y * 0.12 + nz() * 0.25 * exp(-t / (open ? 0.03 : 0.012))) * v;
  }
  return o;
}

// ---------------- additive tonal voices ----------------
// pitch: array of [time, midi] breakpoints (glides) or single midi number
function pitchFn(pitch, glide = 0.08) {
  if (typeof pitch === 'number') return () => mtof(pitch);
  return (t) => {
    let m = pitch[0][1];
    for (let k = 1; k < pitch.length; k++) {
      const [tk, mk] = pitch[k];
      if (t >= tk) { const x = Math.min(1, (t - tk) / glide); const prev = m; m = prev + (mk - prev) * (x * x * (3 - 2 * x)); }
    }
    return mtof(m);
  };
}

// tumbi: bright high plucked single string with a twang
export function tumbi(midi, { dur = 0.35, v = 1 } = {}) {
  const f = mtof(midi), n = len(dur + 0.4), o = new Float32Array(n), H = 14, ph = new Float64Array(H);
  for (let i = 0; i < n; i++) {
    const t = i / SR, b = 1 + 0.035 * exp(-t / 0.025);
    const rel = t > dur ? exp(-(t - dur) / 0.06) : 1;
    let y = 0;
    for (let h = 1; h <= H; h++) {
      const fh = f * h * b; if (fh > SR * 0.45) break;
      ph[h - 1] += TAU * fh / SR;
      const form = 1 + 1.6 * exp(-(((h - 5) / 2.5) ** 2));
      y += sin(ph[h - 1]) * form / Math.pow(h, 0.9) * exp(-t / (0.45 / Math.sqrt(h)));
    }
    o[i] = y * 0.22 * rel * Math.min(1, t / 0.001) * v;
  }
  return o;
}

// sitar-ish: harmonic pluck with a moving jawari formant + optional meend
export function sitar(pitch, { dur = 0.8, v = 1, glide = 0.12 } = {}) {
  const pf = pitchFn(pitch, glide), n = len(dur + 0.6), o = new Float32Array(n), H = 24, ph = new Float64Array(H);
  for (let i = 0; i < n; i++) {
    const t = i / SR, f = pf(t), c = 3 + 14 * (1 - exp(-t / 0.35));
    const rel = t > dur ? exp(-(t - dur) / 0.15) : 1;
    let y = 0;
    for (let h = 1; h <= H; h++) {
      const fh = f * h; if (fh > SR * 0.45) break;
      ph[h - 1] += TAU * fh / SR;
      y += sin(ph[h - 1]) * (0.4 + 2.2 * exp(-(((h - c) / 2.2) ** 2))) / h * exp(-t / (1.2 / Math.sqrt(h)));
    }
    o[i] = y * 0.3 * rel * Math.min(1, t / 0.0015) * v;
  }
  return o;
}

// tanpura drone pluck (long jawari bloom)
export function tanpura(midi, { dur = 3, v = 1 } = {}) {
  const f = mtof(midi), n = len(dur + 1), o = new Float32Array(n), H = 30, ph = new Float64Array(H);
  for (let i = 0; i < n; i++) {
    const t = i / SR, c = 2 + 18 * (t / (dur + 1));
    let y = 0;
    for (let h = 1; h <= H; h++) {
      const fh = f * h * (1 + 0.0004 * h); if (fh > SR * 0.45) break;
      ph[h - 1] += TAU * fh / SR;
      y += sin(ph[h - 1]) * (0.3 + 1.5 * exp(-(((h - c) / 3) ** 2))) / h;
    }
    o[i] = y * 0.2 * exp(-t / (dur * 0.8)) * Math.min(1, t / 0.01) * v;
  }
  return o;
}

// sustained reed voice core: additive with formants, vibrato, glides, breath
function reed(pitch, { dur, v = 1, formants, H = 30, vib = 0.25, vibRate = 5.5, vibDelay = 0.25, att = 0.04, rel = 0.12, breath = 0.04, glide = 0.09, tilt = 1, seed = 0 }) {
  const pf = pitchFn(pitch, glide), n = len(dur + rel * 4), o = new Float32Array(n), ph = new Float64Array(H), nz = noise(), gains = new Float64Array(H);
  const bp = new Biquad('bp', 1500, 0.7);
  let vp = seed;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    vp += TAU * vibRate / SR;
    const vd = vib * Math.min(1, Math.max(0, (t - vibDelay) / 0.3));
    const f = pf(t) * Math.pow(2, (vd * sin(vp)) / 12);
    const env = Math.min(1, t / att) * (t > dur ? exp(-(t - dur) / rel) : 1);
    if ((i & 31) === 0) for (let h = 1; h <= H; h++) {
      const fh = f * h; let g = fh > SR * 0.45 ? 0 : 1 / Math.pow(h, tilt);
      for (const [ff, gg, bw] of formants) g *= 1 + gg * exp(-(((fh - ff) / bw) ** 2));
      gains[h - 1] = g;
    }
    let y = 0;
    for (let h = 1; h <= H; h++) {
      const g = gains[h - 1]; if (g === 0) break;
      ph[h - 1] += TAU * f * h / SR;
      y += sin(ph[h - 1]) * g;
    }
    o[i] = (y * 0.1 + bp.p(nz()) * breath) * env * v;
  }
  return o;
}
export const shehnai = (pitch, o = {}) => reed(pitch, { H: 28, formants: [[1150, 5, 450], [2700, 3, 700]], vib: 0.35, vibRate: 6, tilt: 0.7, breath: 0.03, att: 0.03, glide: 0.11, ...o });
export const harmonium = (pitch, o = {}) => {
  const a = reed(pitch, { H: 26, formants: [[900, 1.2, 600], [2200, 0.8, 900]], vib: 0, tilt: 0.85, breath: 0.004, att: 0.06, rel: 0.15, ...o });
  // second reed, slightly sharp: the "beating" of a real harmonium
  const p2 = typeof pitch === 'number' ? pitch + 0.08 : pitch.map(([t, m]) => [t, m + 0.08]);
  const b = reed(p2, { H: 20, formants: [[900, 1.2, 600]], vib: 0, tilt: 1, breath: 0, att: 0.07, rel: 0.15, ...o, v: (o.v ?? 1) * 0.6 });
  for (let i = 0; i < a.length; i++) a[i] += b[i] || 0;
  return a;
};
export const bansuri = (pitch, { dur, v = 1, glide = 0.1 } = {}) => {
  const pf = pitchFn(pitch, glide), rel = 0.15, n = len(dur + rel * 4), o = new Float32Array(n), nz = noise();
  const bp = new SVF(); let p = 0, vp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; vp += TAU * 5 / SR;
    const vd = 0.18 * Math.min(1, Math.max(0, (t - 0.3) / 0.4));
    const f = pf(t) * Math.pow(2, (vd * sin(vp)) / 12);
    p += TAU * f / SR;
    const env = Math.min(1, t / 0.07) * (t > dur ? exp(-(t - dur) / rel) : 1);
    const chiff = exp(-t / 0.03) * 0.5;
    const br = bp.p(nz(), f * 2, 4, 'bp') * (0.25 + chiff);
    o[i] = (sin(p) + 0.18 * sin(2 * p) + 0.06 * sin(3 * p) + br) * env * 0.35 * v;
  }
  return o;
};

// electric piano (FM): stereo with gentle tremolo pan
export function epiano(midi, { dur = 1, v = 1 } = {}) {
  const f = mtof(midi), rel = 0.25, n = len(dur + rel * 4), L = new Float32Array(n), R = new Float32Array(n);
  let pc = 0, pm = 0, pt = 0, ptr = Math.random() * 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    pm += TAU * f / SR; pt += TAU * f * 14 / SR; pc += TAU * f / SR;
    const idx = (0.4 + 1.6 * v) * exp(-t / 0.6) + 0.15;
    const tine = sin(pt) * 0.9 * v * exp(-t / 0.05);
    const env = exp(-t / (1.8 - Math.min(1, (midi - 48) / 48))) * (t > dur ? exp(-(t - dur) / rel) : 1) * Math.min(1, t / 0.002);
    const y = sin(pc + idx * sin(pm) + tine) * env * 0.3 * v;
    const tr = 0.5 + 0.2 * sin(TAU * 3.5 * t + ptr);
    L[i] = y * (1 - tr) * 2; R[i] = y * tr * 2;
  }
  return { L, R };
}

// supersaw (stereo), with optional filter envelope
export function supersaw(midi, { dur = 1, v = 1, voices = 7, detune = 0.22, cut = 3000, cutEnv = 0, cutDecay = 0.2, att = 0.005, rel = 0.15, q = 0.9, seed = 1 } = {}) {
  const f = mtof(midi), n = len(dur + rel * 5), L = new Float32Array(n), R = new Float32Array(n);
  const r = noiseGen(seed * 7919 + midi);
  const vs = Array.from({ length: voices }, (_, k) => {
    const off = voices === 1 ? 0 : (k / (voices - 1)) * 2 - 1;
    return { fr: f * Math.pow(2, (off * detune) / 12), ph: (r() + 1) / 2, pan: off };
  });
  const fl = new SVF(), fr = new SVF();
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let l = 0, rr = 0;
    for (const o of vs) {
      const dt = o.fr / SR; o.ph += dt; if (o.ph >= 1) o.ph -= 1;
      const s = 2 * o.ph - 1 - polyblep(o.ph, dt);
      l += s * (1 - o.pan) * 0.5; rr += s * (1 + o.pan) * 0.5;
    }
    const env = Math.min(1, t / att) * (t > dur ? exp(-(t - dur) / rel) : 1);
    const c = cut + cutEnv * exp(-t / cutDecay);
    L[i] = fl.p(l, c, q) * env * v * 0.18; R[i] = fr.p(rr, c, q) * env * v * 0.18;
  }
  return { L, R };
}

export function subBass(pitch, { dur = 0.5, v = 1, glide = 0.06, drive = 1.4, att = 0.004, rel = 0.05 } = {}) {
  const pf = pitchFn(pitch, glide), n = len(dur + rel * 5), o = new Float32Array(n); let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; p += TAU * pf(t) / SR;
    const env = Math.min(1, t / att) * (t > dur ? exp(-(t - dur) / rel) : 1);
    o[i] = sat((sin(p) + 0.15 * sin(2 * p)) * env, drive) * v * 0.8;
  }
  return o;
}

// 808 bass note: kick-like attack, tuned, sustained, optional slide
export function bass808(pitch, { dur = 0.8, v = 1, drive = 2.2, glide = 0.07 } = {}) {
  const pf = pitchFn(pitch, glide), rel = 0.06, n = len(dur + rel * 5), o = new Float32Array(n); let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    p += TAU * pf(t) * (1 + 1.2 * exp(-t / 0.02)) / SR;
    const env = Math.min(1, t / 0.002) * exp(-t / 1.6) * (t > dur ? exp(-(t - dur) / rel) : 1);
    o[i] = sat(sin(p) * env * 1.2, drive) * v * 0.75;
  }
  return o;
}

export function pluck(midi, { dur = 0.3, v = 1, cut = 700, cutEnv = 5500, decay = 0.16, seed = 3 } = {}) {
  return supersaw(midi, { dur, v, voices: 5, detune: 0.14, cut, cutEnv, cutDecay: decay, att: 0.002, rel: 0.12, seed });
}

export function pad(midi, { dur = 2, v = 1, cut = 1600, seed = 5 } = {}) {
  return supersaw(midi, { dur, v, voices: 6, detune: 0.18, cut, att: 0.4, rel: 0.6, q: 0.7, seed });
}

// ---------------- fx ----------------
export function riser(durS, { f0 = 300, f1 = 9000, v = 1 } = {}) {
  const n = len(durS), o = new Float32Array(n), nz = noise(), s = new SVF();
  let p = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n, f = f0 * Math.pow(f1 / f0, x * x);
    p += (f * 0.25) / SR;
    const saw = 2 * (p % 1) - 1;
    o[i] = (s.p(nz(), f, 3, 'bp') * 1.2 + saw * 0.06) * (x * x) * v;
  }
  return o;
}
export function impact({ v = 1 } = {}) {
  const n = len(2.5), o = new Float32Array(n), nz = noise(), lp = new Biquad('lp', 400); let p = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR; p += TAU * (35 + 60 * exp(-t / 0.08)) / SR;
    o[i] = (sin(p) * exp(-t / 0.7) + lp.p(nz()) * 0.6 * exp(-t / 0.25)) * v;
  }
  return o;
}
export function revCymbal(durS, { v = 1 } = {}) {
  const c = crash({ decay: durS / 2.5 }), n = len(durS), o = new Float32Array(n);
  for (let i = 0; i < n; i++) o[i] = (c[n - 1 - i] || 0) * v;
  return o;
}
export function vinyl(durS, { v = 1, seed = 9 } = {}) {
  const n = len(durS), o = new Float32Array(n), nz = noiseGen(seed), hp = new Biquad('hp', 800), lp = new Biquad('lp', 5000), lp2 = new Biquad('lp', 3000);
  for (let i = 0; i < n; i++) {
    let y = lp2.p(nz()) * 0.012; // hiss
    if ((nz() + 1) / 2 < 0.00035) y += (nz() > 0 ? 1 : -1) * (0.2 + 0.4 * Math.abs(nz()));
    o[i] = lp.p(hp.p(y)) * v;
  }
  return o;
}
export function rain(durS, { v = 1, seed = 21 } = {}) {
  const n = len(durS), o = new Float32Array(n), nz = noiseGen(seed), lp = new Biquad('lp', 2800), hp = new Biquad('hp', 400), sv = new SVF();
  let drop = 0, df = 3000;
  for (let i = 0; i < n; i++) {
    const t = i / SR, sw = 0.7 + 0.3 * Math.sin(TAU * 0.07 * t) * Math.sin(TAU * 0.13 * t + 1);
    if ((nz() + 1) / 2 < 0.0009) { drop = 0.3 + 0.5 * Math.abs(nz()); df = 1800 + 3500 * Math.abs(nz()); }
    drop *= 0.9985;
    o[i] = (hp.p(lp.p(nz())) * 0.12 * sw + sv.p(nz(), df, 12, 'bp') * drop * 0.5) * v;
  }
  return o;
}

// vocal-chop-style lead: a formant "voice" (vowel a/o/e/u) with a fast attack, short release, light vibrato. No samples.
const VOW = {
  a: [[800, 9, 130], [1150, 6, 160], [2900, 3, 280]],
  o: [[450, 9, 110], [800, 6, 130], [2830, 2, 280]],
  e: [[400, 8, 100], [2000, 6, 220], [2800, 3, 280]],
  u: [[325, 9, 90], [700, 5, 120], [2530, 2, 260]],
};
export const vox = (pitch, { vowel = 'a', dur = 0.2, v = 1 } = {}) =>
  reed(pitch, { H: 36, formants: VOW[vowel], vib: 0.12, vibRate: 5.5, vibDelay: 0.08, tilt: 1.05, att: 0.006, rel: 0.05, breath: 0.015, glide: 0.04, dur, v });
