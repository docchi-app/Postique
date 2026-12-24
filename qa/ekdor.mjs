#!/usr/bin/env node
/*
 * Ek Dor (w3-ekdor, season 1) checks, against a running dev server (npm run dev, port 5173):
 *  1. schedule: at 60 / 70 / 90 / 120 / 175 BPM and with no music, Short and Long: five stations in order, each landing on a beat position of the plan,
 *     rests of at least half a beat, the pull-back starts after the last rest and lasts 2 beats.
 *  2. photo area at rest: every station's print, drawn with solid-colour photos, covers at least 60% of the frame (at 360x640, push-in included).
 *  3. purity: the same frame drawn twice, and after other frames, has the same pixels (no state leaks between frames; scrub = play = export).
 *  4. safe zone: the text of every station at rest and of the pull-back sits clear of the Reels bands (qa lint, preset reels, strict).
 *  5. perf (PERF=1): p50 / p95 / max ms of every frame of the video at 540 px wide, w3-ekdor against w2-beatdump on the same page.
 *   node qa/ekdor.mjs      (env URL; PERF=1 for the perf table; OUT=dir keeps rest-frame PNGs)
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const url = process.env.URL || 'http://localhost:5173';
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await (await browser.newContext()).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());
let bad = 0;
const ok = (c, m) => (console.log(c ? 'ok  ' : 'FAIL', m), c || bad++);

// 1. schedule
const SONGS = [undefined, { bpm: 30 }, { bpm: 45 }, { bpm: 60 }, { bpm: 70 }, { bpm: 90 }, { bpm: 120 }, { bpm: 175 }];
const sched = [];
for (const len of ['short', 'long'])
  for (const music of SONGS) {
    const reel = { len, tr: 'auto', music };
    const r = await page.evaluate(async (a) => {
      const m = await import('/src/templates/wave3/ekdor.ts');
      const input = { id: 'w3-ekdor', reel: a };
      const plan = window.qa.plan(input);
      return { plan: { frames: plan.frames, beats: plan.beatFrames.length - 1, bf: plan.beatFrames }, s: m.ekDorSchedule(plan) };
    }, reel);
    const label = `${len} ${music ? music.bpm + ' BPM' : 'no music'} (${r.plan.beats} beats, ${(r.plan.frames / 30).toFixed(1)} s)`;
    const st = r.s.stops;
    const inOrder = st.length === 5 && st.every((s, i) => s.tRest > s.tL + 0.2 && (i === 0 || s.tL > st[i - 1].tRest + 0.1));
    // Landings sit on half beats (whole beats from 2 beats a station); a very slow song (under 12 beats) is evenly spaced instead.
    const onBeats = r.plan.beats < 12 || st.every((s) => Math.abs(s.b * 2 - Math.round(s.b * 2)) < 1e-9);
    const pull = r.s.T - r.s.tP;
    const finite = [r.s.T, r.s.tP, r.s.zd, ...st.flatMap((s) => [s.b, s.tL, s.tRest])].every(Number.isFinite);
    ok(finite && inOrder && onBeats && st[4].tRest <= r.s.tP + 1e-6 && pull >= 0.6 && pull <= 2 * (r.s.T / r.plan.beats) + 0.02 && st[0].b >= 1, `${label}: stations at beats ${st.map((s) => s.b).join(', ')}; rests ${st.map((s) => (s.tRest - s.tL).toFixed(2)).join(', ')} s; pull-back ${pull.toFixed(2)} s`);
    sched.push({ reel, label, s: r.s, frames: r.plan.frames });
  }

// 1b. review fixes (M1, S2): photo 1 within ~0.8 s, every Short rest >= 0.8 s at no music / 70 / 120 / 175 BPM, the caption fully visible >= 0.6 s
// (it fades in 0.26 s after the landing and starts to fade 0.1 s after the rest ends), Long glide <= rest.
for (const c of sched) {
  const st = c.s.stops;
  const key = /^short (no music|70|120|175)/.test(c.label);
  if (key) {
    ok(st[0].tL <= 0.9, `${c.label}: photo 1 lands at ${st[0].tL.toFixed(2)} s (<= 0.9)`);
    const rests = st.map((s) => s.tRest - s.tL);
    ok(rests.every((r) => r >= 0.8) && rests.every((r) => r + 0.1 - 0.26 >= 0.6), `${c.label}: rests ${rests.map((r) => r.toFixed(2)).join(', ')} s (>= 0.8, caption fully visible >= 0.6)`);
  }
  if (/^long 175/.test(c.label)) ok(st.slice(0, 4).every((s, i) => st[i + 1].tL - s.tRest <= s.tRest - s.tL), `${c.label}: glide <= rest`);
}

// 1c. the kite stays inside the frame with a margin until the pull-back (lead, 2nd round): its middle between x 40 and 275 of 360 at every frame.
for (const c of sched.filter((x) => /^(short (no music|120|175)|long 120)/.test(x.label))) {
  const r = await page.evaluate(async (a) => {
    const m = await import('/src/templates/wave3/ekdor.ts');
    const plan = window.qa.plan({ id: 'w3-ekdor', reel: a.reel });
    let lo = 1e9, hi = -1e9;
    for (let f = 0; f < a.tP * 30; f++) {
      const x = m.ekDorKiteX(plan, f / 30);
      lo = Math.min(lo, x);
      hi = Math.max(hi, x);
    }
    return { lo, hi };
  }, { reel: c.reel, tP: c.s.tP });
  ok(r.lo >= 40 && r.hi <= 275, `${c.label}: the kite's middle stays between x ${r.lo.toFixed(0)} and ${r.hi.toFixed(0)} (40 to 275 allowed)`);
}

// 2. photo area at rest, with solid magenta photos; and the print is centred and settled (M1): the photo's box is centred on x = 180 (+-3 px) at
// the middle and at the very end of every rest, in Short (none, 70, 120, 175 BPM) and Long.
await page.evaluate(() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#FF00FF';
  g.fillRect(0, 0, 64, 64);
  return window.qa.addPhoto('solid', c.toDataURL('image/png').split(',')[1]);
});
const OUT = process.env.OUT;
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const measure = (a) =>
  page.evaluate(async (a) => {
    const url = window.qa.shot({ id: 'w3-ekdor', real: true, use: Array(5).fill('solid'), t: a.t, scale: 1, reel: a.reel });
    const im = new Image();
    im.src = url;
    await im.decode();
    const cv = document.createElement('canvas');
    cv.width = im.width;
    cv.height = im.height;
    const g = cv.getContext('2d');
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    let n = 0, x0 = 1e9, x1 = -1;
    for (let k = 0; k < d.length; k += 4)
      if (d[k] > 200 && d[k + 1] < 60 && d[k + 2] > 200) {
        n++;
        const x = (k / 4) % cv.width;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
    return { area: n / (cv.width * cv.height), x0, x1 };
  }, a);
for (const c of sched.filter((x) => /^(short (no music|70|120|175)|long 120)/.test(x.label))) {
  const areas = [];
  let off = 0;
  for (let i = 0; i < 5; i++) {
    const st = c.s.stops[i];
    const mid = st.tL + (st.tRest - st.tL) * 0.6;
    const end = st.tRest - 0.03;
    const [m, e] = [await measure({ t: mid, reel: c.reel }), await measure({ t: end, reel: c.reel })];
    areas.push(m.area);
    off = Math.max(off, Math.abs((m.x0 + m.x1) / 2 - 180), Math.abs((e.x0 + e.x1) / 2 - 180));
  }
  ok(areas.every((a) => a >= 0.6), `${c.label}: photo area at rest ${areas.map((a) => (a * 100).toFixed(1) + '%').join(', ')} (>= 60%)`);
  ok(off <= 3, `${c.label}: the photo is centred at mid-rest and at the end of every rest (worst offset ${off.toFixed(1)} px, <= 3)`);
}

// 3. purity
{
  const c = sched.find((x) => /^long 120/.test(x.label));
  const ts = [0, 1.3, c.s.stops[2].tL + 0.3, c.s.tP + 0.4, c.s.T - 0.05];
  const hashes = await page.evaluate((a) => {
    const h = (t) => window.qa.shot({ id: 'w3-ekdor', t, scale: 1, reel: a.reel });
    const first = a.ts.map(h);
    const again = [...a.ts].reverse().map(h).reverse();
    return first.map((u, i) => u === again[i]);
  }, { ts, reel: c.reel });
  ok(hashes.every(Boolean), 'the same frame drawn again after other frames is identical (draw() is a pure function of the frame)');
}

// 4. safe zone
{
  let worst = 0;
  const rows = [];
  for (const c of [sched.find((x) => /^short no music/.test(x.label)), sched.find((x) => /^long 175/.test(x.label)), sched.find((x) => /^short 70/.test(x.label))])
    for (const mode of ['default', 'hinglish', 'hi', 'en', 'realhi']) {
      const ts = [...c.s.stops.map((s) => s.tL + Math.min(0.8, (s.tRest - s.tL) * 0.7)), c.s.T - 0.1];
      for (const t of ts) {
        const hits = await page.evaluate((a) => window.qa.lint({ id: 'w3-ekdor', text: a.mode, preset: 'reels', t: a.t, reel: a.reel }), { t, mode, reel: c.reel });
        if (hits.length) rows.push(`${c.label} ${mode} t=${t.toFixed(2)}: ${JSON.stringify(hits.map((h) => h.text + '@' + h.band))}`);
        worst += hits.length;
      }
    }
  ok(worst === 0, `text clear of the Reels bands at every rest and the pull-back, 5 text modes${rows.length ? '\n  ' + rows.slice(0, 6).join('\n  ') : ''}`);
}

// 5. perf
if (process.env.PERF) {
  const q = (xs, p) => xs[Math.min(xs.length - 1, Math.floor(xs.length * p))];
  for (const id of ['w2-beatdump', 'w3-ekdor', 'w2-beatdump', 'w3-ekdor'])
    for (const len of ['short', 'long']) {
      const ft = await page.evaluate((a) => window.qa.frameTimes(a), { id, reel: { len, tr: 'cut' }, w: 540 });
      const ms = ft.map((x) => x.ms).sort((a, b) => a - b);
      console.log(`perf ${id} ${len}: ${ms.length} frames, p50 ${q(ms, 0.5).toFixed(2)} ms, p95 ${q(ms, 0.95).toFixed(2)} ms, max ${ms[ms.length - 1].toFixed(2)} ms`);
    }
}
ok(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close();
process.exit(bad ? 1 : 0);
