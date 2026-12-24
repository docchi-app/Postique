/*
 * Moved words in Creator posts, by pixels: URL=<dev server> node qa/creator-proof.mjs [sides] [shade] [images] [motion] [history] [hide]
 * ONLY=<id,id> narrows the templates. OUT=<folder outside the repo> writes contact sheets instead. images and motion take three templates.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import { chromium } from './drafts-lib.mjs';
const url = process.env.URL || 'http://127.0.0.1:4471';
const all = ['sides', 'shade', 'images', 'motion', 'history', 'hide'];
const parts = process.argv.slice(2).length ? process.argv.slice(2) : all;
const FILES = ['cr-newin', 'cr-love-status916', 'cr-fest'];
const b = await chromium.launch({ args: ['--no-sandbox'] });
const open = async () => {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
  await p.goto(`${url}/qa/harness.html`);
  await p.addScriptTag({ type: 'module', url: '/qa/creator-proof.ts' });
  await p.waitForFunction(() => window.creatorProof && window.qa, null, { timeout: 20000 });
  await p.evaluate(async () => (await window.qa.init(), await window.qa.loadSamples(), await window.creatorProof.ready()));
  return p;
};
const pages = await Promise.all(Array.from({ length: +(process.env.PAGES || 2) }, open));
const ids = process.env.ONLY?.split(',') ?? (await pages[0].evaluate(() => window.creatorProof.list()));
let bad = 0;
if (process.env.OUT) {
  fs.mkdirSync(process.env.OUT, { recursive: true });
  for (const [kind, hindi] of [['dark', false], ['pale', false], ['busy', true]])
    for (let i = 0; i < ids.length; i += 4)
      fs.writeFileSync(`${process.env.OUT}/${kind}${hindi ? '-hi' : ''}-${i / 4 + 1}.jpg`, Buffer.from(await pages[0].evaluate((a) => window.creatorProof.sheet(...a), [ids.slice(i, i + 4), kind, hindi]), 'base64'));
} else {
  const queue = parts.flatMap((part) => (['images', 'motion'].includes(part) && !process.env.ONLY ? FILES : ids).map((id) => [part, id]));
  await Promise.all(pages.map(async (p) => {
    for (let job; (job = queue.shift()); ) {
      const r = await p.evaluate((a) => window.creatorProof.run(...a), job).catch((e) => ({ line: '', fails: [String(e).slice(0, 300)] }));
      bad += r.fails.length;
      console.log(`${r.fails.length ? 'FAIL' : 'ok'} ${job.join(' ')}: ${r.line}${r.fails.length ? `, failing ${r.fails.length}` : ''}`);
      for (const f of r.fails.slice(0, +(process.env.SHOW || 4))) console.log('  ' + f);
    }
  }));
}
await b.close();
process.exit(bad ? 1 : 0);
