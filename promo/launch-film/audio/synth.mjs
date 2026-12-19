// Original Postique launch-film score, rendered in pure JS (no samples, no third-party audio). Deterministic.
// usage: node synth.mjs <variant 30|15> <out.wav> <out-beats.json>   (then master.sh loudnorms to -14 LUFS / -1 dBTP)
import fs from 'node:fs';
const TL = JSON.parse(fs.readFileSync(new URL('../timeline.json', import.meta.url)));
const variant = process.argv[2] || '30', OUT = process.argv[3] || 'raw.wav', BJ = process.argv[4] || 'beats.json';
const V = TL.variants[variant], BPM = TL.bpm, SR = 44100, B = 60 / BPM, DUR = V.beats * B, N = Math.round(DUR * SR);
const mk = () => [new Float32Array(N), new Float32Array(N)];
const bus = { drums: mk(), bass: mk(), keys: mk(), pad: mk(), lead: mk(), fx: mk() };
const sendRev = mk(), sendDly = mk();
let seed = 1234567; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 * 2 - 1;
const mtof = m => 440 * 2 ** ((m - 69) / 12), T = b => b * B, TAU = Math.PI * 2;
function add(ch, t0, len, fn, gL = 1, gR = gL, revSend = 0, dlySend = 0) {
  const s0 = Math.max(0, Math.round(t0 * SR)), n = Math.min(Math.round(len * SR), N - s0);
  for (let i = 0; i < n; i++) {
    const v = fn(i / SR, i); const l = v * gL, r = v * gR; const j = s0 + i;
    ch[0][j] += l; ch[1][j] += r;
    if (revSend) { sendRev[0][j] += l * revSend; sendRev[1][j] += r * revSend; }
    if (dlySend) { sendDly[0][j] += l * dlySend; sendDly[1][j] += r * dlySend; }
  }
}
const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0;
const saw = (ph, dt) => { ph -= Math.floor(ph); return 2 * ph - 1 - blep(ph, dt); };
// --- instruments ---
function kick(t0, g = 1) { let ph = 0; add(bus.drums, t0, 0.5, (t) => { const f = 46 + 110 * Math.exp(-t / 0.035); ph += TAU * f / SR; return (Math.sin(ph) * Math.exp(-t / 0.17) + (t < 0.004 ? rnd() * .5 : 0)) * g * 1.15; }); }
function clap(t0, g = 1) { let lp = 0, hp = 0; add(bus.drums, t0, 0.35, (t) => { const x = rnd(); lp += .45 * (x - lp); hp = lp - hp * .0 ; const bursts = [0, .011, .022].reduce((a, d) => a + (t >= d ? Math.exp(-(t - d) / (d === .022 ? .09 : .008)) : 0), 0); return (lp - lp * 0.0) * bursts * g * .7; }, .9, .9, .35); }
function hat(t0, open = false, g = 1, pan = 0) { let p = 0; add(bus.drums, t0, open ? .3 : .08, (t) => { const x = rnd(); const y = x - p; p = x; return y * Math.exp(-t / (open ? .09 : .018)) * g * .3; }, 1 - pan, 1 + pan); }
function snareRoll(t0, g = 1) { let lp = 0; add(bus.drums, t0, .12, (t) => { lp += .5 * (rnd() - lp); return (lp * .9 + Math.sin(TAU * 190 * t) * .4) * Math.exp(-t / .05) * g * .5; }, 1, 1, .2); }
function bass(t0, len, midi, g = 1) { const f = mtof(midi); let lpv = 0, lpb = 0; add(bus.bass, t0, len + .12, (t) => { const env = Math.min(1, t / .008) * (t < len ? 1 : Math.exp(-(t - len) / .04)) * (.75 + .25 * Math.exp(-t / .25)); const x = saw(f * t, f / SR) * .5 + Math.sin(TAU * f * t) * .9; const a = .035 + .1 * Math.exp(-t / .3); lpv += a * (x - lpv); lpb += a * (lpv - lpb); return lpb * env * g * 1.4; }); }
function keys(t0, len, midi, g = 1, pan = 0) { // FM electric-piano
  const f = mtof(midi); add(bus.keys, t0, len + .6, (t) => { const env = Math.min(1, t / .004) * Math.exp(-t / 1.1) * (t < len ? 1 : Math.exp(-(t - len) / .25)); const I = 1.6 * Math.exp(-t / .45) + .25; const tine = .35 * Math.exp(-t / .06) * Math.sin(TAU * f * 14 * t); return (Math.sin(TAU * f * t + (I + tine) * Math.sin(TAU * f * t)) * .8 + Math.sin(TAU * f * 2 * t) * .08) * env * g * .55; }, 1 - pan, 1 + pan, .3, .05);
}
function pad(t0, len, midis, g = 1) { for (const m of midis) { const f = mtof(m); for (const [det, pan] of [[-7, -.5], [0, 0], [7, .5]]) { const fd = f * 2 ** (det / 1200); let lp = 0; add(bus.pad, t0, len + 1.2, (t) => { const env = Math.min(1, t / .9) * (t < len ? 1 : Math.exp(-(t - len) / .5)); const x = saw(fd * t, fd / SR); lp += .06 * (x - lp); return lp * env * g * .13; }, 1 - pan * .6, 1 + pan * .6, .5); } } }
function pluck(t0, midi, len = .3, g = 1, dly = .35) { const f = mtof(midi); let lp = 0; add(bus.lead, t0, len + .5, (t) => { const env = Math.min(1, t / .003) * Math.exp(-t / (len * .9)); const x = Math.sin(TAU * f * t) * .7 + Math.sin(TAU * f * 2 * t) * .22 * Math.exp(-t / .12) + Math.sin(TAU * f * 3 * t) * .07 * Math.exp(-t / .06); return x * env * g * .5; }, .95, 1.05, .3, dly); }
function bell(t0, midi, g = 1, dec = 1.6) { const f = mtof(midi); add(bus.fx, t0, dec * 3, (t) => { const env = Math.min(1, t / .002) * Math.exp(-t / dec); const mi = 3 * Math.exp(-t / .5); return (Math.sin(TAU * f * t + mi * Math.sin(TAU * f * 3.5 * t)) * .6 + Math.sin(TAU * f * 2.01 * t) * .2 * Math.exp(-t / .5)) * env * g * .4; }, 1, 1, .6, .25); }
function riser(t0, len, g = 1) { let lp = 0, ph = 0; add(bus.fx, t0, len, (t) => { const p = t / len; const a = .02 + .85 * p * p; lp += a * (rnd() - lp); ph += TAU * (200 + 1800 * p * p) / SR; return ((rnd() - lp) * .5 + Math.sin(ph) * .08) * p * p * g * .5; }, 1, 1, .4); }
function impact(t0, g = 1) { let ph = 0, p = 0; add(bus.fx, t0, 2.2, (t) => { ph += TAU * (34 + 40 * Math.exp(-t / .12)) / SR; const x = rnd(); const y = x - p; p = x; return (Math.sin(ph) * Math.exp(-t / .9) + y * Math.exp(-t / .35) * .25) * g * .9; }, 1, 1, .8); }
// --- arrangement ---
const CH = { Cmaj7: [60, 64, 67, 71], Am7: [57, 60, 64, 67], Fmaj7: [53, 57, 60, 64], G: [55, 59, 62, 67], C: [60, 64, 67, 72], F: [53, 57, 60, 65], Em7: [52, 55, 59, 62], Cmaj9: [60, 64, 67, 71, 74] };
const ROOT = { Cmaj7: 36, Am7: 45, Fmaj7: 41, G: 43, C: 36, F: 41, Em7: 40, Cmaj9: 36 };
const CHORDS = variant === '30'
  ? [[0, 4, 'Cmaj7'], [4, 8, 'Am7'], [8, 10, 'Fmaj7'], [10, 14, 'Fmaj7'], [14, 16, 'G'], [16, 20, 'Am7'], [20, 22, 'F'], [22, 24, 'G'], [24, 28, 'C'], [28, 32, 'G'], [32, 36, 'Am7'], [36, 40, 'F'], [40, 44, 'Fmaj7'], [44, 48, 'Am7'], [48, 52, 'F'], [52, 54, 'G'], [54, 60, 'Cmaj9']]
  : [[0, 4, 'Cmaj7'], [4, 8, 'Am7'], [8, 10, 'Fmaj7'], [10, 12, 'G'], [12, 16, 'C'], [16, 20, 'G'], [20, 22, 'Am7'], [22, 24, 'F'], [24, 30, 'Cmaj9']];
