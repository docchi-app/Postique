#!/usr/bin/env node
/*
 * The app's designs saved with the real Save button: is every slide there, full size, in order, not blank, the same as the editor shows,
 * and the same as the design's own strip? Then again, screen against save, after dragging a photo, after replacing one, and after closing and reopening the draft.
 *   npx vite preview --port 4173 &
 *   node qa/design-engine/app-saves.mjs [id part,id part] [--shots folder]      (URL: the built app; TIMES=1 prints how long each stage takes)
 * The strip is drawn by show.ts at the saved size, with the same photos and the app's own crops (the last number compares with the crops set by hand for the examples), the pictures are compared as pixels. JPEG alone moves a pixel by a few steps of 255.
 * The app moves crops and prints for the faces it finds, so the strip gets the very answers the app's face finder gave (`tapFinder`, `replayFinder`).
 * BREAK=shift | swap | faces spoils the files before they are compared, to see the test fail.
 */
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { FILES } from './files.mjs';
import { anyway } from '../anyway.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const shots = args.includes('--shots') ? args.splice(args.indexOf('--shots'), 2)[1] : undefined;
if (shots) mkdirSync(shots, { recursive: true });
const want = (args[0] ?? '').split(',');
const app = process.env.URL || 'http://localhost:4173';
const designs = FILES.filter((f) => f.includes('templates')).map((f) => JSON.parse(readFileSync(f, 'utf8'))).filter((d) => want.some((w) => d.id.includes(w)));
const root = new URL('../../', import.meta.url);
const full = new URL('public/samples/full/', root);
const server = await createServer({ root: fileURLToPath(root), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const dev = server.resolvedUrls.local[0];
const browser = await chromium.launch();
let bad = 0;
const line = (ok, s) => (ok || bad++, console.log(`${ok ? 'ok  ' : 'FAIL'} ${s}`));

/** Preview, Save sheet, no video, make, download. */
async function saveAll(page, dir, n) {
  const got = [];
  page.on('download', (d) => got.push(d));
  await page.locator('.v2-top .v2-preview').click();
  await page.locator('.pv-actions .primary').click();
  await anyway(page);
  const make = page.locator('.sheet-body .primary.wide');
  await make.waitFor();
  const vid = page.locator('button.kind.tick[aria-checked=true]', { hasText: 'Swipe video' });
  if (await vid.count()) await vid.click();
  if (!/save|make/i.test(await make.innerText())) throw new Error('the Save sheet says ' + (await make.innerText()));
  await make.click();
  await page.waitForSelector('.sheet-body .result', { timeout: 70000 });
  await page.locator('.sheet-body .secondary.wide').click();
  for (let i = 0; i < 20 && got.length < n; i++) await page.waitForTimeout(500);
  await page.waitForTimeout(500);
  const out = [];
  for (const d of got) { const f = join(dir, d.suggestedFilename()); await d.saveAs(f); out.push(f); }
  return out;
}

/** How much of a slide may be far off between the screen and the save, in %. */
const SCREEN = 0.1;
const OTHER = new URL('./faces/couple-standing.jpg', import.meta.url);

/** From the Save sheet's result back to the editor. */
async function toEditor(page) {
  for (const x of ['.sheet > * .ghost', '.pv .v2-back']) {
    const b = page.locator(x).first();
    if (await b.isVisible()) await b.click();
    await b.waitFor({ state: 'hidden' });
  }
}
/** Taps the cover's photo until its tools are there: a word may lie over the first point. */
async function pickPhoto(page, canvas, n) {
  if (n > 1) await page.locator(`.v2 [aria-label="Go to slide 1 of ${n}"]`).first().click();
  await page.waitForTimeout(1200);
  const b = await canvas.boundingBox();
  for (const [x, y] of [[0.5, 0.6], [0.4, 0.45], [0.6, 0.72], [0.35, 0.3], [0.65, 0.35]]) {
    page.photoAt = [b.x + b.width * x, b.y + b.height * y];
    await page.touchscreen.tap(...page.photoAt);
    await page.waitForTimeout(600);
    if (await page.getByRole('button', { name: 'Replace', exact: true }).first().isVisible().catch(() => false)) return;
  }
  throw new Error('no photo could be picked on slide 1');
}
/** Moves the picked photo with a finger: down and right, or up and left when it has no room that way. A photo of its frame's own shape has no room at all: it is zoomed with two fingers first. */
async function dragPhoto(ctx, page, canvas) {
  const cdp = await ctx.newCDPSession(page);
  const small = () => canvas.evaluate((c) => { const g = new OffscreenCanvas(60, 64).getContext('2d'); g.drawImage(c, 0, 0, 60, 64); return [...g.getImageData(0, 0, 60, 64).data]; });
  const [x, y] = page.photoAt;
  const before = await small();
  for (const way of [1, -1, 0, 1, -1]) {
    if (!way) {
      const two = (type, g) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: g ? [{ x: x - g, y, id: 0 }, { x: x + g, y, id: 1 }] : [] });
      await two('touchStart', 20);
      for (let g = 22; g <= 40; g += 2) { await two('touchMove', g); await page.waitForTimeout(30); }
      await two('touchEnd', 0);
      await page.waitForTimeout(800);
      continue;
    }
    const touch = (type, m = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + m * way, y: y + m * way }] });
    await touch('touchStart');
    for (let i = 1; i <= 8; i++) { await touch('touchMove', i * 10); await page.waitForTimeout(30); }
    await touch('touchEnd');
    await page.waitForTimeout(800);
    const after = await small();
    if (after.reduce((s, v, i) => s + Math.abs(v - before[i]), 0) / after.length > 1) return;
  }
  throw new Error('the photo did not move');
}

