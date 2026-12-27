#!/usr/bin/env node
/*
 * Drafts AC7 (export of a restored 13-photo draft = a fresh export) and AC6 (a draft survives an OTA bundle switch).
 *
 *  AC7  Album pages (by name: the design on card 0 changes) with 13 distinct jpgs. The web build saves a carousel as one download per slide (2160x2700 JPG) and, if the
 *       browser can encode video, a swipe video; the video is switched off here (slow, MediaRecorder/WebCodecs output is not byte-stable).
 *       (1) fresh export in the same session, twice (to learn whether the files are deterministic), then Back
 *       (2) full browser close, relaunch of the same persistent profile, open the draft from Home, export again.
 *       Every file's sha256, size, JPEG dimensions and magic bytes are compared. Also: restore wall-clock for 13 photos unthrottled and at 4x
 *       CPU throttle, and peak memory during the restore and each export: JS heap (CDP Performance.getMetrics, every 250 ms), the
 *       whole browser's RSS (ps, every 250 ms; the renderer alone too), and the live canvas / ImageBitmap pixels (a WeakRef list kept by an
 *       init script that wraps createElement('canvas'), OffscreenCanvas and createImageBitmap; "live" = not yet collected and width > 0).
 *  AC6  Build A is served by a small server in this script on a fixed port; a draft is saved; the server is then pointed at a modified copy
 *       of the dist (every hashed asset renamed and given an extra statement, index.html changed, sw.js touched) on the SAME origin; the draft
 *       must open with the same summary and the same screenshot (reduced motion), and a new edit must be written into the same record.
 *       Schema drift: records with v 99, an unknown template and broken JSON must show the can't-open card and never crash.
 *
 *   URL=http://localhost:4181 DIST=/tmp/pqB-dist node qa/drafts-export.mjs [ac7|ac6|all]      (AC7 uses URL, AC6 uses DIST and port OTA_PORT=4190)
 *   env: MAIN_URL=... (also run the unseeded control on main), CONTROL=0 skips the control, THROTTLED_EXPORT=1 also exports once at 4x CPU (slow), KEEP=dir keeps the downloaded files there
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { launch, makeChecker, openCard, photos, readDb, seed, tmpProfile } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const URL = process.env.URL || 'http://localhost:4173';
const DIST = process.env.DIST || '/tmp/pqB-dist';
const OTA_PORT = Number(process.env.OTA_PORT || 4190);
const which = process.argv[2] || 'all';
const { st, check } = makeChecker();
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const N = 13; // Album pages takes 14

// ── page-side canvas / bitmap tracking (init script)
const trackInit = () => {
  const refs = [];
  const add = (o) => {
    try {
      refs.push(new WeakRef(o));
    } catch {
      // not weak-referable
    }
    return o;
  };
  const ce = Document.prototype.createElement;
  Document.prototype.createElement = function (t, ...r) {
    const e = ce.call(this, t, ...r);
    if (String(t).toLowerCase() === 'canvas') add(e);
    return e;
  };
  if (window.OffscreenCanvas) window.OffscreenCanvas = new Proxy(window.OffscreenCanvas, { construct: (T, a) => add(new T(...a)) });
  const cib = window.createImageBitmap;
  window.createImageBitmap = function (...a) {
    return cib.apply(this, a).then(add);
  };
  window.__pix = () => {
    let b = 0;
    let n = 0;
    let big = 0;
    for (let i = refs.length - 1; i >= 0; i--) {
      const o = refs[i].deref();
      if (!o) {
        refs.splice(i, 1);
        continue;
      }
      const px = o.width * o.height;
      if (px > 0) {
        b += px * 4;
        n++;
        if (px >= 1e6) big++;
      }
    }
    return { mb: b / 1048576, n, big };
  };
  window.__peak = { mb: 0, big: 0, perf: 0 };
  setInterval(() => {
    const p = window.__pix();
    const k = window.__peak;
    k.mb = Math.max(k.mb, p.mb);
    k.big = Math.max(k.big, p.big);
    k.perf = Math.max(k.perf, (performance.memory?.usedJSHeapSize || 0) / 1048576);
  }, 40);
};

/**
 * engine/draw.ts grain() fills a 256x256 noise tile from Math.random() once per PAGE LOAD, so two page loads of the same post export different
 * bytes (mean |diff| about 1 level, max about 14; same for the main build). To compare a fresh and a restored export byte for byte, the tile
 * is made from a fixed seed: only the Math.random calls between createImageData(256,256) and the following putImageData are replaced.
 */
