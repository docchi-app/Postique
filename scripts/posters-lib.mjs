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

  /*
   * The card's picture at the best quality under MAX_BYTES, as WebP bytes, and the words it says (cardInput's cardWords).
   * Some words follow the day. The picture is made with `words`; without them, with the words the card says on most days of the coming
   * year (today's date if those are today's), so that nobody has to make it again when a season ends.
   */
  const render = async (id, words) => {
    const made = await page.evaluate(
      async ([id, WIDTH, DRAWN, MAX_BYTES, words]) => {
        const { SPLIT } = await import('/src/ui/homeSplit.ts');
        const { cardInput, cardWords, posterMoment } = await import('/src/ui/cardInput.ts');
        const { pinNow } = await import('/src/templates/datecopy.ts');
        const { frameSize, renderFrame } = await import('/src/engine/render.ts');
        const { loadSamples, samplesLoaded } = await import('/src/engine/samples.ts');
        const t = [...SPLIT.personal, ...SPLIT.creator].find((c) => c.t.id === id).t;
        await loadSamples(t.samples, 'thumb', true);
        if (samplesLoaded(t.samples, 'thumb') < t.samples.length) throw new Error('a sample photo did not load: ' + id);
        const now = Date.now();
        const days = Array.from({ length: 366 }, (_, i) => now + i * 864e5);
        const said = days.map((d) => (pinNow(d), cardWords(cardInput(t))));
        const count = (w) => said.filter((x) => x === w).length;
        const use = words ?? said.reduce((best, w) => (count(w) > count(best) ? w : best));
        const day = said.indexOf(use);
        // Never in the coming year: today's, and the caller sees that the words differ.
        pinNow(day > 0 ? days[day] : undefined);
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
            pinNow();
            return { b64: url.split(',')[1], words: cardWords(input), days: count(use) };
          }
        }
      },
      [id, WIDTH, DRAWN, MAX_BYTES, words],
    );
    return { data: Buffer.from(made.b64, 'base64'), words: made.words, days: made.days };
  };

  /*
   * Walks a year of days: on each day the card would use its picture (the words are `words`), what it draws must be what the picture's
   * day draws. Small words that are only a date may differ; large ones may not. Returns how many days use the picture and the differences.
   */
  const walk = (id, words) =>
    page.evaluate(
      async ([id, words]) => {
        const { SPLIT } = await import('/src/ui/homeSplit.ts');
        const { cardInput, cardWords, dateless, posterMoment } = await import('/src/ui/cardInput.ts');
        const { renderFrame, frameSize } = await import('/src/engine/render.ts');
        const { pinNow, dateCopy } = await import('/src/templates/datecopy.ts');
        const t = [...SPLIT.personal, ...SPLIT.creator].find((c) => c.t.id === id).t;
        const proto = CanvasRenderingContext2D.prototype;
        const real = { fillText: proto.fillText, strokeText: proto.strokeText };
        let calls = [];
        for (const n in real)
          proto[n] = function (s, ...a) {
            const m = this.getTransform();
            calls.push([String(s), this.font, parseFloat(this.font.match(/([\d.]+)px/)?.[1] ?? 0) * Math.hypot(m.a, m.b)]);
            return real[n].call(this, s, ...a);
          };
        const big = document.createElement('canvas');
        const draw = () => {
          const input = cardInput(t);
          const at = posterMoment(input);
          const fs = frameSize(t, input.grid?.layout);
          big.width = 368;
          big.height = Math.round((368 * fs.h) / fs.w);
          calls = [];
          renderFrame(big, input, at.t, at.view, undefined, true);
          // Words set letter by letter are put together again.
          const runs = [];
          for (const [s, font, px] of calls) {
            const last = runs.at(-1);
            if (s.length === 1 && last?.letters && last.font === font) last.s += s;
            else runs.push({ s, font, px, letters: s.length === 1 });
          }
          return new Set(runs.map((r) => (r.px >= 24 ? r.s : dateless(r.s))).filter(Boolean));
        };
        const now = Date.now();
        let pictured, used = 0;
        const seen = new Set(), differ = [];
        try {
          for (let i = 0; i < 366; i++) {
            pinNow(now + i * 864e5);
            const input = cardInput(t);
            if (cardWords(input) !== words) continue;
            used++;
            // Days that can only differ in the digits of a date are drawn once.
            const key = JSON.stringify([input.grid?.layout, dateCopy().month, Object.values(input.text).map((v) => v.replace(/\d+/g, '#'))]);
            if (seen.has(key)) continue;
            seen.add(key);
            // Twice the first time: some words go into a kept layer only once.
            if (!pictured) draw(), (pictured = draw());
            const here = draw();
            const odd = [...here].filter((s) => !pictured.has(s)).concat([...pictured].filter((s) => !here.has(s)));
            if (odd.length) differ.push(`${new Date(now + i * 864e5).toISOString().slice(0, 10)}: ${odd.slice(0, 4).join(' / ')}`);
          }
        } finally {
          Object.assign(proto, real);
          pinNow();
        }
        return { used, differ };
      },
      [id, words],
    );

  const close = async () => {
    await browser.close();
    await server.close();
  };
  return { page, ids, render, walk, errors, close };
}
