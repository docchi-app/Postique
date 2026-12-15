#!/usr/bin/env node
/*
 * Smoothness of the live preview, measured the way a phone would feel it: a Pixel-like phone (412x915, 2.625 DPR, touch), the CPU slowed
 * down (default 4x), and every frame time, Long Animation Frame and main-thread task recorded while three things happen:
 *   open    open a story template from Home and let the intro play for 3 s
 *   filter  add 6 photos, pick a filter, then drag its strength slider back and forth
 *   swipe   open a carousel and swipe through its slides
 * The recorder is injected by this script, so it works on any build (main and a branch alike).
 *
 *   URLS="main=http://localhost:5198,branch=http://localhost:5199" node qa/smooth.mjs
 *   env: THROTTLE (default 4), RUNS (default 3, median is reported), ONLY=open,filter,swipe, OUT=file.json, TPL=bento (story), CAR=catalogue,
 *        FLAGS='{"filterBitmap":false}' (written to localStorage "postique.flags" before the page loads; builds without flags ignore it)
 *
 * Headless Chromium here has no real GPU, so texture-upload costs (a canvas that lives in system memory) do not show; main-thread work does.
 * "tasks > 16 ms" come from a Chromium trace of the renderer main thread (RunTask events) with the longest children named as the cause.
 */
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
const ONLY = (process.env.ONLY || 'open,filter,swipe').split(',');
const TPL = process.env.TPL || 'bento';
const CAR = process.env.CAR || 'catalogue';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const PIXEL_UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36';

/** Runs inside the page before any app code: frame gaps, Long Animation Frames. */
function recorder() {
  const j = (window.__j = { frames: [], loaf: [], long: [] });
  const tick = (now) => {
    j.frames.push(now);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries())
        j.loaf.push({
          start: e.startTime,
          dur: e.duration,
          block: e.blockingDuration,
          scripts: (e.scripts || []).map((s) => ({ fn: s.sourceFunctionName || s.invoker || '', src: (s.sourceURL || '').split('/').pop(), line: s.sourceCharPosition, dur: s.duration, type: s.invokerType })),
        });
    }).observe({ type: 'long-animation-frame', buffered: true });
  } catch {
    j.noLoaf = true;
  }
  try {
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) j.long.push({ start: e.startTime, dur: e.duration });
    }).observe({ type: 'longtask', buffered: true });
  } catch {
    /* none */
  }
}

