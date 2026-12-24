// Review: from Home with 1, 2, 3 + broken, 25 and only broken photos. node qa/swp-review-flow.mjs <url> <folder for pictures>
import fs from 'node:fs';
import { launch, photos } from './drafts-lib.mjs';
const [url, out] = process.argv.slice(2);
const bad = (i) => ({ name: `bad${i}.jpg`, mimeType: 'image/jpeg', buffer: Buffer.from('no') });
const f = (i) => ({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(photos[i % photos.length]) });
const run = async (name, files, lang = 'en') => {
  const { page: p } = await launch({ lang, reduce: true });
  p.setDefaultTimeout(15000);
  const say = async () => `line=${JSON.stringify(await p.locator('.swp-line').allInnerTexts())} buttons=${JSON.stringify(await p.locator('.swp-b').allInnerTexts())} title=${JSON.stringify(await p.locator('.a-title').allInnerTexts())}`;
  try {
    await p.goto(url); await p.waitForSelector('.st-photos');
    const [c] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.st-photos').click()]);
    const t = Date.now(); await c.setFiles(files);
    await p.waitForSelector('.editor.v2, .undo-toast.show', { timeout: 40000 });
    const ms = Date.now() - t; await p.waitForTimeout(1800);
    await p.screenshot({ path: `${out}/${name}.png` });
    if (!(await p.locator('.editor.v2').count())) return console.log(`${name}: ${ms} ms, Home, "${await p.locator('.undo-toast span').innerText()}"`);
    console.log(`${name}: ${ms} ms ${await say()}`);
    const b = p.locator('.swp-b').first();
    let seen = [];
    for (let i = 0; i < 24 && (await b.getAttribute('aria-disabled')) !== 'true' && (await p.locator('.swp-b').count()) > 1; i++) {
      await b.click(); await p.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]')); await p.waitForTimeout(250);
      const toast = (await p.locator('body').innerText()).match(/Back to the first|पहले वाले पर वापस/); seen.push(toast ? 'F' : '.');
      if (toast) break;
    }
    if (seen.length) { await p.waitForTimeout(300); console.log(`${name}: arrange again ${seen.join('')} -> ${await say()}`); await p.screenshot({ path: `${out}/${name}-again.png` }); }
    await p.locator('.swp-b').last().click(); await p.waitForTimeout(2500);
    console.log(`${name}: another -> ${await say()}`);
    await p.screenshot({ path: `${out}/${name}-another.png` });
  } catch (e) { console.log(`${name}: ERROR ${String(e).slice(0, 200)}`); await p.screenshot({ path: `${out}/${name}-err.png` }).catch(() => 0); }
};
const n = (k) => Array.from({ length: k }, (_, i) => f(i + 1));
await Promise.all([run('one', n(1)), run('two', n(2)), run('three-bad', [...n(3), bad(1)])]);
await Promise.all([run('many', n(25)), run('allbad', [bad(1), bad(2)]), run('hi', n(7), 'hi')]);
process.exit(0);
