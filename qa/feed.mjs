#!/usr/bin/env node
/*
 * Smoothness of the Home template feed while scrolling, measured the way a phone would feel it: a Pixel-like phone (412x915, 2.625 DPR,
 * touch), the CPU slowed down (default 4x), a production build, and a programmatic touch fling down through the whole list and back up.
 * Same recorder and trace reading as qa/smooth.mjs (injected, so it works on any build: main and a branch alike).
 *   fling   frames while the page is scrolling (from the first scroll event to 150 ms after the last of each fling), plus Long Animation
 *           Frames and main-thread tasks over the whole scenario
 *   rest    the same numbers with Home sitting still for 3 s (the cards animate)
 *   enter   cards coming into view during a 40 px/frame scrollBy fling (4x CPU): screen frames from the moment a card enters the viewport until its
 *           canvas has a picture (0 = it already had one), and how many cards are still blank at rest
 *   hold    behaviour check (no throttle): the cards on screen must stand still while a slow drag scrolls the list, and move again after
 *           (expected on with feedPauseOnScroll on, off with it off; the script prints PASS/FAIL for the build's defaults)
 *
 *   URLS="main=http://localhost:5198,branch=http://localhost:5199" node qa/feed.mjs
 *   env: THROTTLE (default 4), RUNS (default 3, median is reported), ONLY=fling,rest,enter,hold, OUT=file.json, SPEED (finger speed px/s, default 3700),
 *        FLAGS='{"feedPauseOnScroll":false}' (written to localStorage "postique.flags" before the page loads; older builds ignore it),
 *        DEV_MUSIC=1 turns the Music tab (bar over the cards) on in every build listed (localStorage postique.dev.music; builds without it ignore it)
 *        APP=1 also prints the app's own jank report (the build must serve ?perf; branch only)
 *
 * Headless Chromium here has no real GPU, so texture-upload and compositing costs do not show; main-thread work does.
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
const urls = Object.fromEntries(
  (process.env.URLS || 'main=http://localhost:5198,branch=http://localhost:5199').split(',').map((p) => {
    const i = p.indexOf('=');
    return [p.slice(0, i), p.slice(i + 1)];
  }),
);
const THROTTLE = Number(process.env.THROTTLE || 4);
const RUNS = Number(process.env.RUNS || 3);
const ONLY = (process.env.ONLY || 'fling,rest').split(',');
const SPEED = Number(process.env.SPEED || 3700);
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const PIXEL_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

/** Runs inside the page before any app code: frame gaps, scroll events, Long Animation Frames, long tasks. */
function recorder() {
  const j = (window.__j = { frames: [], scroll: [], loaf: [], long: [] });
  const tick = (now) => {
    j.frames.push(now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  addEventListener('scroll', () => j.scroll.push(performance.now()), { passive: true, capture: true });
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        j.loaf.push({
          start: e.startTime,
          dur: e.duration,
          scripts: (e.scripts || []).map((s) => ({ fn: s.sourceFunctionName || s.invoker || '', src: (s.sourceURL || '').split('/').pop(), line: s.sourceCharPosition, dur: s.duration })),
        });
    }).observe({ type: 'long-animation-frame', buffered: true });
  } catch {
    j.noLoaf = true;
  }
}

const med = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);
const q = (s, p) => (s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0);

/** Gaps between consecutive frame callbacks, only inside the given [start, end] windows (idle time between flings is not counted). */
function frameStats(times, windows) {
  const gaps = [];
  for (const [a, b] of windows) {
    const ts = times.filter((t) => t >= a && t <= b);
    for (let i = 1; i < ts.length; i++) gaps.push(ts[i] - ts[i - 1]);
  }
  const s = [...gaps].sort((a, b) => a - b);
  // Janky = a gap longer than 1.5x the screen's refresh interval; a 60 Hz emulated screen here, so 25 ms.
  const limit = 25;
  return {
    frames: gaps.length,
    p50: q(s, 0.5),
    p95: q(s, 0.95),
    p99: q(s, 0.99),
    max: s[s.length - 1] ?? 0,
    jankyPct: gaps.length ? (100 * gaps.filter((g) => g > limit).length) / gaps.length : 0,
    stalls50: gaps.filter((g) => g > 50).length,
  };
}