/** In the app: keeps every answer of the face finder, with a small picture of the photo it was about. */
const tapFinder = () => {
  const Real = window.Worker;
  window.finder = { asked: 0, got: [] };
  window.Worker = class extends Real {
    constructor(url, o) {
      super(url, o);
      if (!String(url).includes('face-worker')) return;
      this.seen = new Map();
      this.addEventListener('message', (e) => window.finder.got.push({ look: this.seen.get(e.data.id), faces: e.data.faces ?? null, error: e.data.error }));
    }
    postMessage(m, t) {
      if (this.seen && m.bitmap) {
        window.finder.asked++;
        this.seen.set(m.id, window.lookOf(m.bitmap));
      }
      super.postMessage(m, t);
    }
  };
};
/** In the strip's page: a face finder that gives the answers the app got, each to the same photo. */
const replayFinder = () => {
  const Real = window.Worker;
  window.answers = [];
  window.Worker = function (url, o) {
    if (!String(url).includes('face-worker')) return new Real(url, o);
    return {
      postMessage(m) {
        const look = window.lookOf(m.bitmap);
        const far = (g) => g.look.reduce((s, v, i) => s + Math.abs(v - look[i]), 0) / look.length;
        const best = [...window.answers].sort((a, b) => far(a) - far(b))[0];
        const known = best && far(best) < 3;
        window.replayed = (window.replayed ?? 0) + 1;
        if (!known) window.unknown = (window.unknown ?? 0) + 1;
        setTimeout(() => this.onmessage({ data: { id: m.id, faces: (known && best.faces) || undefined } }));
      },
    };
  };
};
const lookOf = () => {
  window.lookOf = (bmp) => {
    const c = new OffscreenCanvas(12, 12).getContext('2d');
    c.imageSmoothingQuality = 'high';
    c.drawImage(bmp, 0, 0, 12, 12);
    return [...c.getImageData(0, 0, 12, 12).data];
  };
};

/**
 * Saved files against pictures of the editor, both 360 px wide: how much of each slide is far off. The editor draws smaller, so an edge may lie
 * one pixel aside: a pixel is far off when it is unlike all of its nine neighbours on screen. Left out: the seam lines at the sides,
 * the "Made with Postique" line, and the editor's own "!" for a soft photo (marks.ts).
 */
