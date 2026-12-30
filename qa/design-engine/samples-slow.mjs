#!/usr/bin/env node
/*
 * Slow sample files: a screen draws the drawn stand-ins first, the photos come later. Every design must then show the photos, also the ones
 * that print a toned copy of a photo (ink.ts) or read its brightness under letters (ground.ts). Each design's slides, drawn after the slow
 * load, are compared with the same slides drawn by a page that had the photos before it drew anything.
 *   node qa/design-engine/samples-slow.mjs [OUT]     OUT: also saves pictures of the screens there
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

/** Pixels of a slide that may differ by more than a shade between two good drawings (a stale stand-in differs in thousands). */
const SPECKS = 20;
const out = process.argv[2];
if (out) mkdirSync(out, { recursive: true });
const server = await createServer({ root: fileURLToPath(new URL('../../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const url = server.resolvedUrls.local[0];
const browser = await chromium.launch();
let failed = 0;
const fail = (m) => (failed++, console.log('FAIL ' + m));

async function open(path, slow, bare = false) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await context.newPage();
  page.on('pageerror', (e) => fail('page error: ' + e.message));
  // `slow`: no sample file is answered until `page.files()` is called, so what is drawn before that is certainly drawn without them.
  if (slow) {
    const held = new Promise((done) => (page.files = done));
    await page.route('**/samples/{thumb,full}/**', async (r) => {
      await held;
      await r.continue().catch(() => {});
    });
  }
  // `bare`: the page with its styles, and no app: it draws nothing before it is asked to.
  if (bare) await page.route('**/src/main.tsx*', (r) => r.fulfill({ contentType: 'text/javascript', body: "import '/src/styles.css';" }));
  await page.goto(url + path);
  return page;
}

/** Every slide of a design drawn small with the photos of one tier, as PNG data. `load`: fetch the photos first. */
const slides = (page, id, tier, load) =>
  page.evaluate(
    async ([id, tier, load]) => {
      const { TEMPLATES } = await import('/src/templates/index.ts');
      const samples = await import('/src/engine/samples.ts');
      const { inputPages } = await import('/src/engine/render.ts');
      const { renderSlide } = await import('/src/engine/design/slide.ts');
      const { fontsReady } = await import('/src/engine/fonts.ts');
      const { defaultGrid } = await import('/src/engine/layout.ts');
      await fontsReady();
      await document.fonts.ready;
      const t = TEMPLATES.find((x) => x.id === id);
      const text = Object.fromEntries(t.fields.map((f) => [f.key, f.value]));
      // A design's own letters are not drawn until their font is in.
      await t.ready?.(text);
      if (load) await samples.loadSamples(t.samples, tier, true);
      const input = { template: t, photos: samples.sampleImgs(t.samples, tier), text, accent: t.accents[0], watermark: false, grid: defaultGrid(t) };
      const c = document.createElement('canvas');
      [c.width, c.height] = [360, 450];
      return Array.from({ length: inputPages(input) }, (_, i) => (renderSlide(c, input, i), c.toDataURL()));
    },
    [id, tier, load],
  );

/** Waits until every sample of a design is in. (Polled from here: `waitForFunction` does not wait for a promise.) */
async function arrived(page, id, tier) {
  for (let i = 0; i < 150; i++) {
    const all = await page.evaluate(
      async ([id, tier]) => {
        const { TEMPLATES } = await import('/src/templates/index.ts');
        const t = TEMPLATES.find((x) => x.id === id);
        return (await import('/src/engine/samples.ts')).samplesLoaded(t.samples, tier) >= t.samples.length;
      },
      [id, tier],
    );
    if (all) return;
    await page.waitForTimeout(200);
  }
  fail(`${id}: its photos never arrived`);
}

/** How many pixels of two pictures differ by more than a shade. */
const differing = (page, a, b) =>
  page.evaluate(async ([a, b]) => {
    const px = async (src) => {
      const im = new Image();
      im.src = src;
      await im.decode();
      const g = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height }).getContext('2d', { willReadFrequently: true });
      g.drawImage(im, 0, 0);
      return g.getImageData(0, 0, im.width, im.height).data;
    };
    const [x, y] = [await px(a), await px(b)];
    let n = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.max(Math.abs(x[i] - y[i]), Math.abs(x[i + 1] - y[i + 1]), Math.abs(x[i + 2] - y[i + 2])) > 8) n++;
    return n;
  }, [a, b]);

const control = await open('', false, true);
async function compare(where, id, page, tier) {
  const [want, got] = [await slides(control, id, tier, true), await slides(page, id, tier, false)];
  const apart = await Promise.all(want.map((png, i) => (png === got[i] ? 0 : differing(page, png, got[i]))));
  const off = apart.flatMap((n, i) => (n > SPECKS ? [i + 1] : []));
  if (out) for (const i of off) for (const [n, a] of [['want', want], ['got', got]]) writeFileSync(`${out}/${id}-${i}-${n}.png`, Buffer.from(a[i - 1].split(',')[1], 'base64'));
  if (off.length || want.length !== got.length) fail(`${where} ${id}: slides ${off.join(', ')} of ${want.length} do not show what the photos give`);
  else console.log(`ok   ${where} ${id}: ${want.length} slides`);
}

// Home: a card draws the stand-ins while the files are on their way. The same page is asked for the slides once they are in.
const home = await open('', true);
await home.waitForSelector('[data-tid]');
for (const id of ['d-out-all-day', 'd-roll-3']) {
  await home.locator(`[data-tid="${id}"]`).first().scrollIntoViewIfNeeded();
  await home.waitForTimeout(700);
  // The card shows one slide at a time; the others are drawn here as they would be if it had glided on to them.
  await slides(home, id, 'thumb', false);
}
home.files();
for (const id of ['d-out-all-day', 'd-roll-3']) {
  const card = home.locator(`[data-tid="${id}"]`).first();
  await card.scrollIntoViewIfNeeded();
  await arrived(home, id, 'thumb');
  await home.waitForTimeout(600);
  if (out) await card.screenshot({ path: `${out}/home-${id}.png` });
  await compare('Home', id, home, 'thumb');
}
// Round again is not on Home (a single post): drawn once before its photos, as any screen that shows it would.
const single = await open('', true, true);
await slides(single, 'd-round-again', 'thumb', false);
single.files();
await slides(single, 'd-round-again', 'thumb', true);
await compare('before its photos', 'd-round-again', single, 'thumb');

// The editor and the template page draw the `full` pictures: the same engine, the bigger files. (Their screens themselves are not opened here.)
for (const id of ['d-out-all-day', 'd-roll-3']) {
  const big = await open('', true, true);
  await slides(big, id, 'full', false);
  big.files();
  await slides(big, id, 'full', true);
  await compare('full tier', id, big, 'full');
}

await browser.close();
await server.close();
console.log(failed ? `${failed} failed` : 'all passed');
process.exit(failed ? 1 : 0);
