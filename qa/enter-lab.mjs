/*
 * Line breaks in every field (qa/enter-lab.ts). Against the dev server: npm run dev -- --port 4471, then
 * URL=http://127.0.0.1:4471 node qa/enter-lab.mjs [--all] [--only=w5-] [--out=file.json]
 * --notes lists the fields to look at by eye (a line on a shape). --all also tries the fields still listed in ENTER_LATER; --long-all types the long and Hindi lines into every template,
 * not only the w5 carousels. Exits 1 when a field fails.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { chromium } from './drafts-lib.mjs';

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=');
const all = process.argv.includes('--all');
const proxy = process.env.HTTPS_PROXY;
const b = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
// the web fonts come from Google: without them every width below is wrong
const p = await (await b.newContext({ ignoreHTTPSErrors: !!proxy })).newPage();
p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
await p.goto(`${process.env.URL || 'http://127.0.0.1:4471'}/qa/harness.html`);
await p.addScriptTag({ type: 'module', url: '/qa/enter-lab.ts' });
await p.waitForFunction(() => window.enterLab && window.qa, null, { timeout: 90000 });
await p.evaluate(async () => {
  await window.qa.init();
  await window.qa.loadSamples();
});
const anton = await p.evaluate(() => document.fonts.check('20px Anton'));
if (!anton) throw new Error('web fonts did not load');
const run = (o) => p.evaluate((o) => window.enterLab(o), o);
const rows = await run({ only: arg('only'), all });
// spec AC5: 40 characters and two lines of Hindi in every field of the w5 carousels
const long = process.argv.includes('--no-long') ? [] : await run({ only: process.argv.includes('--long-all') ? arg('only') : 'w5-', all, values: ['the slowest sunday we\nhave had all year', 'रविवार की धीमी सुबह\nचाय और ढेर सारी बातें'] });
await b.close();
const tried = [...rows, ...long].filter((r) => !r.oneLine);
const bad = tried.filter((r) => r.fails.length);
const unseen = tried.filter((r) => !r.seen.length);
console.log(`fields tried ${tried.length} (w5 long/Hindi ${long.filter((r) => !r.oneLine).length}), one-line ${rows.filter((r) => r.oneLine).length}, failing ${bad.length}, never seen ${unseen.length}, to look at by eye ${tried.filter((r) => r.notes.length).length}`);
if (process.argv.includes('--notes')) for (const r of tried.filter((r) => r.notes.length)) console.log(`note ${r.id}${r.layout ? '/' + r.layout : ''} ${r.kit} ${r.key}: ${r.notes.join('; ')}`);
for (const r of bad) console.log(`FAIL ${r.id}${r.layout ? '/' + r.layout : ''} ${r.kit} ${r.key} ${JSON.stringify(r.v)}: ${r.fails.join('; ')}`);
for (const r of unseen) console.log(`unseen ${r.id}${r.layout ? '/' + r.layout : ''} ${r.kit} ${r.key}`);
if (arg('out')) fs.writeFileSync(arg('out'), JSON.stringify({ rows, long }));
process.exit(bad.length || unseen.length ? 1 : 0);
