#!/usr/bin/env node
/*
 * How long the app takes to start: a cold start of a production build in a clean browser profile, phone size (412x915, 2.625 DPR), CPU slowed down.
 * Builds are taken in turn (A B A B ...), so a busy moment of the machine falls on both. Run it with nothing else running.
 *   DIRS="r1=/path/dist,branch=dist" node qa/home-start.mjs
 *   env: THROTTLE (6), RUNS (5, median), SECS (12: how long to watch), PROFILE=1 (time per function and, in a build with the marks, per card), OUT=file.json
 *
 *   tbt      blocking time: the part of every main-thread task over 50 ms, from navigation to SECS
 *   long     time in tasks over 50 ms; `max` is the longest one
 *   gap4     the four longest waits between two screen frames, summed (what Choreographer's "skipped frames" counts on the emulator)
 *   cards    the first card is in the page
 *   drawn    every card on screen has a picture
 *   gone     nothing covers Home any more (the opening is over); in a build without one, the first card
 *   shown    the later of `drawn` and `gone`: what a person sees
 *   quiet    end of the last task over 200 ms
 *   tap      a tap on the Settings button, sent the moment it can be touched (the opening covers it at first): from then until the next frame after the click was handled
 */
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const dirs = (process.env.DIRS || 'branch=dist').split(',').map((p) => p.split('='));
const THROTTLE = Number(process.env.THROTTLE || 6);
const RUNS = Number(process.env.RUNS || 5);
const SECS = Number(process.env.SECS || 12);
const PROFILE = !!process.env.PROFILE;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };
const serve = (dir) =>
  new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const f = path.join(dir, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
      if (!f.startsWith(path.resolve(dir)) || !fs.existsSync(f)) return r.writeHead(404).end();
      r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }).end(fs.readFileSync(f));
    });
    s.listen(0, () => ok({ url: `http://localhost:${s.address().port}/`, close: () => s.close() }));
  });

