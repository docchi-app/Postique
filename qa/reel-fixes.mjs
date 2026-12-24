// node qa/reel-fixes.mjs URL OUT : contact sheets (one row per case) + the cut plan of each
import './shell-on.mjs';
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire('/')('playwright');
const [url, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1520, height: 300 } });
let errs = 0; p.on('pageerror', (e) => { errs++; console.log('ERR', String(e).slice(0, 300)); });
await p.goto(url + '/qa/reel-fixes.html'); await p.waitForFunction(() => window.run, null, { timeout: 60000 }); await p.waitForTimeout(800);
const look = [10, 30, 45, 'end'];
const cases = { cuts5: { n: 5 }, dump: { t: 'dump', n: 8 }, zoom5: { n: 5, tr: 'zoom' }, ends2: { n: 2, fs: look }, ends3: { n: 3, fs: look }, ends4: { n: 4, fs: look }, ...Object.fromEntries(['S', 'M', 'L'].map((s) => ['size' + s, { n: 5, look: { size: s }, fs: look }])), ...Object.fromEntries(['none', 'calm', 'lively', 'bold'].map((m) => ['motion-' + m, { n: 5, look: { motion: m }, fs: [0, 8, 19, 20, 38] }])) };
for (const [k, o] of Object.entries(cases)) { const r = await p.evaluate((o) => window.run(o), o); console.log(k, JSON.stringify(r)); await p.locator('#o').screenshot({ path: `${out}/${k}.png` }); }
console.log('cases', Object.keys(cases).length, 'errors', errs); await b.close(); process.exit(errs ? 1 : 0);