/** Main-thread tasks from a Chromium trace, with the biggest events inside each long one. */
function traceTasks(trace) {
  const ev = trace.traceEvents || trace;
  const mainTids = new Set();
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain') mainTids.add(e.pid + ':' + e.tid);
  const mine = ev.filter((e) => e.ph === 'X' && mainTids.has(e.pid + ':' + e.tid));
  let tasks = mine.filter((e) => e.name === 'RunTask');
  if (!tasks.length) tasks = mine.filter((e) => e.name === 'ThreadControllerImpl::RunTask');
  const t0 = Math.min(...tasks.map((t) => t.ts));
  const inWin = tasks.filter((t) => t.dur / 1000 >= 16);
  const sum = (name) => mine.filter((e) => e.name === name).reduce((a, e) => a + e.dur / 1000, 0);
  const out = inWin
    .sort((a, b) => b.dur - a.dur)
    .slice(0, 6)
    .map((t) => {
      const kids = mine
        .filter((e) => e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e.dur > t.dur * 0.15 && !/RunTask/.test(e.name))
        .sort((a, b) => b.dur - a.dur)
        .slice(0, 4)
        .map((e) => `${e.name}${e.args?.data?.functionName ? '(' + e.args.data.functionName + ')' : ''}${e.args?.data?.url ? '@' + String(e.args.data.url).split('/').pop() + ':' + e.args.data.lineNumber : ''} ${(e.dur / 1000).toFixed(0)}ms`);
      return { ms: Math.round(t.dur / 1000), at: Math.round((t.ts - t0) / 1000), cause: kids };
    });
  return {
    over16: inWin.length,
    over50: tasks.filter((t) => t.dur / 1000 >= 50).length,
    maxTask: Math.round(Math.max(0, ...tasks.map((t) => t.dur / 1000))),
    busyMs: Math.round(tasks.reduce((a, t) => a + t.dur / 1000, 0)),
    // Where the main thread spent its time (script, style/layout, paint), over the whole scenario.
    scriptMs: Math.round(sum('FunctionCall') + sum('EvaluateScript')),
    layoutMs: Math.round(sum('UpdateLayoutTree') + sum('Layout')),
    paintMs: Math.round(sum('Paint') + sum('PrePaint') + sum('Layerize') + sum('Commit')),
    decodeMs: Math.round(sum('ImageDecodeTask') + sum('Decode Image') + sum('ImageResize')),
    worst: out,
  };
}

async function openApp(browser, base) {
  const ctx = await browser.newContext({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 2.625,
    isMobile: true,
    hasTouch: true,
    userAgent: PIXEL_UA,
    ignoreHTTPSErrors: true,
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text()) && errors.push(m.text()));
  if (process.env.FLAGS) await page.addInitScript((f) => localStorage.setItem('postique.flags', f), process.env.FLAGS);
  // The Music tab on (Music R1: the bar is fixed over the cards); older builds ignore the key.
  if (process.env.DEV_MUSIC) await page.addInitScript(() => localStorage.setItem('postique.dev.music', '1'));
  await page.addInitScript(recorder);
  await page.goto(base + (process.env.APP ? '/?perf' : '/'));
  await page.waitForSelector('.card');
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp, errors };
}