function recorder() {
  const j = (window.__j = { frames: [], long: [], cards: 0, drawn: 0, gone: 0 });
  const tick = (now) => {
    j.frames.push(performance.now());
    if (!j.cards && document.querySelector('.card')) j.cards = now;
    if (j.cards && !j.gone && !document.getElementById('opening')) j.gone = now;
    if (j.cards && !j.drawn) {
      const on = [...document.querySelectorAll('.card canvas:not(.ghost)')].filter((c) => {
        const r = c.getBoundingClientRect();
        return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
      });
      const has = (c) => {
        const o = document.createElement('canvas');
        o.width = o.height = 4;
        const g = o.getContext('2d');
        g.drawImage(c, 0, 0, 4, 4);
        return g.getImageData(0, 0, 4, 4).data.some((v) => v);
      };
      // At most ten looks a second, so the check itself stays small.
      if (on.length && now - (j.looked ?? 0) > 100 && ((j.looked = now), on.every(has))) j.drawn = performance.now();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new PerformanceObserver((l) => l.getEntries().forEach((e) => j.long.push([e.startTime, e.duration]))).observe({ type: 'longtask', buffered: true });
}
/** The tap: a second page load, so it does not change the numbers above. */
function tapper() {
  const t = setInterval(() => {
    const b = document.querySelector('.home .top .tr button:last-child');
    if (!b) return;
    const r = b.getBoundingClientRect();
    if (!b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) return;
    clearInterval(t);
    b.addEventListener('click', () => requestAnimationFrame(() => setTimeout(() => (window.__tap = performance.now()))));
    window.__btn = { x: r.x + r.width / 2, y: r.y + r.height / 2, at: performance.now() };
    console.log('btn ' + JSON.stringify(window.__btn));
  }, 4);
}
const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];

// Fonts come from the network: fetched once and answered from here, so every run gets them equally fast.
const kept = new Map();
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
async function open(url, init) {
  const browser = await chromium.launch({ ...(proxy ? { proxy: { server: proxy, bypass: 'localhost' } } : {}) });
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2.625, isMobile: true, hasTouch: true, serviceWorkers: 'block', ignoreHTTPSErrors: true });
  await ctx.route((u) => u.hostname !== 'localhost', async (route) => {
    const u = route.request().url();
    if (!/fonts\.(googleapis|gstatic)\.com/.test(u)) return route.abort();
    if (!kept.has(u)) {
      const r = await route.fetch().catch(() => null);
      if (!r) return route.abort();
      kept.set(u, { status: r.status(), headers: r.headers(), body: await r.body() });
    }
    return route.fulfill(kept.get(u));
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(init);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  return { browser, page, cdp, errors, url };
}

async function start(url) {
  const { browser, page, cdp, errors } = await open(url, recorder);
  if (PROFILE) {
    await cdp.send('Profiler.enable');
    await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
    await cdp.send('Profiler.start');
  }
  await page.goto(url, { waitUntil: 'commit' });
  await page.waitForTimeout(SECS * 1000);
  const prof = PROFILE ? (await cdp.send('Profiler.stop')).profile : null;
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  const j = await page.evaluate(() => ({ ...window.__j, marks: performance.getEntriesByType('measure').map((m) => [m.name, m.startTime, m.duration]) }));
  await browser.close();
  const long = j.long.filter(([s]) => s < SECS * 1000);
  const gaps = j.frames.map((f, i) => f - (j.frames[i - 1] ?? 0)).sort((a, b) => b - a);
  return {
    tbt: long.reduce((n, [, d]) => n + d - 50, 0),
    long: long.reduce((n, [, d]) => n + d, 0),
    max: Math.max(0, ...long.map(([, d]) => d)),
    gap4: gaps.slice(0, 4).reduce((n, g) => n + g, 0),
    cards: j.cards,
    drawn: j.drawn,
    gone: j.gone,
    shown: j.drawn && j.gone && Math.max(j.drawn, j.gone),
    quiet: Math.max(0, ...long.filter(([, d]) => d > 200).map(([s, d]) => s + d)),
    tasks: long, marks: j.marks, prof, errors,
  };
}
async function tap(url) {
  const { browser, page, cdp } = await open(url, tapper);
  const btn = new Promise((ok) => page.on('console', (m) => m.text().startsWith('btn ') && ok(JSON.parse(m.text().slice(4)))));
  await page.goto(url, { waitUntil: 'commit' });
  const { x, y, at } = await btn;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(() => window.__tap, null, { timeout: 60000 });
  const t = await page.evaluate(() => window.__tap);
  await browser.close();
  return { tap: t - at, tapAt: t };
}

/** Self time and time including callees, per function. */
function report(p) {
  const by = new Map(p.nodes.map((n) => [n.id, n]));
  const self = new Map();
  p.samples.forEach((id, i) => self.set(id, (self.get(id) || 0) + p.timeDeltas[i] / 1000));
  const selfF = new Map(), totF = new Map();
  const name = (n) => `${n.callFrame.functionName || '(anon)'}@${n.callFrame.url.split('/').pop()}:${n.callFrame.lineNumber + 1}`;
  const walk = (n, open) => {
    const k = name(n);
    const fresh = !open.has(k);
    if (fresh) open.add(k);
    let t = self.get(n.id) || 0;
    selfF.set(k, (selfF.get(k) || 0) + t);
    for (const c of n.children || []) t += walk(by.get(c), open);
    if (fresh) open.delete(k), totF.set(k, (totF.get(k) || 0) + t);
    return t;
  };
  walk(p.nodes[0], new Set());
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${v.toFixed(0).padStart(7)}  ${k}`).join('\n');
  return `SELF ms\n${top(selfF, 28)}\nTOTAL ms\n${top(totF, 60)}`;
}

const served = [];
for (const [name, dir] of dirs) served.push({ name, ...(await serve(path.resolve(dir))), runs: [], taps: [] });
await start(served[0].url); // fills the font store; not counted
for (let i = 0; i < RUNS; i++)
  for (const s of served) {
    s.runs.push(await start(s.url));
    if (!PROFILE) s.taps.push(await tap(s.url));
  }
const KEYS = ['tbt', 'long', 'max', 'gap4', 'cards', 'drawn', 'gone', 'shown', 'quiet'];
console.log(`cold start, ${THROTTLE}x CPU, ${RUNS} runs, median ms (range)`);
for (const s of served) {
  const f = (a) => `${med(a).toFixed(0)} (${Math.min(...a).toFixed(0)}-${Math.max(...a).toFixed(0)})`;
  console.log(s.name.padEnd(8), KEYS.map((k) => `${k} ${f(s.runs.map((r) => r[k]))}`).join('  '), s.taps.length ? `tap ${f(s.taps.map((t) => t.tap))}  tapAt ${f(s.taps.map((t) => t.tapAt))}` : '');
  const errs = s.runs.flatMap((r) => r.errors);
  if (errs.length) console.log('  page errors:', [...new Set(errs)].join(' | '));
  if (PROFILE) {
    const r = s.runs[0];
    console.log('  tasks > 150 ms:', r.tasks.filter((t) => t[1] > 150).map(([a, d]) => `${a.toFixed(0)}+${d.toFixed(0)}`).join(' '));
    const m = new Map();
    for (const [n, , d] of r.marks) m.set(n, [(m.get(n)?.[0] || 0) + d, (m.get(n)?.[1] || 0) + 1, Math.max(m.get(n)?.[2] || 0, d)]);
    console.log([...m].sort((a, b) => b[1][0] - a[1][0]).map(([n, [d, c, x]]) => `  ${n}: ${d.toFixed(0)} ms in ${c}, longest ${x.toFixed(0)}`).join('\n'));
    console.log(report(r.prof));
  }
  s.close();
}
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(served.map(({ name, runs, taps }) => ({ name, runs: runs.map(({ prof, marks, ...r }) => r), taps }))));
process.exit(0);
