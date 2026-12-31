/*
 * Draws a template's card picture with the real engine in Chromium (served by Vite from the source), for scripts/posters.mjs
 * and qa/posters.mjs.
 */
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');

export const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const DIR = ROOT + 'src/posters/';
export const WIDTH = 368;
/** Drawn at about a phone's own size, then scaled down: thin lines and grain come out as the card shows them. */
const DRAWN = 552;
export const MAX_BYTES = 35_000;
export const MAX_ALL = 1_800_000;

export async function startRenderer() {
  const server = await createServer({ root: ROOT, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // An empty page with the app's own font stylesheet: the app itself must not be running while we draw.
  const fonts = readFileSync(ROOT + 'index.html', 'utf8').match(/href="(https:\/\/fonts\.googleapis\.com\/css2[^"]+)"/)[1];
  await page.route(url + '__posters', (r) => r.fulfill({ contentType: 'text/html', body: `<!doctype html><meta charset="utf-8"><link id="webfonts" rel="stylesheet" href="${fonts}"><script type="module" src="/@vite/client"></script>` }));
  await page.goto(url + '__posters');
  const ids = await page.evaluate(async () => {
    const { SPLIT } = await import('/src/ui/homeSplit.ts');
    const { fontsPending } = await import('/src/engine/fonts.ts');
    await fontsPending();
    // A font that failed would leave a stand-in in the picture for good.
    for (const family of ['Anton', 'Instrument Serif', 'Caveat', 'Space Mono', 'Inter Tight', 'Geist', 'Unbounded', 'Anek Devanagari']) {
      const faces = [...document.fonts].filter((f) => f.family.replace(/"/g, '') === family);
      if (!faces.some((f) => f.status === 'loaded') || faces.some((f) => f.status === 'error')) throw new Error('web font did not load: ' + family);
    }
    return [...new Set([...SPLIT.personal, ...SPLIT.creator].map((c) => c.t.id))];
  });

  /** The card's picture at `quality`, or the best one under MAX_BYTES, as WebP bytes. */
  const render = async (id) => {
    const b64 = await page.evaluate(
      async ([id, WIDTH, DRAWN, MAX_BYTES]) => {
        const { SPLIT } = await import('/src/ui/homeSplit.ts');
        const { cardInput, posterMoment } = await import('/src/ui/cardInput.ts');
        const { frameSize, renderFrame } = await import('/src/engine/render.ts');
        const { loadSamples, samplesLoaded } = await import('/src/engine/samples.ts');
        const t = [...SPLIT.personal, ...SPLIT.creator].find((c) => c.t.id === id).t;
        await loadSamples(t.samples, 'thumb', true);
        if (samplesLoaded(t.samples, 'thumb') < t.samples.length) throw new Error('a sample photo did not load: ' + id);
        const input = cardInput(t);
        const at = posterMoment(input);
        const fs = frameSize(t, input.grid?.layout);
        const big = document.createElement('canvas');
        big.width = DRAWN;
        big.height = Math.round((DRAWN * fs.h) / fs.w);
        // A design's own fonts are asked for by the first draw: draw again until nothing changes any more.
        let last = '';
        for (let i = 0; ; i++) {
          renderFrame(big, input, at.t, at.view, undefined, true);
          const now = big.toDataURL();
          if (now === last && document.fonts.status === 'loaded') break;
          if (i > 20) throw new Error('the picture never settled: ' + id);
          last = now;
          await new Promise((r) => setTimeout(r, i ? 250 : 600));
          await document.fonts.ready;
        }
        const out = document.createElement('canvas');
        out.width = WIDTH;
        out.height = Math.round((WIDTH * fs.h) / fs.w);
        const g = out.getContext('2d');
        g.imageSmoothingQuality = 'high';
        g.drawImage(big, 0, 0, out.width, out.height);
        for (let q = 0.84; ; q -= 0.06) {
          const blob = await new Promise((r) => out.toBlob(r, 'image/webp', q));
          if (blob.size <= MAX_BYTES || q < 0.3) {
            const url = await new Promise((r) => {
              const f = new FileReader();
              f.onload = () => r(f.result);
              f.readAsDataURL(blob);
            });
            return url.split(',')[1];
          }
        }
      },
      [id, WIDTH, DRAWN, MAX_BYTES],
    );
    return Buffer.from(b64, 'base64');
  };

  const close = async () => {
    await browser.close();
    await server.close();
  };
  return { page, ids, render, errors, close };
}
