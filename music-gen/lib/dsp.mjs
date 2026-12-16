// Postique beats generator: DSP core. Pure JS, offline, deterministic.
export const SR = 44100;
export const TAU = Math.PI * 2;

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const dbToGain = (db) => Math.pow(10, db / 20);

const FADE = 256; // samples (~6 ms)
export class Bus {
  constructor(n) { this.n = n; this.L = new Float32Array(n); this.R = new Float32Array(n); }
  // add a mono signal at sample offset with equal-power pan (-1..1), centre = unity
  addMono(sig, start, gain = 1, pan = 0) {
    const th = ((pan + 1) * Math.PI) / 4;
    const gl = Math.cos(th) * Math.SQRT2 * gain, gr = Math.sin(th) * Math.SQRT2 * gain;
    const s0 = Math.round(start), m = sig.length, F = Math.min(FADE, m);
    for (let i = 0; i < m; i++) {
      const j = s0 + i;
      if (j < 0) continue;
      if (j >= this.n) break;
      const f = i >= m - F ? (m - i) / F : 1; // de-click: every voice ends at exactly zero
      this.L[j] += sig[i] * gl * f; this.R[j] += sig[i] * gr * f;
    }
  }
  addStereo(st, start, gain = 1) {
    const s0 = Math.round(start), m = st.L.length, F = Math.min(FADE, m);
    for (let i = 0; i < m; i++) {
      const j = s0 + i;
      if (j < 0) continue;
      if (j >= this.n) break;
      const f = i >= m - F ? ((m - i) / F) * gain : gain;
      this.L[j] += st.L[i] * f; this.R[j] += st.R[i] * f;
    }
  }
  mixInto(dst, gain = 1) {
    for (let i = 0; i < this.n; i++) { dst.L[i] += this.L[i] * gain; dst.R[i] += this.R[i] * gain; }
  }
  apply(fnL, fnR = fnL) {
    for (let i = 0; i < this.n; i++) { this.L[i] = fnL(this.L[i], i); this.R[i] = fnR(this.R[i], i); }
  }
  scale(g) { for (let i = 0; i < this.n; i++) { this.L[i] *= g; this.R[i] *= g; } }
}

