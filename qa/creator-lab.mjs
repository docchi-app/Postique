/* Moved words in Creator posts: URL=<dev server> node qa/creator-lab.mjs [template id …]. OUT=<file.jpg> also writes the contact sheet (outside the repo). */
import './shell-on.mjs';
import fs from 'node:fs';
import { chromium } from './drafts-lib.mjs';
const url = process.env.URL || 'http://127.0.0.1:4471';
const b = await chromium.launch({ args: ['--no-sandbox'] });
const open = async () => {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 200)));
  await p.goto(`${url}/qa/harness.html`);
  await p.addScriptTag({ type: 'module', url: '/qa/creator-lab.ts' });
  await p.waitForFunction(() => window.creatorLab && window.qa, null, { timeout: 90000 });
  await p.evaluate(async () => (await window.qa.init(), await window.qa.loadSamples()));
  return p;
};
const first = await open();
const ids = process.argv.slice(2).length ? process.argv.slice(2) : await first.evaluate(() => window.creatorLab.list());
if (process.env.OUT) fs.writeFileSync(process.env.OUT, Buffer.from(await first.evaluate(() => window.creatorLab.sheet()), 'base64'));
let bad = 0;
const queue = [...ids];
await Promise.all([first, await open(), await open()].map(async (p) => {
  for (let id; (id = queue.shift()); ) {
    const r = await p.evaluate((i) => window.creatorLab.run(i), id).catch((e) => ({ fails: [String(e).slice(0, 200)] }));
    bad += r.fails.length;
    console.log(`${r.fails.length ? 'FAIL' : 'ok'} ${id}: ${r.fields} moved, ${r.locked} locked, ${r.checks} checks, ${r.fails.length} failing`);
    for (const f of r.fails.slice(0, +(process.env.SHOW || 3))) console.log('  ' + f.slice(0, 150));
  }
}));
await b.close();
process.exit(bad ? 1 : 0);
