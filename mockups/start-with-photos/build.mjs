#!/usr/bin/env node
/* Builds the clickable mockup: node mockups/start-with-photos/build.mjs   (npx vite build + npx vite preview --port 4173 must be running: the Home cards are pictures of the real app) */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('./', import.meta.url);
const root = new URL('../../', import.meta.url).pathname;
const P = 'coffee-view goa-beach-wide himachal-road jaipur-gate lake-gold kerala-backwater gokarna-coast palm-sky sunset-silhouette train-red-seats rajasthan-wall kulhad-chai dosa-breakfast friends-roadtrip mumbai-seaface spiti-valley cafe-window sunrise-road golden-field train-mist'.split(' ');
const pick = (s) => s.split(' ').map((i) => P[i]);
const seven = '2 1 4 3 0 6 8', other = '4 6 3 0 2 8 1', third = '8 3 1 6 4 2 0';
// name: [design, middle slides, photos, only the first slide?]
const JOBS = {
  lv0: ['w5-long-view', 3, seven], lv1: ['w5-long-view', 3, other], lv2: ['w5-long-view', 3, third],
  bh0: ['w5-by-hand', 2, seven], bh1: ['w5-by-hand', 2, other],
  mg0: ['w5-magazine', 2, seven], mg1: ['w5-magazine', 2, other],
  al0: ['w5-album', 5, '2 1 4 3 0 6 8 5 7 9 10 11 12 13'], al1: ['w5-album', 5, '14 10 6 1 9 3 12 0 17 4 2 18 11 5'],
  six0: ['w5-long-view', 2, '2 1 4 3 0 6'], six1: ['w5-long-view', 2, '6 4 0 1 3 2'],
  oneA: ['w5-long-view', 0, '2 1 4', 1], oneB: ['w5-by-hand', 0, '2 1 4', 1], twoA: ['w5-long-view', 0, '1 2 4', 1], twoB: ['w5-by-hand', 0, '1 2 4', 1],
};
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  await page.addInitScript(() => Object.assign(globalThis, { __APP_BUILD__: 0, __COMMIT_TIME__: '', __NATIVE_API__: 0, __NATIVE_BUILD__: false, __PQ_LOG__: false, __PQ_TEST__: false }));
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(root + 'index.html', 'utf8'))?.[0] ?? '';
  await page.route('**/strips.html', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('strips.html', here), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'mockups/start-with-photos/strips.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  const img = {}, slides = {};
  for (const [k, [id, b, ph, one]] of Object.entries(JOBS)) {
    const r = await page.evaluate(async ([i, n, p, first]) => {
      const s = await window.api.strip(i, n, p, 1.45);
      if (!first && s.holds !== p.length) throw new Error(`${i} holds ${s.holds}, not ${p.length}`);
      if (!first) return s;
      const im = new Image(); im.src = s.url; await im.decode();
      const c = document.createElement('canvas'); [c.width, c.height] = [im.width / s.n, im.height];
      c.getContext('2d').drawImage(im, 0, 0);
      return { url: c.toDataURL('image/webp', 0.8), n: 1 };
    }, [id, b, pick(ph), one]);
    img[k] = r.url; slides[k] = r.n;
  }
  const files = Object.fromEntries(await page.evaluate(() => window.api.samples()));
  const small = (url, w, h) => page.evaluate(async ([u, W, H]) => {
    const im = new Image(); im.src = u; await im.decode();
    const c = document.createElement('canvas'); [c.width, c.height] = [W, H];
    const s = Math.max(W / im.width, H / im.height);
    c.getContext('2d').drawImage(im, (W - im.width * s) / 2, (H - im.height * s) / 2, im.width * s, im.height * s);
    return c.toDataURL('image/webp', 0.78);
  }, [url, w, h]);
  const photos = [];
  for (const id of P) photos.push(await small(`/samples/full/${files[id]}.webp`, 240, 240));
  const home = await browser.newPage({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2 });
  await home.goto('http://localhost:4173');
  const cards = [];
  for (const q of ['.ms-reels .card >> nth=0', '.ms-reels .card >> nth=1', '.ms-reels .card >> nth=2', '[data-tid="w5-album"]', '[data-tid="d-sea-line"]']) {
    const el = home.locator(q).locator('.card-frame');
    await el.scrollIntoViewIfNeeded();
    await home.waitForTimeout(1500);
    const png = 'data:image/png;base64,' + (await el.screenshot()).toString('base64');
    const b = await el.boundingBox();
    cards.push(await small(png, Math.round(b.width * 2), Math.round(b.height * 2)));
  }
  const html = readFileSync(new URL('template.html', here), 'utf8').replace('/*DATA*/', () => `const IMG=${JSON.stringify(img)},SLIDES=${JSON.stringify(slides)},PH=${JSON.stringify(photos)},CARDS=${JSON.stringify(cards)};`);
  writeFileSync(new URL('start-with-photos.html', here), html);
  console.log((html.length / 1e6).toFixed(2), 'MB');
} finally { await browser.close(); await server.close(); }