/** Frames and Long Animation Frames inside the windows where the page was scrolling, and a trace of the whole scenario. */
async function measure(page, browser, work, mode) {
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'v8'] });
  const t0 = await page.evaluate(() => performance.now());
  await work();
  const t1 = await page.evaluate(() => performance.now());
  const trace = JSON.parse((await browser.stopTracing()).toString());
  const j = await page.evaluate(() => window.__j);
  let windows;
  if (mode === 'rest') windows = [[t0, t1]];
  else {
    // One window per fling: scroll events closer than 400 ms belong together (a slow frame here can take 250 ms); the window runs 150 ms past the last one.
    windows = [];
    for (const t of j.scroll.filter((t) => t >= t0 && t <= t1)) {
      const w = windows.at(-1);
      if (w && t - w[1] <= 400) w[1] = t;
      else windows.push([t, t]);
    }
    for (const w of windows) w[1] += 150;
  }
  const inWin = (t) => windows.some(([a, b]) => t >= a && t <= b);
  const loaf = j.loaf.filter((e) => inWin(e.start)).sort((a, b) => b.dur - a.dur);
  return {
    ms: Math.round(t1 - t0),
    flings: mode === 'rest' ? 0 : windows.length,
    scrollMs: Math.round(windows.reduce((a, [x, y]) => a + (y - x), 0)),
    ...frameStats(j.frames, windows),
    loafCount: loaf.length,
    loafMax: Math.round(loaf[0]?.dur ?? 0),
    loafOver50: loaf.filter((l) => l.dur > 50).length,
    loafTop: loaf.slice(0, 3).map((l) => ({ at: Math.round(l.start - t0), dur: Math.round(l.dur), scripts: l.scripts.slice(0, 3).map((s) => `${s.fn || '(anon)'} ${s.src}:${s.line} ${Math.round(s.dur)}ms`) })),
    noLoaf: !!j.noLoaf,
    tasks: traceTasks(trace),
  };
}

const sleep = (page, ms) => page.waitForTimeout(ms);

/**
 * One touch flick (a quick drag of ~800 px, then release; Chromium carries on with its own fling momentum, roughly 3400 px in all) in the
 * given direction (1 = scroll down), then waits until the page has stopped moving. Touch events are sent by hand: CDP's
 * synthesizeScrollGesture does not scroll in this emulation, and a fling needs the event timestamps to measure its velocity.
 */
async function fling(page, cdp, dir) {
  const steps = 13;
  const stepMs = 16;
  const start = dir > 0 ? 850 : 60;
  let ts = Date.now() / 1000;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 206, y: start }], timestamp: ts });
  for (let i = 1; i <= steps; i++) {
    ts += stepMs / 1000;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 206, y: start - dir * i * (SPEED / 1000) * stepMs }], timestamp: ts });
    await page.waitForTimeout(stepMs);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: ts + 0.001 });
  let prev = -1;
  for (let i = 0; i < 60; i++) {
    await sleep(page, 150);
    const y = await page.evaluate(() => scrollY);
    if (Math.abs(y - prev) < 1) return;
    prev = y;
  }
}

async function scenarioFling(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await sleep(page, 2500); // the intro rises, thumbnails near the top load
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const r = await measure(
    page,
    browser,
    async () => {
      // Down through the whole list in flings of about 4 screens each, then back up the same way.
      let guard = 0;
      while ((await page.evaluate(() => scrollY)) < total - 5 && guard++ < 40) await fling(page, cdp, 1);
      await sleep(page, 400);
      guard = 0;
      while ((await page.evaluate(() => scrollY)) > 5 && guard++ < 40) await fling(page, cdp, -1);
    },
    'fling',
  );
  const app = process.env.APP ? await page.evaluate(() => window.__postiqueReport?.()) : undefined;
  await ctx.close();
  return { ...r, listPx: total, errors, app };
}

async function scenarioRest(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await sleep(page, Number(process.env.REST_WARM || 6000)); // fonts are in and the cards have drawn their first pictures
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const r = await measure(page, browser, () => sleep(page, 3000), 'rest');
  await ctx.close();
  return { ...r, errors };
}

/** Hash of the pixels of the card canvases that were in the middle of the screen when `pick` was called (the same ones every time). */
const pickCards = (page) =>
  page.evaluate(() => {
    window.__held = [...document.querySelectorAll('.card-canvas canvas:first-child')].filter((c) => {
      const r = c.getBoundingClientRect();
      return r.top > 150 && r.bottom < 650 && c.width;
    });
    return window.__held.length;
  });
const pixelHash = (page) =>
  page.evaluate(() => {
    let h = 0;
    for (const c of window.__held) {
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      for (let i = 0; i < d.length; i += 97) h = (h * 31 + d[i]) | 0;
    }
    return h;
  });

/** True if the hashed cards change within `ms` (sampled every 100 ms). A story holds its last frame for 1.5 s, so a short look can see nothing move. */
async function changes(page, from, ms) {
  for (let t = 0; t < ms; t += 100) {
    await sleep(page, 100);
    if ((await pixelHash(page)) !== from) return true;
  }
  return false;
}