const againstScreen = (ref, screens, files) =>
  ref.evaluate(async ([screens, urls]) => {
    const W = 360, H = 450;
    const px = async (u, box) => {
      const b = await createImageBitmap(await (await fetch(u)).blob());
      const [x, y, w, h] = box ?? [0, 0, b.width, b.height];
      const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
      c.imageSmoothingQuality = 'high';
      c.drawImage(b, x, y, w, h, 0, 0, W, H);
      return c.getImageData(0, 0, W, H).data;
    };
    const out = [];
    for (const [i, u] of urls.entries()) {
      const [a, b] = [await px(u), await px(screens[i].url, screens[i].box)];
      const mark = new Uint8Array(W * H);
      for (let q = 0; q < b.length; q += 4)
        if (Math.abs(b[q] - 255) + Math.abs(b[q + 1] - 176) + Math.abs(b[q + 2] - 32) < 8)
          for (let v = -5; v <= 5; v++) for (let u = -5; u <= 5; u++) mark[q / 4 + v * W + u] = 1;
      let far = 0, sum = 0, box = [W, H, 0, 0];
      for (let y = 2; y < H - 2; y++)
        for (let x = 4; x < W - 4; x++) {
          if (mark[y * W + x] || (i === urls.length - 1 && x > 230 && y > 422)) continue;
          const q = (y * W + x) * 4;
          let m = 0;
          for (let k = 0; k < 3; k++) {
            let lo = 255, hi = 0;
            for (let v = -W; v <= W; v += W) for (let u = -1; u <= 1; u++) { const w = b[q + (v + u) * 4 + k]; lo = Math.min(lo, w); hi = Math.max(hi, w); }
            m = Math.max(m, lo - a[q + k], a[q + k] - hi);
          }
          sum += m;
          if (m > 40) { far++; box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; }
        }
      out.push({ far: (far / (W * H)) * 100, mean: sum / (W * H), box: far ? box : null });
    }
    return out;
  }, [screens, files.map(urlOf)]);
const urlOf = (f) => 'data:image/jpeg;base64,' + readFileSync(f).toString('base64');