const seedGrain = () => {
  let on = false;
  let a = 0x9e3779b9;
  const rnd = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const real = Math.random;
  Math.random = () => (on ? rnd() : real());
  const cid = CanvasRenderingContext2D.prototype.createImageData;
  CanvasRenderingContext2D.prototype.createImageData = function (...x) {
    if (x[0] === 256 && x[1] === 256) {
      on = true;
      a = 0x9e3779b9;
    }
    return cid.apply(this, x);
  };
  const pid = CanvasRenderingContext2D.prototype.putImageData;
  CanvasRenderingContext2D.prototype.putImageData = function (...x) {
    on = false;
    return pid.apply(this, x);
  };
};

function rssOf(dir) {
  try {
    const rows = execSync('ps -eo pid=,ppid=,rss=,args=', { maxBuffer: 1 << 24 })
      .toString()
      .split('\n')
      .map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(\d+)\s+(.*)$/))
      .filter(Boolean)
      .map((m) => ({ pid: +m[1], ppid: +m[2], rss: +m[3], args: m[4] }));
    const root = rows.find((r) => r.args.includes('--user-data-dir=' + dir) && !r.args.includes('--type='));
    if (!root) return { all: 0, rend: 0 };
    const kids = new Map();
    for (const r of rows) kids.set(r.ppid, [...(kids.get(r.ppid) || []), r]);
    let all = 0;
    let rend = 0;
    const stack = [root];
    while (stack.length) {
      const r = stack.pop();
      all += r.rss;
      if (r.args.includes('--type=renderer')) rend += r.rss;
      stack.push(...(kids.get(r.pid) || []));
    }
    return { all: all / 1024, rend: rend / 1024 };
  } catch {
    return { all: 0, rend: 0 };
  }
}

/** Peak memory while a phase runs. */
async function sampler(page, dir) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.evaluate(() => (window.__peak = { mb: 0, big: 0, perf: 0 }));
  const s = { heapMB: 0, heapTotalMB: 0, rssMB: 0, rendMB: 0, samples: 0 };
  let on = true;
  const a = (async () => {
    while (on) {
      try {
        const m = await Promise.race([cdp.send('Performance.getMetrics'), sleep(3000).then(() => null)]);
        if (m) {
          const g = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
          s.heapMB = Math.max(s.heapMB, g('JSHeapUsedSize') / 1048576);
          s.heapTotalMB = Math.max(s.heapTotalMB, g('JSHeapTotalSize') / 1048576);
          s.samples++;
        }
      } catch {
        // page gone
      }
      await sleep(250);
    }
  })();
  const b = (async () => {
    while (on) {
      const r = rssOf(dir);
      s.rssMB = Math.max(s.rssMB, r.all);
      s.rendMB = Math.max(s.rendMB, r.rend);
      await sleep(250);
    }
  })();
  return {
    stop: async () => {
      on = false;
      await Promise.all([a, b]);
      const k = await page.evaluate(() => ({ ...window.__peak, now: window.__pix() })).catch(() => ({ mb: 0, big: 0, perf: 0, now: { mb: 0, big: 0 } }));
      // After a forced garbage collection: what is really still held (not just not yet collected).
      await cdp.send('HeapProfiler.enable').catch(() => undefined);
      await cdp.send('HeapProfiler.collectGarbage').catch(() => undefined);
      await sleep(300);
      const g = await page.evaluate(() => window.__pix()).catch(() => ({ mb: 0, n: 0 }));
      await cdp.detach().catch(() => undefined);
      const f = (x) => +x.toFixed(0);
      return { jsHeapPeakMB: f(s.heapMB), jsHeapTotalPeakMB: f(s.heapTotalMB), perfMemoryPeakMB: f(k.perf), browserRssPeakMB: f(s.rssMB), rendererRssPeakMB: f(s.rendMB), liveCanvasBitmapPeakMB: f(k.mb), liveSurfacesOver1MPxPeak: k.big, liveCanvasBitmapAfterMB: f(k.now.mb), heldAfterGcMB: f(g.mb), heldAfterGcSurfaces: g.n, samples: s.samples };
    },
  };
}

/** Width x height and kind of a JPEG (SOF marker), or null. */
function jpegInfo(buf) {
  if (buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return null;
    const m = buf[i + 1];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { h: buf.readUInt16BE(i + 5), w: buf.readUInt16BE(i + 7), progressive: m === 0xc2 };
    i += 2 + buf.readUInt16BE(i + 2);
  }
  return null;
}

const downloadDir = () => (process.env.KEEP ? (fs.mkdirSync(process.env.KEEP, { recursive: true }), process.env.KEEP) : fs.mkdtempSync(path.join(os.tmpdir(), 'pq-dl-')));