/** A photo like a phone makes: 3000x4000, gradients and shapes (compresses like a real picture). Returns a JPEG as base64. */
function makePhoto(seed) {
  const c = document.createElement('canvas');
  c.width = 3000;
  c.height = 4000;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 3000, 4000);
  gr.addColorStop(0, `hsl(${(seed * 47) % 360} 70% 55%)`);
  gr.addColorStop(1, `hsl(${(seed * 47 + 120) % 360} 60% 30%)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, 3000, 4000);
  let s = seed * 7919 + 1;
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296);
  for (let i = 0; i < 160; i++) {
    g.fillStyle = `hsla(${rnd() * 360} 60% ${30 + rnd() * 50}% / ${0.2 + rnd() * 0.5})`;
    g.beginPath();
    g.ellipse(rnd() * 3000, rnd() * 4000, 40 + rnd() * 400, 40 + rnd() * 400, rnd() * 3, 0, 7);
    g.fill();
  }
  return c.toDataURL('image/jpeg', 0.85).split(',')[1];
}

const med = (a) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : 0);
const q = (s, p) => (s.length ? s[Math.min(s.length - 1, Math.floor(s.length * p))] : 0);

function frameStats(times, t0, t1) {
  const ts = times.filter((t) => t >= t0 && t <= t1);
  const gaps = [];
  for (let i = 1; i < ts.length; i++) gaps.push(ts[i] - ts[i - 1]);
  const s = [...gaps].sort((a, b) => a - b);
  const base = q(s, 0.5) || 16.7;
  return {
    frames: gaps.length,
    p50: q(s, 0.5),
    p95: q(s, 0.95),
    p99: q(s, 0.99),
    max: s[s.length - 1] ?? 0,
    jankyPct: gaps.length ? (100 * gaps.filter((g) => g > 1.5 * base).length) / gaps.length : 0,
    stalls50: gaps.filter((g) => g > 50).length,
  };
}

/** Main-thread tasks from a Chromium trace, with the biggest events inside each long one. */
function traceTasks(trace) {
  const ev = trace.traceEvents || trace;
  const mainTids = new Set();
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name' && e.args?.name === 'CrRendererMain') mainTids.add(e.pid + ':' + e.tid);
  const mine = ev.filter((e) => e.ph === 'X' && mainTids.has(e.pid + ':' + e.tid));
  // Chromium emits each task under two names; count one of them.
  let tasks = mine.filter((e) => e.name === 'RunTask');
  if (!tasks.length) tasks = mine.filter((e) => e.name === 'ThreadControllerImpl::RunTask');
  const t0 = Math.min(...tasks.map((t) => t.ts));
  const inWin = tasks.filter((t) => t.dur / 1000 >= 16);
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
  await page.addInitScript(recorder);
  await page.goto(base + '/');
  await page.waitForSelector('.card');
  const cdp = await ctx.newCDPSession(page);
  return { ctx, page, cdp, errors };
}

async function measure(page, browser, work) {
  await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'v8'] });
  const t0 = await page.evaluate(() => performance.now());
  await work();
  const t1 = await page.evaluate(() => performance.now());
  const trace = JSON.parse((await browser.stopTracing()).toString());
  const j = await page.evaluate(() => window.__j);
  const loaf = j.loaf.filter((e) => e.start >= t0 && e.start <= t1).sort((a, b) => b.dur - a.dur);
  return {
    ms: Math.round(t1 - t0),
    ...frameStats(j.frames, t0, t1),
    loafCount: loaf.length,
    loafMax: Math.round(loaf[0]?.dur ?? 0),
    loafOver50: loaf.filter((l) => l.dur > 50).length,
    loafTop: loaf.slice(0, 3).map((l) => ({ at: Math.round(l.start - t0), dur: Math.round(l.dur), scripts: l.scripts.slice(0, 3).map((s) => `${s.fn || '(anon)'} ${s.src}:${s.line} ${Math.round(s.dur)}ms`) })),
    noLoaf: !!j.noLoaf,
    tasks: traceTasks(trace),
  };
}

const sleep = (page, ms) => page.waitForTimeout(ms);
const rafs = (page, n) => page.evaluate((n) => new Promise((r) => { let i = 0; const f = () => (++i >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);

async function scenarioOpen(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await sleep(page, 1500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const r = await measure(page, browser, async () => {
    await page.locator(`button.card:has(.live[style*="card-${TPL}"])`).click();
    await sleep(page, 3600);
  });
  await ctx.close();
  return { ...r, errors };
}

async function scenarioFilter(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await page.locator(`button.card:has(.live[style*="card-${TPL}"])`).click();
  await page.waitForSelector('input[type=file][multiple]', { state: 'attached' });
  await sleep(page, 1200);
  const photos = [];
  for (let i = 0; i < 6; i++) photos.push({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from(await page.evaluate(makePhoto, i + 1), 'base64') });
  await page.setInputFiles('input[type=file][multiple]', photos);
  await sleep(page, 4000);
  // Editor v2: Look is the third tool; where the template has layouts its Layout | Filter chips switch, so press Filter.
  await page.locator('.v2-bar .v2-tool:nth-child(3)').click();
  await sleep(page, 400);
  const fsub = page.locator('.a-sheet [role=tab]').filter({ hasText: /filter/i });
  if (await fsub.count()) await fsub.first().click();
  await sleep(page, 600);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const pick = await measure(page, browser, async () => {
    await page.locator('.a-sheet .filters .filter').nth(1).click();
    await sleep(page, 1500);
  });
  await page.locator('.a-sheet .filters .filter.on').click();
  await page.waitForSelector('input[type=range]');
  const drag = await measure(page, browser, async () => {
    await page.evaluate(async () => {
      const el = document.querySelector('input[type=range]');
      const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      // 70 -> 10 -> 95 -> 40, one step per frame (about 2 s)
      const path = [];
      for (let v = 70; v >= 10; v -= 2) path.push(v);
      for (let v = 10; v <= 95; v += 3) path.push(v);
      for (let v = 95; v >= 40; v -= 3) path.push(v);
      for (const v of path) {
        set.call(el, String(v));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        await frame();
      }
    });
    await sleep(page, 800);
  });
  await ctx.close();
  return { pick, drag, errors };
}

async function scenarioSwipe(browser, base) {
  const { ctx, page, cdp, errors } = await openApp(browser, base);
  await page.locator(`button.card:has(.live[style*="card-${CAR}"])`).click();
  await page.waitForSelector('.preview-canvas canvas');
  await sleep(page, 2500);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE });
  const box = await page.locator('.preview-canvas').boundingBox();
  const y = box.y + box.height / 2;
  const r = await measure(page, browser, async () => {
    for (let k = 0; k < 3; k++) {
      await page.mouse.move(box.x + box.width * 0.8, y);
      await page.mouse.down();
      for (let i = 1; i <= 14; i++) {
        await page.mouse.move(box.x + box.width * (0.8 - i * 0.045), y);
        await rafs(page, 1);
      }
      await page.mouse.up();
      await sleep(page, 900);
    }
  });
  await ctx.close();
  return { ...r, errors };
}

const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? flat(v, p + k + '.') : [[p + k, v]]));
function median(runs) {
  // Per metric median over runs; lists (worst tasks, LoAF top) come from the run with the largest max frame.
  const worst = runs.reduce((a, b) => ((b.max ?? b.maxTask ?? 0) > (a.max ?? a.maxTask ?? 0) ? b : a));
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
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const fn = { open: scenarioOpen, filter: scenarioFilter, swipe: scenarioSwipe }[sc];
      runs.push(await fn(browser, base));
    }
    const errors = [...new Set(runs.flatMap((r) => r.errors ?? []))];
    if (sc === 'filter') {
      results[name]['filter-pick'] = median(runs.map((r) => r.pick));
      results[name]['filter-drag'] = median(runs.map((r) => r.drag));
      results[name]['filter-pick'].errors = errors;
    } else {
      results[name][sc] = median(runs);
      results[name][sc].errors = errors;
    }
  }
}
await browser.close();
if (process.env.OUT) fs.writeFileSync(process.env.OUT, JSON.stringify(results, null, 1));

const f1 = (n) => (typeof n === 'number' ? n.toFixed(1) : '-');
const names = Object.keys(results);
const scs = [...new Set(names.flatMap((n) => Object.keys(results[n])))];
console.log(`\nSmooth preview: ${THROTTLE}x CPU, ${RUNS} runs (median), Pixel-like 412x915 @2.625\n`);
console.log('| scenario | build | frames | p50 | p95 | p99 | max | janky % | stalls>50 | LoAF n / >50 / max | tasks>16 / >50 / max |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const sc of scs)
  for (const n of names) {
    const r = results[n][sc];
    if (!r) continue;
    console.log(`| ${sc} | ${n} | ${r.frames} | ${f1(r.p50)} | ${f1(r.p95)} | ${f1(r.p99)} | ${f1(r.max)} | ${f1(r.jankyPct)} | ${r.stalls50} | ${r.noLoaf ? 'n/a' : `${r.loafCount} / ${r.loafOver50} / ${r.loafMax}`} | ${r.tasks.over16} / ${r.tasks.over50} / ${r.tasks.maxTask} |`);
  }
console.log('\nWorst main-thread tasks (ms, with the biggest events inside):');
for (const n of names)
  for (const sc of scs) {
    const r = results[n][sc];
    if (!r) continue;
    for (const t of r.tasks.worst.slice(0, 3)) console.log(`  ${n}/${sc}: ${t.ms} ms  ${t.cause.join(' | ') || '(no child above 15%)'}`);
    for (const l of r.loafTop.slice(0, 2)) console.log(`  ${n}/${sc}: LoAF ${l.dur} ms at +${l.at}  ${l.scripts.join(' | ')}`);
  }
const errs = names.flatMap((n) => scs.flatMap((sc) => results[n][sc]?.errors ?? []));
console.log(errs.length ? '\nconsole/page errors: ' + [...new Set(errs)].join(' | ') : '\n0 console or page errors');