async function scenarioEnter(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await sleep(page, 5000);
  const blankAtRest = await page.evaluate(() => {
    const has = (c) => {
      if (!c.width) return false;
      const g = c.getContext('2d');
      return [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75]].some(([x, y]) => g.getImageData(Math.floor(c.width * x), Math.floor(c.height * y), 1, 1).data[3] > 0);
    };
    const all = [...document.querySelectorAll('.card-canvas canvas:first-child')];
    return { blank: all.filter((c) => !has(c)).length, cards: all.length };
  });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const r = await page.evaluate(
    () =>
      new Promise((done) => {
        const has = (c) => {
          if (!c.width) return false;
          const g = c.getContext('2d');
          return [[0.5, 0.5], [0.25, 0.25], [0.75, 0.75]].some(([x, y]) => g.getImageData(Math.floor(c.width * x), Math.floor(c.height * y), 1, 1).data[3] > 0);
        };
        let frame = 0;
        const seen = new Map(); // canvas -> { entered, drawn }
        let first = true;
        const io = new IntersectionObserver((es) => {
          for (const e of es) if (e.isIntersecting && !seen.has(e.target) && !first) seen.set(e.target, { entered: frame, drawn: has(e.target) ? frame : -1 });
          first = false;
        });
        for (const c of document.querySelectorAll('.card-canvas canvas:first-child')) io.observe(c);
        const tick = () => {
          frame++;
          scrollBy(0, 40);
          for (const [c, v] of seen) if (v.drawn < 0 && has(c)) v.drawn = frame;
          if (frame < 110) requestAnimationFrame(tick);
          else {
            const waits = [...seen.values()].map((v) => (v.drawn < 0 ? 999 : v.drawn - v.entered)).sort((a, b) => a - b);
            done({ entered: waits.length, p50: waits[Math.floor(waits.length / 2)] ?? 0, max: waits[waits.length - 1] ?? 0, over2: waits.filter((w) => w > 2).length, never: waits.filter((w) => w === 999).length, scrolled: scrollY });
          }
        };
        requestAnimationFrame(tick);
      }),
  );
  await ctx.close();
  return { ...r, ...blankAtRest, errors };
}

async function scenarioHold(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await sleep(page, 4500); // the first thumbnails have arrived
  if (!(await pickCards(page))) throw new Error('no card canvas in the middle of the screen');
  const animatesAtRest = await changes(page, await pixelHash(page), 4000);
  // A slow drag of 2 px every 16 ms for about a second: the page scrolls all the time, but little (the first ~10 steps are touch slop).
  let ts = Date.now() / 1000;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 206, y: 800 }], timestamp: ts });
  const move = async (i) => {
    ts += 0.016;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 206, y: 800 - i * 2 }], timestamp: ts });
    await page.waitForTimeout(16);
  };
  for (let i = 1; i <= 15; i++) await move(i);
  const h1 = await pixelHash(page);
  let held = true;
  for (let i = 16; i <= 50; i++) {
    await move(i);
    if (i % 3 === 0 && (await pixelHash(page)) !== h1) held = false;
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: ts + 0.001 });
  const movesAfter = await changes(page, h1, 4000);
  await ctx.close();
  return { animatesAtRest: animatesAtRest ? 1 : 0, heldWhileScrolling: held ? 1 : 0, movesAfter: movesAfter ? 1 : 0, errors };
}

const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, p + k + '.') : [[p + k, v]]));
function median(runs) {
  const worst = runs.reduce((a, b) => ((b.max ?? 0) > (a.max ?? 0) ? b : a));
  const out = structuredClone(worst);
  for (const [k, v] of flat(runs[0])) {
    if (typeof v !== 'number') continue;
    const vals = runs.map((r) => k.split('.').reduce((o, p) => o?.[p], r)).filter((x) => typeof x === 'number');
    const path = k.split('.');
    let o = out;
    for (const p of path.slice(0, -1)) o = o[p];
    o[path.at(-1)] = med(vals);
  }
  return out;
}