// RBJ biquad, per-sample
export class Biquad {
  constructor(type, f, q = 0.707, gainDb = 0) { this.z1 = 0; this.z2 = 0; this.set(type, f, q, gainDb); }
  set(type, f, q = 0.707, gainDb = 0) {
    f = Math.min(Math.max(f, 10), SR * 0.49);
    const w = (TAU * f) / SR, c = Math.cos(w), s = Math.sin(w), al = s / (2 * q);
    const A = Math.pow(10, gainDb / 40);
    let b0, b1, b2, a0, a1, a2;
    switch (type) {
      case 'lp': b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case 'hp': b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case 'bp': b0 = al; b1 = 0; b2 = -al; a0 = 1 + al; a1 = -2 * c; a2 = 1 - al; break;
      case 'peak': b0 = 1 + al * A; b1 = -2 * c; b2 = 1 - al * A; a0 = 1 + al / A; a1 = -2 * c; a2 = 1 - al / A; break;
      case 'ls': {
        const sq = 2 * Math.sqrt(A) * al;
        b0 = A * (A + 1 - (A - 1) * c + sq); b1 = 2 * A * (A - 1 - (A + 1) * c); b2 = A * (A + 1 - (A - 1) * c - sq);
        a0 = A + 1 + (A - 1) * c + sq; a1 = -2 * (A - 1 + (A + 1) * c); a2 = A + 1 + (A - 1) * c - sq; break;
      }
      case 'hs': {
        const sq = 2 * Math.sqrt(A) * al;
        b0 = A * (A + 1 + (A - 1) * c + sq); b1 = -2 * A * (A - 1 + (A + 1) * c); b2 = A * (A + 1 + (A - 1) * c - sq);
        a0 = A + 1 - (A - 1) * c + sq; a1 = 2 * (A - 1 - (A + 1) * c); a2 = A + 1 - (A - 1) * c - sq; break;
      }
      default: throw new Error('biquad ' + type);
    }
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0;
    return this;
  }
  p(x) { // transposed direct form II
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

export function filt(sig, type, f, q, g) { const b = new Biquad(type, f, q, g); for (let i = 0; i < sig.length; i++) sig[i] = b.p(sig[i]); return sig; }
export function filtBus(bus, type, f, q, g) {
  const a = new Biquad(type, f, q, g), b = new Biquad(type, f, q, g);
  for (let i = 0; i < bus.n; i++) { bus.L[i] = a.p(bus.L[i]); bus.R[i] = b.p(bus.R[i]); }
  return bus;
}

// state-variable filter (Chamberlin, 2x oversampled) for swept lowpass/bandpass
export class SVF {
  constructor() { this.lo = 0; this.bd = 0; }
  p(x, f, q, mode = 'lp') {
    const fc = 2 * Math.sin(Math.PI * Math.min(f, SR * 0.2) / (2 * SR));
    const d = 1 / q;
    let out = 0;
    for (let k = 0; k < 2; k++) {
      this.lo += fc * this.bd;
      const hi = x - this.lo - d * this.bd;
      this.bd += fc * hi;
      out = mode === 'lp' ? this.lo : mode === 'bp' ? this.bd : hi;
    }
    return out;
  }
}

export const sat = (x, drive = 1) => Math.tanh(x * drive) / Math.tanh(drive);

// polyBLEP band-limited saw
export function polyblep(t, dt) {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
}

// ---------- reverb (Freeverb) ----------
class Comb {
  constructor(n) { this.b = new Float32Array(n); this.i = 0; this.store = 0; }
  p(x, fb, damp) {
    const o = this.b[this.i];
    this.store = o * (1 - damp) + this.store * damp;
    this.b[this.i] = x + this.store * fb;
    if (++this.i >= this.b.length) this.i = 0;
    return o;
  }
}
class Allp {
  constructor(n) { this.b = new Float32Array(n); this.i = 0; }
  p(x) {
    const bo = this.b[this.i], o = -x + bo;
    this.b[this.i] = x + bo * 0.5;
    if (++this.i >= this.b.length) this.i = 0;
    return o;
  }
}
const CT = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617], AT = [556, 441, 341, 225];
// returns a wet-only bus
export function reverb(src, { room = 0.8, damp = 0.4, predelayMs = 20, width = 1, hp = 250, lp = 9000 } = {}) {
  const n = src.n, out = new Bus(n);
  const fb = room * 0.28 + 0.7;
  const pd = Math.round((predelayMs / 1000) * SR);
  const mk = (sp) => ({ c: CT.map((t) => new Comb(t + sp)), a: AT.map((t) => new Allp(t + sp)) });
  const l = mk(0), r = mk(23);
  const h1 = new Biquad('hp', hp), h2 = new Biquad('hp', hp), l1 = new Biquad('lp', lp), l2 = new Biquad('lp', lp), r2 = new Biquad('lp', lp);
  for (let i = 0; i < n; i++) {
    const j = i - pd;
    const x = j >= 0 ? (src.L[j] + src.R[j]) * 0.015 : 0;
    const xf = l1.p(h1.p(x));
    let ol = 0, or = 0;
    for (let k = 0; k < 8; k++) { ol += l.c[k].p(xf, fb, damp); or += r.c[k].p(xf, fb, damp); }
    for (let k = 0; k < 4; k++) { ol = l.a[k].p(ol); or = r.a[k].p(or); }
    const w1 = (width / 2 + 0.5), w2 = (1 - width) / 2;
    out.L[i] = l2.p(ol * w1 + or * w2); out.R[i] = r2.p(or * w1 + ol * w2);
  }
  return out;
}

// tempo-synced ping-pong delay, wet only
export function delay(src, { time, feedback = 0.35, lp = 4000, hp = 300, pingpong = true } = {}) {
  const n = src.n, out = new Bus(n), d = Math.round(time * SR);
  const bl = new Float32Array(d), br = new Float32Array(d);
  const fl = new Biquad('lp', lp), fr = new Biquad('lp', lp), hl = new Biquad('hp', hp), hr = new Biquad('hp', hp);
  let i2 = 0;
  for (let i = 0; i < n; i++) {
    const yl = bl[i2], yr = br[i2];
    const inp = (src.L[i] + src.R[i]) * 0.5;
    if (pingpong) { bl[i2] = hl.p(fl.p(inp + yr * feedback)); br[i2] = hr.p(fr.p(yl * feedback)); }
    else { bl[i2] = hl.p(fl.p(src.L[i] + yl * feedback)); br[i2] = hr.p(fr.p(src.R[i] + yr * feedback)); }
    out.L[i] = yl; out.R[i] = yr;
    if (++i2 >= d) i2 = 0;
  }
  return out;
}

// feed-forward compressor on a bus (stereo-linked)
export function compress(bus, { thr = -18, ratio = 3, att = 0.01, rel = 0.15, knee = 6, makeup = 0, key = null } = {}) {
  const aA = Math.exp(-1 / (att * SR)), aR = Math.exp(-1 / (rel * SR));
  let env = 0;
  const mk = dbToGain(makeup);
  for (let i = 0; i < bus.n; i++) {
    const k = key ? Math.max(Math.abs(key.L[i]), Math.abs(key.R[i])) : Math.max(Math.abs(bus.L[i]), Math.abs(bus.R[i]));
    env = k > env ? aA * env + (1 - aA) * k : aR * env + (1 - aR) * k;
    const lv = 20 * Math.log10(env + 1e-9);
    let over = lv - thr, gr = 0;
    if (over > knee / 2) gr = over * (1 - 1 / ratio);
    else if (over > -knee / 2) gr = ((over + knee / 2) ** 2 / (2 * knee)) * (1 - 1 / ratio);
    const g = dbToGain(-gr) * mk;
    bus.L[i] *= g; bus.R[i] *= g;
  }
  return bus;
}

// sidechain pump envelope from trigger times (s)
export function pumpEnv(n, triggers, { depth = 0.6, recover = 0.18, attack = 0.004 } = {}) {
  const env = new Float32Array(n).fill(1);
  const ts = [...triggers].sort((a, b) => a - b);
  for (let k = 0; k < ts.length; k++) {
    const s0 = Math.round(ts[k] * SR), s1 = k + 1 < ts.length ? Math.round(ts[k + 1] * SR) : n;
    const a = Math.round(attack * SR);
    for (let j = Math.max(0, s0 - a); j < Math.min(n, s1); j++) {
      const t = (j - s0) / SR;
      let g;
      if (t < 0) g = 1 - depth * (1 + t / attack);
      else { const x = Math.min(1, t / recover); g = 1 - depth * (1 - x * x * (3 - 2 * x)); }
      env[j] = Math.min(env[j], g);
    }
  }
  return env;
}
export function applyEnv(bus, env) { for (let i = 0; i < bus.n; i++) { bus.L[i] *= env[i]; bus.R[i] *= env[i]; } }

// lookahead brickwall limiter (sample peak) - guarantees |y| <= ceil
export function limit(bus, { ceilDb = -1.5, laMs = 5, relMs = 120 } = {}) {
  const n = bus.n, ceil = dbToGain(ceilDb), LA = Math.round((laMs / 1000) * SR);
  const need = new Float32Array(n);
  const a = Math.exp(-1 / ((relMs / 1000) * SR));
  let env = 1;
  for (let i = 0; i < n; i++) {
    const pk = Math.max(Math.abs(bus.L[i]), Math.abs(bus.R[i]));
    const nd = pk > ceil ? ceil / pk : 1;
    env = Math.min(nd, 1 - (1 - env) * a);
    need[i] = env;
  }
  // sliding min over [i, i+LA]
  const mn = new Float32Array(n), dq = new Int32Array(n + LA + 1);
  let h = 0, t = 0;
  for (let j = 0; j < n + LA; j++) {
    if (j < n) { while (t > h && need[dq[t - 1]] >= need[j]) t--; dq[t++] = j; }
    const i = j - LA;
    if (i >= 0) { while (dq[h] < i) h++; mn[i] = need[dq[h]]; }
  }
  // box average over [i-LA, i]
  let acc = 0;
  for (let i = 0; i < n; i++) {
    acc += mn[i]; if (i - LA - 1 >= 0) acc -= mn[i - LA - 1];
    const g = acc / Math.min(i + 1, LA + 1);
    bus.L[i] *= g; bus.R[i] *= g;
  }
  // hard safety
  for (let i = 0; i < n; i++) {
    if (bus.L[i] > ceil) bus.L[i] = ceil; else if (bus.L[i] < -ceil) bus.L[i] = -ceil;
    if (bus.R[i] > ceil) bus.R[i] = ceil; else if (bus.R[i] < -ceil) bus.R[i] = -ceil;
  }
  return bus;
}

// BS.1770-4 integrated loudness (LUFS), K-weighting via SR-generic RBJ approximations
export function lufs(bus) {
  const sh = (c) => { const a = new Biquad('hs', 1681.97, 0.7072, 4.0); const b = new Biquad('hp', 38.13, 0.5003); return c.map((x) => b.p(a.p(x))); };
  const L = sh(bus.L), R = sh(bus.R);
  const blk = Math.round(0.4 * SR), hop = Math.round(0.1 * SR);
  const zs = [];
  for (let s = 0; s + blk <= bus.n; s += hop) {
    let z = 0; for (let i = s; i < s + blk; i++) z += L[i] * L[i] + R[i] * R[i];
    zs.push(z / blk);
  }
  const ld = (z) => -0.691 + 10 * Math.log10(z + 1e-12);
  let g = zs.filter((z) => ld(z) > -70);
  const rel = ld(g.reduce((a, b) => a + b, 0) / g.length) - 10;
  g = g.filter((z) => ld(z) > rel);
  return ld(g.reduce((a, b) => a + b, 0) / g.length);
}

export function writeWav(path, bus, fs) {
  const n = bus.n, buf = Buffer.alloc(44 + n * 8);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 8, 4); buf.write('WAVE', 8); buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); buf.writeUInt16LE(3, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 8, 28); buf.writeUInt16LE(8, 32); buf.writeUInt16LE(32, 34); buf.write('data', 36); buf.writeUInt32LE(n * 8, 40);
  for (let i = 0; i < n; i++) { buf.writeFloatLE(bus.L[i], 44 + i * 8); buf.writeFloatLE(bus.R[i], 48 + i * 8); }
  fs.writeFileSync(path, buf);
}

// tape wow/flutter: modulated fractional delay (pitch wobble) on a bus, in place
export function wobble(bus, { depthMs = 2.5, rate = 0.6, flutter = 0.15, flRate = 7 } = {}) {
  const n = bus.n;
  const L = Float32Array.from(bus.L), R = Float32Array.from(bus.R);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const d = ((depthMs / 1000) * (1 + Math.sin(TAU * rate * t)) + (flutter / 1000) * (1 + Math.sin(TAU * flRate * t))) * SR + 2;
    const p = i - d; if (p < 0) { bus.L[i] = 0; bus.R[i] = 0; continue; }
    const k = Math.floor(p), f = p - k;
    bus.L[i] = L[k] * (1 - f) + L[k + 1] * f; bus.R[i] = R[k] * (1 - f) + R[k + 1] * f;
  }
  return bus;
}
