#!/usr/bin/env node
/* ms to draw one 1080 px slide with each new part, first and again: node qa/design-engine/speed.mjs [cpu slowdown, default 6] */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
await page.waitForFunction(() => window.api, null, { timeout: 60000 });
await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.argv[2]) || 6 });
const base = JSON.parse(readFileSync(new URL('./designs/slow-sunday.json', import.meta.url), 'utf8'));
const box = { x: 40, y: 40, w: 260, h: 340 };
const text = { en: 'slow sunday', hinglish: 'x', hindi: 'सुस्त इतवार' };
const word = { kind: 'word', key: 'a', text, x: 60, y: 90, w: 280, size: 40, face: 'serif' };
const thin = { kind: 'photo', frame: 'thin', ...box };
const cases = { 'flat ground': [{}, []], 'light paper': [{ fibres: true }, []], 'dark paper': [{ fibres: true, paper: '#23282B' }, []], linen: [{ surface: 'linen' }, []], stone: [{ surface: 'stone' }, []], 'thin photo': [{}, [thin]], 'torn photo': [{}, [{ ...thin, torn: 'trbl' }]], 'torn sheet': [{}, [{ kind: 'sheet', ...box, col: '#EFE8DA', torn: 't', shadow: true }]], contact: [{}, [{ ...box, kind: 'contact', cols: 3, rows: 4, gap: 6 }]], 'contact on paper': [{}, [{ ...box, kind: 'contact', cols: 3, rows: 4, gap: 6, sheet: true }]], word: [{}, [word]], 'spaced word': [{}, [{ ...word, track: 0.4 }]], 'stacked word': [{}, [{ ...word, vertical: true }]], 'word under': [{}, [{ ...word, under: true }]] };
for (const kind of ['cord', 'road', 'ribbon', 'stitch']) cases[`thread, ${kind}`] = [{ thread: JSON.parse(readFileSync(new URL(`./designs/thread-${kind}.json`, import.meta.url), 'utf8')).thread }, []];
for (const [name, [top, parts]] of Object.entries(cases)) {
  const { surface, ...rest } = base;
  const r = await page.evaluate((d) => window.api.speed(d), { ...rest, fibres: false, ...top, slides: [{ parts }] });
  console.log(name.padEnd(18), 'first', r.first.toFixed(1), ' again', r.again.toFixed(1));
}
await browser.close();
await server.close();