const browser = await chromium.launch({
  args: ['--no-sandbox', '--enable-gpu-rasterization', '--ignore-gpu-blocklist', '--enable-features=CanvasOopRasterization', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'],
  ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}),
});
const results = {};
for (const [name, base] of Object.entries(urls)) {
  results[name] = {};
  for (const sc of ONLY) {
    if (sc === 'enter') {
      const runs = [];
      for (let i = 0; i < RUNS; i++) runs.push(await scenarioEnter(browser, base));
      results[name][sc] = { ...runs.reduce((a, b) => (b.max > a.max ? b : a)), p50: med(runs.map((r) => r.p50)), errors: [...new Set(runs.flatMap((r) => r.errors))] };
      continue;
    }
    if (sc === 'hold') {
      results[name][sc] = await scenarioHold(browser, base);
      continue;
    }
    const runs = [];
    for (let i = 0; i < RUNS; i++) runs.push(await { fling: scenarioFling, rest: scenarioRest }[sc](browser, base));
    results[name][sc] = median(runs);
    results[name][sc].errors = [...new Set(runs.flatMap((r) => r.errors ?? []))];
  }
}
await browser.close();
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(results, null, 1));

const f1 = (n) => (typeof n === 'number' ? n.toFixed(1) : '-');
const names = Object.keys(results);
const scs = [...new Set(names.flatMap((n) => Object.keys(results[n])))].filter((s) => s !== 'hold' && s !== 'enter');
for (const n of names) {
  const e = results[n].enter;
  if (e) console.log(`enter check, ${n}: ${e.entered} cards came into view (scrolled ${e.scrolled} px) · frames until their picture: p50 ${e.p50}, max ${e.max === 999 ? 'never' : e.max}, over 2: ${e.over2}, never drawn: ${e.never} · blank at rest: ${e.blank} of ${e.cards} cards`);
}
for (const n of names) {
  const h = results[n].hold;
  if (h) console.log(`hold check, ${n}: cards animate at rest ${h.animatesAtRest ? 'yes' : 'NO'} · stand still while scrolling ${h.heldWhileScrolling ? 'yes' : 'no'} · move again after ${h.movesAfter ? 'yes' : 'NO'}`);
}
if (!scs.length) process.exit(0);
console.log(`\nFeed scroll: ${THROTTLE}x CPU, ${RUNS} runs (median), Pixel-like 412x915 @2.625, finger ${SPEED} px/s\n`);
console.log('| scenario | build | frames | p50 | p95 | p99 | max | janky % | stalls>50 | LoAF n / >50 / max | tasks>16 / >50 / max | busy ms (script / layout / paint / decode) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const sc of scs)
  for (const n of names) {
    const r = results[n][sc];
    if (!r) continue;
    const t = r.tasks;
    console.log(`| ${sc} | ${n} | ${r.frames} | ${f1(r.p50)} | ${f1(r.p95)} | ${f1(r.p99)} | ${f1(r.max)} | ${f1(r.jankyPct)} | ${r.stalls50} | ${r.noLoaf ? 'n/a' : `${r.loafCount} / ${r.loafOver50} / ${r.loafMax}`} | ${t.over16} / ${t.over50} / ${t.maxTask} | ${t.busyMs} (${t.scriptMs} / ${t.layoutMs} / ${t.paintMs} / ${t.decodeMs}) |`);
  }
console.log('\nWorst main-thread tasks (ms, with the biggest events inside):');
for (const n of names)
  for (const sc of scs) {
    const r = results[n][sc];
    if (!r) continue;
    for (const t of r.tasks.worst.slice(0, 3)) console.log(`  ${n}/${sc}: ${t.ms} ms  ${t.cause.join(' | ') || '(no child above 15%)'}`);
    for (const l of r.loafTop.slice(0, 2)) console.log(`  ${n}/${sc}: LoAF ${l.dur} ms at +${l.at}  ${l.scripts.join(' | ')}`);
  }
for (const n of names) if (results[n].fling?.app) console.log(`\nApp report (${n}):\n${results[n].fling.app}`);
const errs = names.flatMap((n) => scs.flatMap((sc) => results[n][sc]?.errors ?? []));
console.log(errs.length ? '\nconsole/page errors: ' + [...new Set(errs)].join(' | ') : '\n0 console or page errors');
