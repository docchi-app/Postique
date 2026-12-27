#!/usr/bin/env node
/*
 * Checks for drag and zoom of a photo in its frame (basic editing, slice 2). Runs in parts, about a minute each:
 *   node qa/photo-pan.mjs pixels <baseDir>   every template, this tree against a checkout of the commit before the feature
 *   node qa/photo-pan.mjs limits carousel|story|reel|creator    one kind a run: all four together take over 500 s
 *   node qa/photo-pan.mjs sheet|strip|outputs|follow|join|hold|layout|perf|misc   the editor, on the built app:
 *     npx vite build && npx vite preview --port 4173      (SHOTS=<dir> for the pictures)
 *     outputs, follow, hold, layout and limits also open a Creator post through /src: use a dev server, URL=http://localhost:5173
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from './drafts-lib.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const part = process.argv[2];

/** A dev server on a tree, with the sample photo list, a fixed seed and a fixed clock. */
async function frames(dir, port) {
  const { createServer } = createRequire(path.join(ROOT, 'package.json'))('vite');
  const list = fs.readdirSync(path.join(dir, 'public/samples/full')).filter((f) => f.endsWith('.jpg')).sort();
  const server = await createServer({
    root: dir,
    logLevel: 'silent',
    server: { port, hmr: false },
    plugins: [{ name: 'photos', configureServer: (s) => void s.middlewares.use('/__photos', (_q, res) => res.end(JSON.stringify(list))) }],
  });
  await server.listen();
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.addInitScript(() => {
    let seed = 1;
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const T = 1765000000000;
    Date.now = () => T;
    const D = Date;
    window.Date = class extends D {
      constructor(...a) {
        super(...(a.length ? a : [T]));
      }
      static now() {
        return T;
      }
    };
    performance.now = () => 1000;
  });
  const base = `http://localhost:${port}${server.config.base}`;
  await page.goto(base + 'qa/photo-pan/pixels.html');
  await page.waitForFunction(() => window.run, null, { timeout: 60000 });
  const run = () => page.evaluate((o) => window.run(o), process.env.ONLY);
  return { run, close: async () => (await browser.close(), await server.close()) };
}

if (part === 'pixels') {
  const baseDir = path.resolve(process.argv[3]);
  fs.cpSync(path.join(ROOT, 'qa/photo-pan'), path.join(baseDir, 'qa/photo-pan'), { recursive: true });
  const a = await frames(baseDir, 5181);
  const b = await frames(ROOT, 5182);
  const [a1, a2] = [await a.run(), await a.run()];
  const b1 = await b.run();
  await a.close();
  await b.close();
  const keys = Object.keys(b1);
  const differ = (x, y) => keys.filter((k) => String(x[k]) !== String(y[k]));
  console.log('templates', keys.length, 'creator', keys.filter((k) => k.startsWith('creator:')).length);
  console.log('base against itself:', differ(a1, a2).join(' ') || 'same');
  console.log('base against this tree:', differ(a1, b1).join(' ') || '0 differences');
  console.log('errors:', keys.filter((k) => /ERR/.test(b1[k][0])).map((k) => k + ' ' + b1[k][0]).join(' | ') || 'none');
}

if (part !== 'pixels') {
  const { makeChecker } = await import('./drafts-lib.mjs');
  const { SC } = await import('./photo-pan/ui.mjs');
  fs.mkdirSync(SC, { recursive: true });
  const { st, check } = makeChecker();
  await (await import(`./photo-pan/${part}.mjs`)).run(check);
  console.log(`${part}: ${st.n - st.bad}/${st.n} ok`);
  process.exit(st.bad ? 1 : 0);
}