const sheetOpen = (p) => p.locator('.sheet-wrap').count();
/** Preview > Save sheet > (video off) > Make > download every file. Returns the files and the numbers. */
async function doExport(p, dir, outDir, tag, throttle = 1) {
  const dls = [];
  const on = (d) => dls.push(d);
  p.on('download', on);
  if (!(await sheetOpen(p))) {
    await p.locator('.v2-top .v2-preview').click();
    await p.waitForTimeout(800);
    await p.locator('.pv-actions .primary').click();
    await anyway(p);
    await p.waitForTimeout(800);
  } else if (await p.locator('.sheet-body .result').count()) {
    await p.locator('.sheet-body button.link.center').click(); // "Make again"
    await p.waitForTimeout(500);
  }
  const vid = p.locator('button.kind.tick[aria-checked=true]', { hasText: 'Swipe video' });
  if (await vid.count()) await vid.click();
  const label = await p.locator('.sheet-body .primary.wide').innerText();
  const expected = Number(label.match(/\d+/)?.[0] ?? 0);
  const cdp = await p.context().newCDPSession(p);
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  const smp = await sampler(p, dir);
  const t0 = Date.now();
  await p.locator('.sheet-body .primary.wide').click();
  await p.waitForSelector('.sheet-body .result', { timeout: 600000 });
  const makeMs = Date.now() - t0;
  const mem = await smp.stop();
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.detach().catch(() => undefined);
  await p.locator('.sheet-body .secondary.wide').click();
  for (let i = 0; i < 60 && dls.length < expected; i++) await p.waitForTimeout(500);
  await p.waitForTimeout(600);
  p.off('download', on);
  const files = [];
  for (const d of dls) {
    const f = path.join(outDir, tag + '__' + d.suggestedFilename());
    await d.saveAs(f);
    const b = fs.readFileSync(f);
    const j = jpegInfo(b);
    files.push({ name: d.suggestedFilename(), sha: sha(b), size: b.length, jpeg: j ? `${j.w}x${j.h}${j.progressive ? 'p' : ''}` : 'not-jpeg', magic: b.subarray(0, 3).toString('hex') });
  }
  files.sort((a, b) => a.name.localeCompare(b.name));
  return { expected, files, makeMs, mem, label };
}

const fmtMem = (m) => `heap ${m.jsHeapPeakMB} MB (total ${m.jsHeapTotalPeakMB}), perf.memory ${m.perfMemoryPeakMB}, browser RSS ${m.browserRssPeakMB}, renderer RSS ${m.rendererRssPeakMB}, live canvas/bitmap ${m.liveCanvasBitmapPeakMB} MB (${m.liveSurfacesOver1MPxPeak} surfaces over 1 MPx at peak, ${m.liveCanvasBitmapAfterMB} MB left after, ${m.heldAfterGcMB} MB in ${m.heldAfterGcSurfaces} surfaces after a forced GC)`;

/** Opens the Words tool unless it is already open (a second tap on an open tool closes the sheet). */
const useWords = async (p) => {
  if (!(await p.locator('.v2-bar .v2-tool:nth-child(2).on').count())) {
    await p.locator('.v2-bar .v2-tool:nth-child(2)').click();
    await p.waitForTimeout(500);
  }
};
const loaded = (p) => p.waitForFunction(() => !document.querySelector('.h-thumb.loading, .pg-btn.loading'), null, { timeout: 120000 });
const countText = (p) => p.locator('.v2-sub b').innerText();

/** Click "Continue editing" and wait until the editor shows all photos. Returns ms. */
async function restore(p, dir, throttle = 1) {
  await p.waitForSelector('.dr .dc-open');
  const cdp = await p.context().newCDPSession(p);
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  const smp = await sampler(p, dir);
  const t0 = Date.now();
  await p.locator('.dr .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet', { timeout: 120000 });
  await p.waitForFunction((n) => document.querySelector('.v2-sub b')?.textContent?.startsWith(n + ' of') && !document.querySelector('.h-thumb.loading, .pg-btn.loading'), N, { timeout: 180000 });
  const ms = Date.now() - t0;
  await p.waitForTimeout(500);
  const mem = await smp.stop();
  if (throttle > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.detach().catch(() => undefined);
  return { ms, mem };
}

/** Control: the same post exported in two page loads WITHOUT the seeded grain. Shows the Math.random grain, not drafts, changes bytes. */
async function control(url, label) {
  const hs = [];
  for (let k = 0; k < 2; k++) {
    const L = await launch({ w: 360, h: 640, dpr: 1 });
    const p = L.page;
    await p.goto(url);
    await p.waitForSelector('.grid .card');
    await p.waitForTimeout(700);
    await openCard(p, 'Album pages');
    await p.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, 4));
    await loaded(p);
    await p.waitForTimeout(800);
    const r = await doExport(p, '', downloadDir(), 'ctl');
    hs.push(r.files[0]?.sha);
    await L.close();
  }
  console.log(`     control (${label}, no seeding): the same post in two page loads gives ${hs[0] === hs[1] ? "the same" : "different"} bytes`);
}