const secAt = b => { let s = V.music[0]; for (const m of V.music) if (b >= m.at) s = m; return s.name; };
const secEnd = (i) => i + 1 < V.music.length ? V.music[i + 1].at : V.beats;
const kicks = [], beatKick = (b, g) => { kicks.push([T(b), g]); kick(T(b), g); };
const HOOK = [[0, 76, .5], [.5, 79, .5], [1.5, 81, 1], [3, 79, .5], [3.5, 76, .5], [4, 74, .5], [4.5, 76, .5], [5.5, 79, 1], [7, 72, .5], [7.5, 74, .5]];
const HOOK2 = [[0, 79, .5], [.5, 81, .5], [1.5, 84, 1], [3, 81, .5], [3.5, 79, .5], [4, 76, 1.5], [6, 74, .5], [6.5, 72, 1.5]];
for (const [a, b, name] of CHORDS) {
  const sec = secAt(a), len = (b - a);
  pad(T(a), T(len) - .02, CH[name].map(m => m - 12), sec === 'drop' ? .7 : 1);
  if (sec === 'intro' || sec === 'calm') { keys(T(a), T(len) * .9, CH[name][0], .8, -.3); for (const m of CH[name]) keys(T(a), T(len), m, .55, (m % 5 - 2) * .15); if (len >= 4) keys(T(a + 2), T(1.5), CH[name][2] + 12, .35, .3); }
  if (sec === 'end') { for (const m of CH[name]) keys(T(a), T(len), m, .6, (m % 5 - 2) * .15); bass(T(a), T(len) - .1, ROOT[name], 1.0); }
  if (['lift', 'build', 'drop', 'pre'].includes(sec)) {
    for (let k = a; k < b; k += 4) { // offbeat stabs  x . x x  style
      for (const [o, l] of [[.5, .4], [1.5, .4], [2.5, .4], [3.5, .4]]) if (k + o < b) for (const m of CH[name]) keys(T(k + o), T(l), m, sec === 'drop' ? .42 : .34, (m % 5 - 2) * .15);
      const dg = 1;
      for (const [o, l] of [[0, .9], [1.5, .4], [2, .9], [3.5, .4]]) if (k + o < b) bass(T(k + o), T(l), ROOT[name] + (o === 3.5 ? 12 : 0), sec === 'pre' ? .8 : dg);
    }
  }
}
// drums / fx per section
V.music.forEach((s, i) => {
  const a = s.at, e = secEnd(i), n = s.name;
  for (let b = a; b < e; b += 1) {
    const bi = b - a, isHalf = b % 2 === 1;
    if (['lift', 'build', 'drop', 'pre'].includes(n)) { if (!(n === 'build' && b >= e - 0.5 && i + 1 < V.music.length)) beatKick(b, n === 'drop' ? 1 : .85); }
    if (n === 'calm' && b % 2 === 0) beatKick(b, .5);
    if (['build', 'drop'].includes(n) && b % 2 === 1) clap(T(b), n === 'drop' ? .9 : .6);
    if (['lift', 'build', 'drop', 'pre'].includes(n)) { hat(T(b + .5), n === 'drop', n === 'drop' ? .9 : .6); if (n === 'drop') { hat(T(b + .25), false, .35, -.3); hat(T(b + .75), false, .35, .3); } }
    if (n === 'intro' && b >= 4 && b % 1 === 0) hat(T(b + .5), false, .25, .2);
    if (n === 'calm' && b % 1 === 0) hat(T(b + .5), false, .2, .2);
  }
  // hook
  const hk = (arr, start, g, oct = 0) => { for (const [o, m, l] of arr) if (start + o < e) pluck(T(start + o), m + oct, T(l) * 1.1, g); };
  if (n === 'lift') hk(HOOK, a, .7);
  if (n === 'build') hk(HOOK2, a, .75);
  if (n === 'drop') for (let k = a; k < e; k += 8) hk(k / 8 % 2 === (a / 8) % 2 ? HOOK : HOOK2, k, .95);
  if (n === 'calm') { hk(HOOK2.slice(0, 5), a, .55); hk(HOOK2.slice(0, 5), a + 4, .5); }
  if (n === 'intro') hk(HOOK.slice(0, 3), a + 4, .4);
  if (n === 'pre') { bell(T(a), 88, 1.0, 1.2); bell(T(a + .25), 93, .8, 1.2); }
});
// transitions
V.music.forEach((s, i) => {
  const a = s.at, n = s.name;
  if (i === 0) return;
  if (['lift', 'drop', 'pre', 'calm'].includes(n)) riser(T(a - 2), T(2) - .02, .9);
  if (n === 'end') { riser(T(a - 3), T(3) - .02, 1); }
  if (['lift', 'drop', 'end', 'pre'].includes(n)) impact(T(a), n === 'end' ? 1.25 : .9);
  if (n === 'drop' || n === 'end') { let p = 0; add(bus.fx, T(a), 1.6, (t) => { const x = rnd(), y = x - p; p = x; return y * Math.exp(-t / .5) * .22; }, 1, 1, .5); } // crash
  if (n === 'build') { /* snare roll in last bar */ }
});
// snare roll before drop / before end
V.music.forEach((s, i) => { if (['drop'].includes(s.name)) { const a = s.at; for (let k = 0; k < 8; k++) snareRoll(T(a - 2 + k * .25) , .35 + k * .08); for (let k = 0; k < 8; k++) snareRoll(T(a - 1 + k * .125) , .55 + k * .05); } });
// end hit: bell hook on logo
{ const e = V.music.find(m => m.name === 'end').at; beatKick(e, 1.2); bell(T(e), 84, 1.0, 2.4); bell(T(e + .5), 91, .7, 2.4); bell(T(e + 1), 96, .6, 2.4); pluck(T(e + 2), 79, .6, .7); pluck(T(e + 2.5), 84, .8, .7); pluck(T(e + 3.5), 88, 1.2, .8); }
if (!process.env.NO_SCENE_FX) {
// chat blips + notification (timeline events)
for (const sc of V.scenes) {
  if (sc.id === 'chat') sc.msgs.forEach((b, k) => { const mine = k < 2; pluck(T(b), mine ? 88 : 91 + (k - 2) * 2, .12, mine ? .5 : .55, .1); bell(T(b), mine ? 100 : 103, .13, .25); });
  if (sc.id === 'notif') { bell(T(sc.hits[0]), 96, .9, .9); bell(T(sc.hits[0] + .25), 103, .7, .9); pluck(T(sc.hits[1]), 91, .3, .8); pluck(T(sc.hits[1] + .25), 96, .4, .8); }
  if (sc.id === 'intro' || sc.id === 'words' || sc.id === 'tag') sc.hits.forEach((b, k) => { if (sc.id !== 'words') pluck(T(b), [79, 84, 88][k % 3], .25, .55); });
}
}
// --- sidechain: duck bass/keys/pad(/lead less) after every kick ---
const duck = new Float32Array(N).fill(1);
for (const [t, g] of kicks) { const s0 = Math.round(t * SR); for (let i = 0; i < SR * .45 && s0 + i < N; i++) { const x = i / SR; const d = 1 - .62 * g * Math.min(1, x / .006) * Math.exp(-x / .13); duck[s0 + i] = Math.min(duck[s0 + i], d); } }
// --- reverb (Freeverb) + ping-pong delay ---
function freeverb(inp, spread) {
  const comb = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617].map(d => d + spread), ap = [556, 441, 341, 225].map(d => d + spread);
  const out = new Float32Array(N), cb = comb.map(d => ({ b: new Float32Array(d), i: 0, s: 0 })), ab = ap.map(d => ({ b: new Float32Array(d), i: 0 }));
  const fb = .86, damp = .25;
  for (let n = 0; n < N; n++) { const x = inp[n] * .03; let y = 0; for (const c of cb) { const o = c.b[c.i]; c.s = o * (1 - damp) + c.s * damp; c.b[c.i] = x + c.s * fb; if (++c.i >= c.b.length) c.i = 0; y += o; } for (const a of ab) { const o = a.b[a.i]; const v = y; y = -y + o; a.b[a.i] = v + o * .5; if (++a.i >= a.b.length) a.i = 0; } out[n] = y; }
  return out;
}
const revL = freeverb(sendRev[0], 0), revR = freeverb(sendRev[1], 23);
const dL = new Float32Array(N), dR = new Float32Array(N), dt = Math.round(T(.75) * SR);
for (let n = 0; n < N; n++) { const iL = sendDly[0][n] + (n >= dt ? dR[n - dt] * .42 : 0), iR = sendDly[1][n] + (n >= dt ? dL[n - dt] * .42 : 0); dL[n] = iL; dR[n] = iR; }
// --- mix ---
const L = new Float32Array(N), R = new Float32Array(N);
const lvl = { drums: .8, bass: .95, keys: .8, pad: .75, lead: .85, fx: .7 };
for (let n = 0; n < N; n++) {
  let l = 0, r = 0;
  for (const k of ['bass', 'keys', 'pad']) { l += bus[k][0][n] * duck[n] * lvl[k]; r += bus[k][1][n] * duck[n] * lvl[k]; }
  const dk = .6 + .4 * duck[n]; l += bus.lead[0][n] * dk * lvl.lead; r += bus.lead[1][n] * dk * lvl.lead;
  l += bus.drums[0][n] * lvl.drums + bus.fx[0][n] * lvl.fx; r += bus.drums[1][n] * lvl.drums + bus.fx[1][n] * lvl.fx;
  l += revL[n] * 1.1 + dL[n] * .5; r += revR[n] * 1.1 + dR[n] * .5;
  L[n] = l; R[n] = r;
}
// soft clip + final 120 ms fade
let pk = 0; for (let n = 0; n < N; n++) { L[n] = Math.tanh(L[n] * .9); R[n] = Math.tanh(R[n] * .9); pk = Math.max(pk, Math.abs(L[n]), Math.abs(R[n])); }
const fade = Math.round(.12 * SR); for (let i = 0; i < fade; i++) { const g = i / fade; L[N - 1 - i] *= g; R[N - 1 - i] *= g; }
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let n = 0; n < N; n++) { buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(L[n] / (pk || 1) * 30000))), 44 + n * 4); buf.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(R[n] / (pk || 1) * 30000))), 46 + n * 4); }
fs.writeFileSync(OUT, buf);
// beat map
const beats = Array.from({ length: V.beats + 1 }, (_, i) => +(i * B).toFixed(4));
fs.writeFileSync(BJ, JSON.stringify({ bpm: BPM, beat: B, beats_per_bar: 4, duration: DUR, beats, bars: beats.filter((_, i) => i % 4 === 0), sections: V.music.map(m => ({ name: m.name, beat: m.at, t: +(m.at * B).toFixed(4) })), scenes: V.scenes.map(s => ({ id: s.id, beat: s.at, t: +(s.at * B).toFixed(4), len_beats: s.len })), kicks: kicks.map(k => +k[0].toFixed(4)) }, null, 1));
console.log('wrote', OUT, DUR.toFixed(1) + 's', 'kicks', kicks.length);
