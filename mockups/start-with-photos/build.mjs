#!/usr/bin/env node
/* Builds the clickable mockup: node mockups/start-with-photos/build.mjs   (npx vite build + npx vite preview --port 4173 must be running: the Home cards are pictures of the real app) */
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = new URL('./', import.meta.url);
const root = new URL('../../', import.meta.url).pathname;
const P = 'coffee-view goa-beach-wide himachal-road jaipur-gate lake-gold kerala-backwater gokarna-coast palm-sky sunset-silhouette train-red-seats rajasthan-wall kulhad-chai dosa-breakfast friends-roadtrip mumbai-seaface spiti-valley cafe-window sunrise-road golden-field train-mist'.split(' ');
const pick = (s) => s.split(' ').map((i) => P[i]);
const seven = '2 1 4 3 0 6 8', from = (s, k) => [...s.split(' ').slice(k), ...s.split(' ').slice(0, k)].join(' ');
const six = '2 1 4 3 0 6', many = '2 1 4 3 0 6 8 5 7 9 10 11 12 13 14 15 16 17 18';
// name: [design, middle slides, photos in the order picked (turned on by "Arrange again")]
const JOBS = {
  lv0: ['w5-long-view', 3, seven], lv1: ['w5-long-view', 3, from(seven, 1)], lv2: ['w5-long-view', 3, from(seven, 2)],
  bh0: ['w5-by-hand', 2, seven], bh1: ['w5-by-hand', 2, from(seven, 1)],
  mg0: ['w5-magazine', 2, seven], mg1: ['w5-magazine', 2, from(seven, 1)],
  dk0: ['d-december-kept', 'fit', many], dk1: ['d-december-kept', 'fit', from(many, 1)],
  six0: ['w5-long-view', 2, six], six1: ['w5-long-view', 2, from(six, 1)],
  hh0: ['d-her-hands', 'fit', '2 1'], hh1: ['d-her-hands', 'fit', '1 2'],
};
// Single posts, drawn from the branch that has them (not switched on in the app yet).
const SINGLES = 'origin/feat/photo-singles';
const ONE = { rh: ['d-right-here', '2'], la: ['d-look-again', '2'], tt0: ['d-this-and-this', '2 1'], tt1: ['d-this-and-this', '1 2'], bk0: ['d-both-kept', '2 1'], bk1: ['d-both-kept', '1 2'] };
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
try {
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(root + 'index.html', 'utf8'))?.[0] ?? '';
  const open = async (url) => {
    const page = await browser.newPage();
    await page.addInitScript(() => Object.assign(globalThis, { __APP_BUILD__: 0, __COMMIT_TIME__: '', __NATIVE_API__: 0, __NATIVE_BUILD__: false, __PQ_LOG__: false, __PQ_TEST__: false }));
    await page.route('**/strips.html', (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('strips.html', here), 'utf8').replace('<!--fonts-->', fonts) }));
    await page.goto(url + 'mockups/start-with-photos/strips.html');
    await page.waitForFunction(() => window.api, null, { timeout: 60000 });
    await page.evaluate(() => window.api.fonts());
    return page;
  };
  const page = await open(server.resolvedUrls.local[0]);
  const img = {}, slides = {};
  const draw = async (on, k, id, b, ph) => {
    const r = await on.evaluate(async ([i, n, p]) => {
      let bodies = n;
      if (n === 'fit') {
        const h = await window.api.holds(i);
        const all = Object.entries(h).filter(([key]) => key !== 'def').map(([key, v]) => [Number(key), Number(v.split('/')[1])]);
        bodies = (all.find(([, c]) => c === p.length) ?? all.find(([, c]) => c >= p.length))[0];
      }
      return window.api.strip(i, bodies ?? undefined, p, 1.45);
    }, [id, b, pick(ph)]);
    if (r.holds < ph.split(' ').length) throw new Error(`${id} holds only ${r.holds}`);
    console.log(k, id, r.n, 'slides', r.holds, 'spots');
    img[k] = r.url; slides[k] = r.n;
  };
  for (const [k, [id, b, ph]] of Object.entries(JOBS)) await draw(page, k, id, b, ph);
  const tmp = mkdtempSync(tmpdir() + '/swp-singles-');
  try {
    execSync(`git archive ${SINGLES} src public index.html | tar -x -C "${tmp}"`, { cwd: root });
    symlinkSync(root + 'node_modules', tmp + '/node_modules');
    mkdirSync(tmp + '/mockups/start-with-photos', { recursive: true });
    for (const f of ['strips.ts', 'strips.html']) cpSync(new URL(f, here), `${tmp}/mockups/start-with-photos/${f}`);
    const other = await createServer({ root: tmp, configFile: false, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
    await other.listen();
    try {
      const singles = await open(other.resolvedUrls.local[0]);
      for (const [k, [id, ph]] of Object.entries(ONE)) await draw(singles, k, id, null, ph);
    } finally { await other.close(); }
  } finally { rmSync(tmp, { recursive: true, force: true }); }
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