async function ac7() {
  console.log('--- AC7: export of a restored 13-photo draft equals a fresh export');
  if (process.env.CONTROL !== '0') {
    await control(URL, 'feature build');
    if (process.env.MAIN_URL) await control(process.env.MAIN_URL, 'main build');
  }
  const prof = tmpProfile('ac7');
  const out = downloadDir();
  const common = { w: 360, h: 640, dpr: 2, dir: prof, init: `(${trackInit})();(${seedGrain})()` };
  // (1) fresh
  let L = await launch(common);
  let p = L.page;
  await p.goto(URL);
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(700);
  await openCard(p, 'Album pages');
  await p.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, N));
  await loaded(p);
  await p.waitForTimeout(1200);
  const cnt = await countText(p);
  check(`AC7 setup: ${N} photos in the editor`, cnt.startsWith(N + ' of'), cnt);
  await useWords(p);
  await p.locator('.a-sheet .fields input[data-key]').first().fill('qa export');
  const field0 = await p.locator('.a-sheet .fields input[data-key]').first().inputValue();
  let rec;
  for (let i = 0; i < 60; i++) {
    rec = (await readDb(p)).drafts[0];
    if (rec && rec.photoIds.length === N && rec.snap && rec.json.includes('qa export')) break;
    await p.waitForTimeout(500);
  }
  check('AC7 setup: the draft is on disk with ${N} photos, the new word and a snapshot', !!rec && rec.photoIds.length === N && rec.snap > 0 && rec.json.includes('qa export'), rec ? `${rec.photoIds.length} photos, ${(rec.bytes / 1048576).toFixed(1)} MB` : 'no record');
  const fresh1 = await doExport(p, prof, out, 'fresh1');
  console.log(`     fresh #1: ${fresh1.label}, ${fresh1.files.length} files in ${(fresh1.makeMs / 1000).toFixed(1)} s; make: ${fmtMem(fresh1.mem)}`);
  const fresh2 = await doExport(p, prof, out, 'fresh2');
  console.log(`     fresh #2: ${fresh2.files.length} files in ${(fresh2.makeMs / 1000).toFixed(1)} s; make: ${fmtMem(fresh2.mem)}`);
  const key = (r) => r.files.map((f) => f.name + ':' + f.sha).join('|');
  const deterministic = key(fresh1) === key(fresh2);
  check('AC7 two fresh exports of the same draft are byte-identical (so any later difference is real)', deterministic, fresh1.files.map((f, i) => (f.sha === fresh2.files[i]?.sha ? '' : f.name)).filter(Boolean).join(',') || 'all equal');
  check(`AC7 fresh export made ${fresh1.expected} downloads (one per slide) and every one is a JPG 2160x2700`, fresh1.files.length === fresh1.expected && fresh1.files.length >= 7 && fresh1.files.every((f) => f.jpeg.startsWith('2160x2700') && f.magic === 'ffd8ff'), `${fresh1.files.length} files, sizes ${[...new Set(fresh1.files.map((f) => f.jpeg))].join(',')}, ${(fresh1.files.reduce((n, f) => n + f.size, 0) / 1048576).toFixed(1)} MB`);
  await p.locator('.sheet-wrap .ghost').click().catch(() => undefined);
  await p.waitForTimeout(700);
  await p.locator('.pv-top button').first().click().catch(() => undefined); // back from Preview to the editor
  await p.waitForTimeout(700);
  await p.locator('.v2-top .v2-back').click();
  await p.waitForSelector('.grid .card', { timeout: 20000 });
  await p.waitForTimeout(1500);
  const drafts = (await readDb(p)).drafts;
  check('AC7 after Back there is one draft (status saved or draft) and Home shows its card', drafts.length === 1 && (await p.locator('.dr .dc-open').count()) === 1, drafts.map((d) => d.status).join());
  await L.close(); // the whole browser is closed here
  // (2) restored, unthrottled
  L = await launch(common);
  p = L.page;
  await p.goto(URL);
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(1000);
  const rs = await restore(p, prof, 1);
  console.log(`     restore (unthrottled): ${rs.ms} ms; ${fmtMem(rs.mem)}`);
  const toolOnRestore = await p.evaluate(() => [...document.querySelectorAll('.v2-bar .v2-tool')].findIndex((e) => e.classList.contains('on')) + 1);
  console.log('     tool open right after restore: ' + toolOnRestore + ' (1 Photos, 2 Words; the draft was left in Words)');
  await useWords(p);
  check(`AC7 restored editor has the same word and all ${N} photos`, (await p.locator('.a-sheet .fields input[data-key]').first().inputValue()) === field0 && (await countText(p)).startsWith(N + ' of'), field0);
  const restored = await doExport(p, prof, out, 'restored');
  console.log(`     restored: ${restored.files.length} files in ${(restored.makeMs / 1000).toFixed(1)} s; make: ${fmtMem(restored.mem)}`);
  const same = key(fresh1) === key(restored);
  const diffs = fresh1.files.map((f, i) => (f.sha === restored.files[i]?.sha && f.name === restored.files[i]?.name ? '' : f.name)).filter(Boolean);
  check('AC7 every file of the restored export is byte-identical to the fresh export (names, sha256)', same && restored.files.length === fresh1.files.length, same ? `${restored.files.length} files equal` : `differ: ${diffs.join(',') || 'count ' + restored.files.length + ' vs ' + fresh1.files.length}`);
  const hm = (r) => r.mem;
  console.log(`     memory, fresh export vs restored export (peaks): heap ${hm(fresh1).jsHeapPeakMB} vs ${hm(restored).jsHeapPeakMB} MB, renderer RSS ${hm(fresh1).rendererRssPeakMB} vs ${hm(restored).rendererRssPeakMB} MB, live canvas/bitmap ${hm(fresh1).liveCanvasBitmapPeakMB} vs ${hm(restored).liveCanvasBitmapPeakMB} MB`);
  // one fresh export alone swings by a third with GC timing (598 and 809 MB seen), so the bar is the heavier of the two
  const bar = (k) => Math.max(fresh1.mem[k], fresh2.mem[k]);
  const heavier = hm(restored).liveCanvasBitmapPeakMB > bar('liveCanvasBitmapPeakMB') * 1.15 || hm(restored).jsHeapPeakMB > bar('jsHeapPeakMB') * 1.3;
  check('AC7 the restored export does not hold clearly more photo bitmaps / heap than the fresh export (15% / 30% tolerance)', !heavier);
  if (process.env.THROTTLED_EXPORT) {
    const t = await doExport(p, prof, out, 'restored4x', 4);
    console.log(`     restored export at 4x: ${t.files.length} files in ${(t.makeMs / 1000).toFixed(1)} s; equal to fresh: ${key(t) === key(fresh1)}`);
    check('AC7 export at 4x CPU throttle is also identical', key(t) === key(fresh1));
  }
  check('AC7 0 console errors', L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
  // (3) restore at 4x
  L = await launch(common);
  p = L.page;
  await p.goto(URL);
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(1000);
  const r4 = await restore(p, prof, 4);
  console.log(`     restore (4x CPU throttle): ${r4.ms} ms; ${fmtMem(r4.mem)}`);
  check('AC7 restore of ${N} photos completes at 4x throttle', r4.ms < 120000, `${r4.ms} ms (unthrottled ${rs.ms} ms)`);
  await L.close();
  console.log(`     RESTORE_MS unthrottled=${rs.ms} throttled4x=${r4.ms}; files kept in ${out}`);
  fs.rmSync(prof, { recursive: true, force: true });
  if (!process.env.KEEP) fs.rmSync(out, { recursive: true, force: true });
}