async function run(d) {
  const from = Date.now();
  const at = (what) => process.env.TIMES && console.log(`     ${d.id} ${what} at ${((Date.now() - from) / 1000).toFixed(1)} s`);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', acceptDownloads: true });
  await ctx.addInitScript(lookOf);
  let step = 'open';
  try {
    const ref = await ctx.newPage();
    await ref.addInitScript(replayFinder);
    const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(new URL('index.html', root), 'utf8'))?.[0] ?? '';
    await ref.route('**/show.html', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
    await ref.goto(dev + 'qa/design-engine/show.html');
    await ref.waitForFunction(() => window.api, null, { timeout: 20000 });
    await ref.evaluate(() => window.api.fonts());
    const photos = await ref.evaluate((x) => window.api.files(x), d);
    const page = await ctx.newPage();
    await page.addInitScript(tapFinder);
    page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => line(false, `${d.id} page error ${e.message.slice(0, 90)}`));
    await page.goto(app);
    const n = d.slides.length;
    const sent = () => photos.map((f, i) => ({ name: `${i}.webp`, mimeType: 'image/webp', buffer: readFileSync(new URL(f + '.webp', full)) }));
    // A one-slide post has no card on Home: as a person does, begin with the photo and press "Another design" until this one is on screen.
    if (n === 1) {
      await page.locator('[data-start-photos]').setInputFiles(sent());
      const on = () => page.evaluate(() => new Promise((ok) => {
        const r = indexedDB.open('postique-drafts');
        r.onsuccess = () => { const q = r.result.transaction('drafts').objectStore('drafts').getAll(); q.onsuccess = () => { r.result.close(); ok(q.result.at(-1)?.tplId); }; };
      }));
      await page.waitForSelector('.editor.v2');
      for (let i = 0; ; i++) {
        await page.waitForTimeout(2000);
        if ((await on()) === d.id) break;
        if (i === 8) throw new Error('not offered for its own example photo');
        await page.locator('.h-panel.hz .swp-b', { hasText: 'Another design' }).first().click();
      }
    } else await page.locator('.grid .card', { has: page.getByText(d.name, { exact: true }) }).first().click();
    const canvas = page.locator('.v2 .preview-canvas canvas').first();
    await canvas.waitFor();
    /** Until the finder has answered about every photo it was given and none is waiting its turn (at the latest 1.5 s, see focus.ts). */
    const found = async (least) => {
      await page.waitForFunction((k) => window.finder.got.length >= k, least, { timeout: 60000 }).catch(() => undefined);
      do await page.waitForTimeout(2000); while (await page.evaluate(() => window.finder.got.length < window.finder.asked));
      return page.evaluate(() => window.finder.got);
    };
    /** Every slide as the editor shows it: the canvas, and where the slide lies on it (strip.ts: a slide with 15 % of a neighbour on each side). */
    const look = async () => {
      const out = [];
      for (let i = 1; i <= n; i++) {
        if (n > 1) await page.locator(`.v2 [aria-label="Go to slide ${i} of ${n}"]`).first().click();
        let was = '', url = '';
        for (let k = 0; k < 12; k++) {
          await page.waitForTimeout(k ? 300 : 700);
          url = await canvas.evaluate((c) => c.toDataURL());
          if (url === was) break;
          was = url;
        }
        const [w, h] = await canvas.evaluate((c) => [c.width, c.height]);
        const k = w / (360 * 1.3);
        out.push({ url, box: [w / 2 - 180 * k, h / 2 - 225 * k, 360 * k, 450 * k] });
      }
      return out;
    };
    const keep = (name, screens, files) => {
      if (!shots) return;
      screens.forEach((s, i) => writeFileSync(join(shots, `${d.id}-${name}-${i + 1}-screen.png`), Buffer.from(s.url.split(',')[1], 'base64')));
      files.forEach((f, i) => writeFileSync(join(shots, `${d.id}-${name}-${i + 1}.jpg`), readFileSync(f)));
    };
    /** The person's view of it: what the editor shows, then what Save gives. */
    const compare = async (name) => {
      const screens = await look();
      const files = await saveAll(page, mkdtempSync(join(tmpdir(), 'app-saves-')), n);
      await toEditor(page);
      if (process.env.BREAK === 'swap') [files[0], files[1]] = [files[1], files[0]];
      if (process.env.BREAK === 'shift')
        for (const f of files) {
          const u = await ref.evaluate(async (u) => {
            const b = await createImageBitmap(await (await fetch(u)).blob());
            const c = Object.assign(document.createElement('canvas'), { width: b.width, height: b.height });
            c.getContext('2d').drawImage(b, 12, 0);
            return c.toDataURL('image/jpeg', 0.97);
          }, urlOf(f));
          writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
        }
      keep(name, screens, files);
      const nums = files.map((f) => Number(/-(\d+)\.jpg$/.exec(f)?.[1]));
      line(files.length === n && nums.every((x, i) => x === i + 1), `${d.id} ${name}: ${files.length} of ${n} files, numbered ${nums}`);
      const res = await againstScreen(ref, screens, files);
      res.forEach((r, i) => line(r.far < SCREEN, `${d.id} ${name}, slide ${i + 1}: screen against save, ${r.far.toFixed(3)} % far off, mean ${r.mean.toFixed(2)}${r.box ? ' in ' + r.box : ''}`));
      at(name + ' compared');
      return { screens, files };
    };
    /** The slides that show something else than an earlier save: with none, the step did nothing and its checks prove nothing. */
    const changed = async (was, now) => (await againstScreen(ref, now.screens, was.files)).flatMap((r, i) => (r.far < SCREEN ? [] : [i + 1]));

    // The app saves only the person's own photos, so the design's example photos go in as files, in their order.
    step = 'photos';
    // The photo behind the whole post is the last of them, and has its own place: with the slides' photos it would ask for one slide more.
    const behind = d.ground?.kind === 'photo' ? sent().at(-1) : null;
    if (n > 1) await page.locator('input[type=file][multiple]').first().setInputFiles(behind ? sent().slice(0, -1) : sent());
    if (behind) {
      await found(photos.length - 1);
      const tile = page.locator('button[aria-label="Background"]:visible').first();
      const asked = page.waitForEvent('filechooser');
      await tile.click();
      await (await asked).setFiles(behind);
      await page.waitForTimeout(1200);
      if (await page.locator('.h-actions:visible').getByRole('button', { name: 'Remove', exact: true }).count()) await tile.click();
    }
    const answers = await found(photos.length);
    line(answers.length > 0 && answers.every((a) => a.faces), `${d.id}: the face finder answered about ${answers.length} of ${photos.length} photos, ${answers.reduce((s, a) => s + (a.faces?.length ?? 0), 0)} faces`);
    step = 'first save';
    const first = await compare('first');

    step = 'strip';
    const res = await ref.evaluate(async ([d, urls, answers]) => {
      window.answers = answers;
      const W = 2160, H = 2700;
      const strip = await window.api.strip(d, 6, true), byHand = await window.api.strip(d, 6, false);
      const px = (src, x = 0) => { const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); c.drawImage(src, -x, 0); return c.getImageData(0, 0, W, H).data; };
      const mean = (a, b) => { let s = 0; for (let q = 0; q < a.length; q++) if (q % 4 < 3) s += Math.abs(a[q] - b[q]); return s / (a.length * 0.75); };
      const small = (src, x = 0) => { const c = new OffscreenCanvas(90, 113).getContext('2d', { willReadFrequently: true }); c.drawImage(src, x, 0, W, H, 0, 0, 90, 113); return c.getImageData(0, 0, 90, 113).data; };
      const all = urls.map((_, j) => small(strip, j * W));
      const out = [];
      for (const [i, u] of urls.entries()) {
        const bmp = await createImageBitmap(await (await fetch(u)).blob());
        const a = px(bmp), b = px(strip, i * W);
        // The "Made with Postique" line on the last slide is not the design's.
        if (i === urls.length - 1) for (const p of [a, b]) for (let y = 2540; y < H; y++) p.fill(0, (y * W + 1400) * 4, (y + 1) * W * 4);
        const crop = mean(small(bmp), small(byHand, i * W));
        let far = 0, box = [W, H, 0, 0], sum = 0, sq = 0;
        for (let q = 0; q < a.length; q += 4) {
          const m = Math.max(Math.abs(a[q] - b[q]), Math.abs(a[q + 1] - b[q + 1]), Math.abs(a[q + 2] - b[q + 2]));
          if (m > 40) { far++; const x = (q / 4) % W, y = Math.floor(q / 4 / W); box = [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)]; }
          sum += a[q + 1]; sq += a[q + 1] ** 2;
        }
        const N = a.length / 4;
        const own = small(bmp);
        const near = all.map((o) => mean(own, o));
        out.push({ crop, w: bmp.width, h: bmp.height, mean: mean(a, b), far: (far / N) * 100, box: far ? box : null, spread: Math.sqrt(sq / N - (sum / N) ** 2), like: near.indexOf(Math.min(...near)) + 1 });
      }
      return { out, unknown: window.unknown ?? 0, replayed: window.replayed ?? 0 };
    }, [d, first.files.map(urlOf), process.env.BREAK === 'faces' ? answers.map((a) => ({ ...a, faces: [] })) : answers]);
    at('strip compared');
    line(!res.unknown && res.replayed >= answers.length, `${d.id}: the strip has the app's answer for every photo${res.unknown ? ', but not for ' + res.unknown : ''}`);
    res.out.forEach((r, i) => line(r.w === 2160 && r.h === 2700 && r.spread > 3 && r.like === i + 1 && r.far < 0.3, `${d.id} slide ${i + 1}: ${r.w}x${r.h}, spread ${r.spread.toFixed(0)}, most like strip slide ${r.like}, mean difference ${r.mean.toFixed(2)} of 255, ${r.far.toFixed(3)} % far off${r.box ? ' in ' + r.box : ''}; from the hand-set crops: ${r.crop.toFixed(1)}`));
    if (process.env.FIRST) return;

    step = 'drag';
    await pickPhoto(page, canvas, n);
    await dragPhoto(ctx, page, canvas);
    const dragged = await compare('dragged');
    const moved = await changed(first, dragged);
    line(moved.length > 0, `${d.id}: the drag changed slide ${moved}`);

    step = 'replace';
    await pickPhoto(page, canvas, n);
    const before = (await page.evaluate(() => window.finder.got)).length;
    const chooser = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: 'Replace', exact: true }).first().click();
    // A photo no design here uses, with faces in it.
    await (await chooser).setFiles({ name: 'other.jpg', mimeType: 'image/jpeg', buffer: readFileSync(OTHER) });
    const now = await found(before + 1);
    line(now.length === before + 1 && now[before].faces?.length > 0, `${d.id}: the finder looked at the new photo, ${now[before]?.faces?.length} faces`);
    const replaced = await compare('replaced');
    const other = await changed(dragged, replaced);
    line(other.length > 0, `${d.id}: the new photo changed slide ${other}`);

    step = 'reopen';
    await page.getByRole('button', { name: 'Back', exact: true }).first().click();
    await page.waitForTimeout(2000);
    await page.reload();
    await page.getByText('Just now', { exact: true }).first().click();
    await canvas.waitFor();
    await page.waitForTimeout(3000);
    const again = await compare('reopened');
    const kept = await againstScreen(ref, replaced.screens, again.files);
    line(kept.every((r) => r.far < SCREEN), `${d.id}: the reopened draft saves what was on screen before it was closed, worst ${Math.max(...kept.map((r) => r.far)).toFixed(3)} % far off`);
  } catch (e) { line(false, `${d.id}, ${step}: ${e.message.split('\n')[0]}`); }
  await ctx.close().catch(() => undefined);
}
const jobs = [...designs];
await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift()); ) await run(j); }));
await browser.close();
await server.close();
console.log(bad ? bad + ' failed' : 'all ok');
process.exit(bad ? 1 : 0);
