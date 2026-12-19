// SFX layer (synthesised, deterministic): bubble pops, typing ticks, whooshes on whips/wipes, taps, notification ding, impact on the logo.
// Event times come from timeline.json + footage/marks.json (same maths as film.js), so they land on the beat grid.
// usage: node sfx.mjs <variant> <out.wav>
import fs from 'node:fs';
const TL = JSON.parse(fs.readFileSync(new URL('../timeline.json', import.meta.url))), MK = JSON.parse(fs.readFileSync(new URL('../footage/marks.json', import.meta.url)));
const variant = process.argv[2] || '30', OUT = process.argv[3] || 'sfx.wav';
const V = TL.variants[variant], B = 60 / TL.bpm, SR = 44100, N = Math.round(V.beats * B * SR), TAU = Math.PI * 2;
const L = new Float32Array(N), R = new Float32Array(N); let seed = 99; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 * 2 - 1;
const rb = b => b * B, mtof = m => 440 * 2 ** ((m - 69) / 12);
function put(t0, len, fn, g = 1, pan = 0) { const s0 = Math.round(t0 * SR); if (s0 < 0) return; const n = Math.min(Math.round(len * SR), N - s0); for (let i = 0; i < n; i++) { const v = fn(i / SR) * g; L[s0 + i] += v * (1 - pan) * .9; R[s0 + i] += v * (1 + pan) * .9; } }
function whoosh(tc, dur, f0, f1, g = 1, up = true) { let lo = 0, bd = 0; put(tc - dur * .55, dur, (t) => { const p = t / dur, fc = f0 * (f1 / f0) ** (up ? p : 1 - p), f = 2 * Math.sin(Math.PI * fc / SR), x = rnd(); lo += f * bd; const hi = x - lo - .4 * bd; bd += f * hi; return bd * Math.sin(Math.PI * p) ** 2 * 1.6; }, g * .5, rnd() * .3); }
function pop(t0, f = 700, g = 1, pan = 0) { let ph = 0; put(t0, .14, (t) => { ph += TAU * (f * (.55 + .45 * Math.exp(-t / .03))) / SR; return (Math.sin(ph) * Math.exp(-t / .045) + (t < .003 ? rnd() * .4 : 0)) ; }, g * .7, pan); }
function tick(t0, g = 1) { let p = 0; put(t0, .02, (t) => { const x = rnd(), y = x - p; p = x; return (y * .6 + Math.sin(TAU * 2400 * t) * .5) * Math.exp(-t / .004); }, g * .35, rnd() * .4); }
function bell(t0, m, g = 1, dec = .9) { const f = mtof(m); put(t0, dec * 3, (t) => { const e = Math.min(1, t / .002) * Math.exp(-t / dec); return (Math.sin(TAU * f * t + 2.5 * Math.exp(-t / .3) * Math.sin(TAU * f * 3.5 * t)) * .6 + Math.sin(TAU * f * 2.01 * t) * .15 * Math.exp(-t / .3)) * e; }, g * .5); }
function thud(t0, g = 1) { let ph = 0; put(t0, 1.2, (t) => { ph += TAU * (36 + 70 * Math.exp(-t / .08)) / SR; return Math.sin(ph) * Math.exp(-t / .45); }, g * .9); }
function crash(t0, g = 1) { let lp = 0; put(t0, .9, (t) => { lp += .35 * (rnd() - lp); return (rnd() - lp * .6) * Math.exp(-t / .22) * .5; }, g * .5); }
const sw = (t, g = 1) => whoosh(t, .22, 600, 5000, g * .7, true);
for (const sc of V.scenes) {
  const a = sc.at;
  if (sc.id === 'chat') {
    whoosh(rb(a) + .15, .3, 300, 1800, .5, true);
    sc.msgs.forEach((b, i) => { const me = i < 2, t = rb(b); if (me) { for (let k = rb(b) - .85; k < t - .07; k += .075) tick(k, .5 + Math.random() * 0 + (k * 7 % 1) * .3); sw(t - .04, .8); pop(t, 560, .9); } else pop(t, 880, .9, .2); });
    const [ta, tz] = sc.typing[0]; for (let k = rb(ta) + .1; k < rb(tz) - .15; k += .3) pop(k, 1100, .22, -.2);
    whoosh(rb(a + sc.len) - .02, .5, 150, 3500, 1, true); thud(rb(a + sc.len), .8);
  }
  if (sc.id === 'intro') { const h = sc.hits; sw(rb(h[0]), .8); pop(rb(h[1]), 620, 1); bell(rb(h[1]) + .12, 96, .6, .6); sw(rb(h[2]), .7); for (let i = 0; i < 8; i++) tick(rb(h[2]) + i * .045, .5); pop(rb(h[2]) + .5, 1000, .5); }
  if (sc.id === 'words') sc.hits.forEach((b, i) => { sw(rb(b), .9); if (i === 2) pop(rb(b) + .2, 420, .9); });
  if (sc.id === 'tag') sc.hits.forEach((b, i) => { sw(rb(b), .9); pop(rb(b) + .02, 380 + i * 60, .8); if (i === 2) { bell(rb(b) + .2, 91, .7, .8); } });
  if (sc.id === 'app') {
    const nm = ['card_tap', 'photo_add', 'look_warm', 'preview'];
    sc.cuts.forEach((c, ci) => { const t = rb(c); whoosh(t - .01, .3, 400, 4200, 1, true); const main = MK[nm[ci]].t, tm = rb(c + sc.align[ci]), end = rb(ci + 1 < sc.cuts.length ? sc.cuts[ci + 1] : sc.at + sc.len);
      for (const n of ['card_tap', 'look_tab', 'look_warm', 'look_vivid', 'preview', 'photo_add']) { const m = MK[n]; if (!m || m.x === undefined) continue; const tt = tm + (m.t - main); if (tt >= t && tt < end - .05) { tick(tt, 1.2); pop(tt + .01, 300, .3); } }
      if (ci === 3) { bell(tm + .55, 91, .7, 1.0); bell(tm + .67, 96, .6, 1.0); } if (ci === 1) { pop(tm + .35, 760, .6); } if (ci === 2) bell(tm + .6, 88, .4, .6); });
  }
  if (sc.id === 'notif') { const [h0, h1] = sc.hits; whoosh(rb(h0) - .05, .3, 2500, 500, .8, false); bell(rb(h0), 96, 1, .9); bell(rb(h0) + .17, 103, .8, .9); pop(rb(h0) + .3, 900, .6); sw(rb(h1) - .04, .8); pop(rb(h1), 520, 1); for (let i = 0; i < 18; i++) tick(rb(h1) + .05 + (i * i % 17) * .04, .45); bell(rb(h1) + .1, 100, .5, .5); }
  if (sc.id === 'logo') { const t = rb(sc.hits[0]); thud(t, 1); crash(t, .9); [88, 91, 95, 100].forEach((m, i) => bell(t + .1 + i * .09, m, .55, 1.4)); pop(t + .27, 700, .6); for (let i = 0; i < 8; i++) tick(t + .26 + i * .045, .4); pop(t + .66, 1000, .6); }
}
for (const w of V.wipes || []) whoosh(rb(w), .42, 300, 5500, 1.1, true);
let pk = 0; for (let i = 0; i < N; i++) pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i]));
const buf = Buffer.alloc(44 + N * 4); buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) { buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] / pk * .9)) * 32767), 44 + i * 4); buf.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] / pk * .9)) * 32767), 46 + i * 4); }
fs.writeFileSync(OUT, buf); console.log('sfx', OUT);