// ── AC6
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.txt': 'text/plain' };
function serve(state) {
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent((req.url || '/').split('?')[0]);
    if (u.endsWith('/')) u += 'index.html';
    const f = path.join(state.dir, path.normalize(u));
    if (!f.startsWith(state.dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
      res.writeHead(404);
      return res.end('nope');
    }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise((r) => srv.listen(OTA_PORT, '127.0.0.1', () => r(srv)));
}

/** A copy of the dist as an OTA update would ship it: every hashed asset renamed and changed, index.html and sw.js changed. */
function makeOta(src, dst) {
  fs.rmSync(dst, { recursive: true, force: true });
  fs.cpSync(src, dst, { recursive: true });
  const names = fs.readdirSync(path.join(dst, 'assets')).filter((f) => /\.(js|css)$/.test(f));
  const map = new Map(names.map((f) => [f, f.replace(/\.(js|css)$/, '-ota2.$1')]));
  const html = fs.readFileSync(path.join(dst, 'index.html'), 'utf8');
  const mainJs = [...map.keys()].find((f) => f.startsWith('index-') && f.endsWith('.js') && html.includes(f));
  for (const [o, n] of map) {
    const f = path.join(dst, 'assets', o);
    let t = fs.readFileSync(f, 'utf8');
    t += o === mainJs ? '\n;globalThis.__ota=2;\n' : o.endsWith('.js') ? '\n;/* ota 2 */\n' : '\n/* ota 2 */\n';
    fs.writeFileSync(path.join(dst, 'assets', n), t);
    fs.rmSync(f);
  }
  const rewrite = (f) => {
    let t = fs.readFileSync(f, 'utf8');
    for (const [o, n] of map) t = t.split(o).join(n);
    return t;
  };
  for (const f of fs.readdirSync(path.join(dst, 'assets'))) {
    const fp = path.join(dst, 'assets', f);
    fs.writeFileSync(fp, rewrite(fp));
  }
  fs.writeFileSync(path.join(dst, 'index.html'), rewrite(path.join(dst, 'index.html')).replace('</head>', '<meta name="ota" content="2" />\n</head>'));
  if (fs.existsSync(path.join(dst, 'sw.js'))) fs.writeFileSync(path.join(dst, 'sw.js'), rewrite(path.join(dst, 'sw.js')) + '\n// ota 2\n');
  return { mainJs, newMain: map.get(mainJs) };
}

async function summary(p) {
  const first = await p.evaluate(() => [...document.querySelectorAll('.v2-bar .v2-tool')].findIndex((e) => e.classList.contains('on')) + 1);
  await useWords(p);
  const sum = await summaryNow(p);
  return { ...sum, toolOnOpen: first };
}
function summaryNow(p) {
  return p.evaluate(() => ({
    count: document.querySelector('.v2-sub')?.textContent,
    chips: document.querySelectorAll('.a-row .nums .pchip').length,
    on: document.querySelector('.a-row .nums .pchip.on')?.textContent,
    fields: [...document.querySelectorAll('.fields .field input, .fields .field textarea')].map((e) => e.value),
    tool: [...document.querySelectorAll('.v2-bar .v2-tool')].findIndex((e) => e.classList.contains('on')),
    title: document.querySelector('.v2-title, .v2-top h1')?.textContent ?? null,
  }));
}

async function ac6() {
  console.log('--- AC6: a draft survives an OTA bundle switch; schema drift');
  const otaDir = '/tmp/pq-ota-dist';
  const { mainJs, newMain } = makeOta(DIST, otaDir);
  const state = { dir: DIST };
  const srv = await serve(state);
  const base = `http://localhost:${OTA_PORT}/`;
  const prof = tmpProfile('ac6');
  // The page is never perfectly still: the live preview ticks now and then and the status text ("Saved ✓", hints) fades in and out, in any
  // build. So the status text is masked and 12 screenshots 600 ms apart are taken; the most frequent one (the resting picture) stands for the build.
  let shotNo = 0;
  const shotOf = async (p) => {
    await p.mouse.move(0, 0);
    // Transient hints (a status line in the sheet header, a dashed highlight on the first word) end by themselves after a few seconds.
    for (let i = 0; i < 40 && (await p.locator('.a-title.status, .v2-status').count()); i++) await p.waitForTimeout(500);
    await p.waitForTimeout(2500);
    const seen = new Map();
    const bufs = new Map();
    for (let i = 0; i < 12; i++) {
      const buf = await p.screenshot({ mask: [p.locator('.v2-sub'), p.locator('.a-title.status'), p.locator('.v2-status')] });
      const h = sha(buf);
      bufs.set(h, buf);
      seen.set(h, (seen.get(h) || 0) + 1);
      await p.waitForTimeout(600);
    }
    const top = [...seen.entries()].sort((a, b) => b[1] - a[1]);
    if (process.env.KEEP) fs.writeFileSync(path.join(process.env.KEEP, `ac6-${++shotNo}.png`), bufs.get(top[0][0]));
    return { hash: top[0][0], n: top[0][1], of: 12, all: new Set(seen.keys()), buf: bufs.get(top[0][0]) };
  };
  const open = async (extra = {}) => {
    const L = await launch({ w: 360, h: 640, dpr: 1, dir: prof, reduce: true, init: `(${seedGrain})()`, ...extra }); // the grain tile is seeded (see seedGrain): the preview has it too
    await L.page.goto(base);
    await L.page.waitForSelector('.grid .card');
    await L.page.waitForTimeout(900);
    return L;
  };
  // Build A: make the draft
  let L = await open();
  let p = L.page;
  await openCard(p, 'Album pages');
  await p.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, 6));
  await loaded(p);
  await p.waitForTimeout(800);
  await useWords(p);
  await p.locator('.a-sheet .fields input[data-key]').first().fill('ota one');
  let rec;
  for (let i = 0; i < 40; i++) {
    rec = (await readDb(p)).drafts[0];
    if (rec && rec.photoIds.length === 6 && rec.snap && rec.json.includes('ota one')) break;
    await p.waitForTimeout(400);
  }
  const mainA = await p.evaluate(() => [...document.scripts].map((s) => s.src.split('/').pop()).find((s) => /^index-/.test(s)));
  check('AC6 setup: draft saved (6 photos, snapshot) from build A', !!rec && rec.photoIds.length === 6 && rec.snap > 0, `main script ${mainA}`);
  const idA = rec?.id;
  await p.locator('.v2-top .v2-back').click();
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(1500);
  await L.close();
  // Build A again (cold): the reference
  L = await open();
  p = L.page;
  await p.locator('.dr .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet');
  await loaded(p);
  await p.waitForTimeout(1200);
  const sumA = await summary(p);
  const shotA = await shotOf(p);
  const recA = (await readDb(p)).drafts[0];
  await L.close();
  // Switch the bundle behind the same origin
  state.dir = otaDir;
  L = await open();
  p = L.page;
  const ota = await p.evaluate(() => ({ flag: globalThis.__ota, meta: document.querySelector('meta[name=ota]')?.content, main: [...document.scripts].map((s) => s.src.split('/').pop()).find((s) => /^index-/.test(s)) }));
  check('AC6 the page now runs the new bundle on the same origin (renamed main script, ota flag, new index.html)', ota.flag === 2 && ota.meta === '2' && ota.main === newMain && newMain !== mainJs, `${mainJs} -> ${ota.main}`);
  check('AC6 Home lists the draft after the switch', (await p.locator('.dr .dc-open').count()) === 1);
  await p.locator('.dr .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet');
  await loaded(p);
  await p.waitForTimeout(1200);
  const sumB = await summary(p);
  const shotB = await shotOf(p);
  check('AC6 the draft opens identically from the new bundle: summary (photos, slides, words, tool)', JSON.stringify(sumA) === JSON.stringify(sumB), JSON.stringify(sumB));
  const common = [...shotA.all].filter((h) => shotB.all.has(h)).length;
  const pd = shotA.hash === shotB.hash ? { n: 0, max: 0, total: 1 } : await pixDiff(p, shotA.buf, shotB.buf);
  console.log(`     screenshots A vs B: ${shotA.hash === shotB.hash ? 'byte-identical' : `${pd.n} of ${pd.total} pixels differ, largest channel difference ${pd.max}/255`} (resting frames ${sha8(shotA.hash)} ${shotA.n}/12, ${sha8(shotB.hash)} ${shotB.n}/12; ${common} byte-identical frame(s) in both)`);
  check('AC6 ... and the resting screenshot is the same picture (reduced motion, status text masked): at most 0.01% of pixels differ, by at most 4 levels', pd.n / pd.total <= 0.0001 && pd.max <= 4, shotA.hash === shotB.hash ? 'byte-identical' : `${pd.n} px, max ${pd.max}`);
  await p.locator('.a-sheet .fields input[data-key]').first().fill('ota two');
  let recB;
  for (let i = 0; i < 40; i++) {
    recB = (await readDb(p)).drafts[0];
    if (recB && recB.json.includes('ota two')) break;
    await p.waitForTimeout(400);
  }
  const all = (await readDb(p)).drafts;
  check('AC6 a new edit from the new bundle is saved into the same record (same id, still one draft, photos unchanged)', all.length === 1 && recB?.id === idA && recB.id === recA.id && recB.json.includes('ota two') && recB.photoIds.join() === recA.photoIds.join() && recB.updated >= recA.updated, `id ${recB?.id === idA ? 'same' : 'DIFFERENT'}, drafts ${all.length}`);
  await p.locator('.v2-top .v2-back').click();
  await p.waitForSelector('.grid .card');
  await p.waitForTimeout(800);
  check('AC6 0 console errors across the switch', L.errors.length === 0, L.errors.slice(0, 2).join(' | '));
  await L.close();
  // and back to A (a rollback of the update must also open it)
  state.dir = DIST;
  L = await open();
  p = L.page;
  await p.locator('.dr .dc-open').first().click();
  await p.waitForSelector('.editor.v2 .a-sheet');
  await loaded(p);
  const back = await p.locator('.a-sheet .fields input[data-key]').first().inputValue().catch(() => '');
  await useWords(p);
  check('AC6 rolling back to build A opens the edited draft too', (await p.locator('.a-sheet .fields input[data-key]').first().inputValue()) === 'ota two', back);
  await L.close();
  fs.rmSync(prof, { recursive: true, force: true });

  // Schema drift
  const b = await launch({ w: 390, h: 844, dpr: 1 });
  p = b.page;
  await p.goto(base);
  await p.waitForSelector('.grid .card');
  await seed(p, [{ id: 'newer', tplId: 'w0-dump', v: 99, updatedAgo: 1 }, { id: 'gone', tplId: 'no-such-template', updatedAgo: 2 }, { id: 'broken', tplId: 'w0-dump', json: '{not json', updatedAgo: 3 }, { id: 'fine', tplId: 'w0-dump', updatedAgo: 4 }]);
  await p.reload();
  await p.waitForSelector('.grid .card');
  await p.waitForSelector('.dr');
  await p.waitForTimeout(800);
  const cards = await p.locator('.dr .dc').evaluateAll((es) => es.map((e) => ({ id: e.getAttribute('data-draft'), broken: e.classList.contains('broken'), text: e.textContent.trim().slice(0, 60) })));
  const byId = Object.fromEntries(cards.map((c) => [c.id, c]));
  check('AC6 drift: a record with v 99 shows the can\'t-open card, Home still renders', !!byId.newer?.broken && (await p.locator('.grid .card').count()) > 0, byId.newer?.text);
  check('AC6 drift: an unknown template shows the can\'t-open card', !!byId.gone?.broken, byId.gone?.text);
  check('AC6 drift: a healthy record next to them is openable (not broken)', byId.fine && !byId.fine.broken);
  await p.locator('.dc.broken').first().click({ timeout: 3000, force: true }).catch(() => undefined); // tapping the card itself: nothing may happen
  await p.waitForTimeout(500);
  check('AC6 drift: tapping a can\'t-open card does nothing bad (still on Home)', (await p.locator('.grid .card').count()) > 0 && (await p.locator('.editor.v2').count()) === 0);
  await p.locator('.dc[data-draft=broken] .dc-open').click().catch(() => undefined); // damaged JSON: opening it must fail softly
  await p.waitForTimeout(2500);
  const stillHome = (await p.locator('.editor.v2').count()) === 0 || (await p.locator('.grid .card').count()) > 0;
  const brokenNow = await p.locator('.dc[data-draft=broken].broken').count();
  check('AC6 drift: opening a record with damaged JSON does not crash, and it then shows as can\'t-open', stillHome && brokenNow === 1 || (await p.locator('.dc[data-draft=broken].broken').count()) === 1, `editor open: ${await p.locator('.editor.v2').count()}, broken card: ${brokenNow}`);
  await p.goto(base);
  await p.waitForSelector('.grid .card');
  await p.locator('.gb').click();
  await p.waitForSelector('.settings');
  await p.locator('.setrow').first().click();
  await p.waitForSelector('.dm-list');
  await p.waitForTimeout(600);
  check('AC6 drift: Settings > Drafts lists them without crashing', (await p.locator('.dm-row').count()) >= 3, `${await p.locator('.dm-row').count()} rows`);
  await p.locator('.dm-row .dm-more').first().click().catch(() => undefined);
  check('AC6 drift: 0 page errors', b.errors.length === 0, b.errors.slice(0, 3).join(' | '));
  await b.close();
  srv.close();
  fs.rmSync(otaDir, { recursive: true, force: true });
}
const sha8 = (s) => s.slice(0, 8);
/** Pixel comparison of two PNGs, decoded in the page. */
function pixDiff(p, a, b) {
  return p.evaluate(
    async ([x, y]) => {
      const dec = async (b64) => {
        const bm = await createImageBitmap(await (await fetch('data:image/png;base64,' + b64)).blob());
        const c = new OffscreenCanvas(bm.width, bm.height);
        const g = c.getContext('2d');
        g.drawImage(bm, 0, 0);
        return g.getImageData(0, 0, bm.width, bm.height).data;
      };
      const [u, v] = await Promise.all([dec(x), dec(y)]);
      let n = 0;
      let max = 0;
      for (let i = 0; i < u.length; i += 4) {
        const d = Math.max(Math.abs(u[i] - v[i]), Math.abs(u[i + 1] - v[i + 1]), Math.abs(u[i + 2] - v[i + 2]));
        if (d) n++;
        if (d > max) max = d;
      }
      return { n, max, total: u.length / 4 };
    },
    [a.toString('base64'), b.toString('base64')],
  );
}

if (which === 'ac7' || which === 'all') await ac7();
if (which === 'ac6' || which === 'all') await ac6();
console.log(`${st.bad ? 'FAIL' : 'ok  '} drafts-export: ${st.n - st.bad}/${st.n} checks`);
process.exit(st.bad ? 1 : 0);
