// Review 2: a first-time user walks Home -> picker -> arranging -> post -> Arrange again -> Back to the first -> Another design -> export.
// node qa/swp-review-2-walk.mjs <url> <folder for pictures> <en|hi> <number of photos> [slow]
import { launch, photos } from './drafts-lib.mjs';
import { toasts } from './drafts-ui.mjs';
const [url, out, lang, num, slow] = process.argv.slice(2);
const names = 'train-rails lake-gold spiti-valley thali walk-sea sunset-tall kerala-backwater chaat ladakh-tall tool-wall train-mist mithai palm-sky lake-birds night-city-neon marigold-strings himachal-road sparkler gokarna-coast bowl-masala train-dusk goa-beach-wide sunrise-road coffee-view'.split(' ');
const files = names.slice(0, +num).map((n) => photos.find((p) => p.includes('/' + n + '.')));
const { page: p, errors } = await launch({ lang });
p.setDefaultTimeout(12000);
const tag = `${lang}-${num}`;
const shot = (k) => p.screenshot({ path: `${out}/${tag}-${k}.png` });
const log = (...a) => console.log(tag, ...a);
const state = async () => JSON.stringify({ title: await p.locator('.a-title').allInnerTexts(), line: await p.locator('.swp-line').allInnerTexts(), b: await p.locator('.swp-b:visible').allInnerTexts(), toast: await toasts(p) });
const idle = () => p.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: 30000 });
try {
  await p.goto(url); await p.waitForSelector('.st-photos'); await p.waitForTimeout(1200); await shot('0home');
  if (slow) { const c = await p.context().newCDPSession(p); await c.send('Emulation.setCPUThrottlingRate', { rate: 6 }); }
  const [c] = await Promise.all([p.waitForEvent('filechooser'), p.locator('.st-photos').click()]);
  const t = Date.now(); await c.setFiles(files);
  await p.waitForSelector('.arranging', { timeout: 5000 }).catch(() => log('arranging screen never seen'));
  await p.waitForTimeout(250); await shot('1arranging');
  await p.waitForSelector('.editor.v2', { timeout: 60000 }); const ms = Date.now() - t;
  await p.waitForTimeout(400); await shot('2post-early'); await p.waitForTimeout(2000); await shot('2post');
  log(ms, 'ms', await state());
  const a = p.locator('.swp-b:visible');
  if ((await a.count()) > 1) {
    for (let i = 0; i < 20; i++) {
      const b0 = Date.now(); await a.first().click(); await idle(); const took = Date.now() - b0; await p.waitForTimeout(350);
      const st = await state(); if (i === 0) { await shot('3again'); log('again', took, 'ms', st); }
      if (/Back to|पहले वाले/.test(st)) { await shot('4first'); log('first after', i + 1, st); break; }
      if (await a.first().getAttribute('aria-disabled') === 'true') { await shot('4grey'); log('grey after', i + 1, st); break; }
    }
  }
  const b0 = Date.now(); await p.locator('.swp-b:visible').last().click(); await p.waitForTimeout(200); await shot('5busy'); await idle(); const took = Date.now() - b0; await p.waitForTimeout(900);
  await shot('5another'); log('another', took, 'ms', await state());
  // the header's export button, whatever it is called
  const e = p.locator('.v2-top button').last(); log('top button:', await e.innerText()); await e.click(); await p.waitForTimeout(1500); await shot('6export');
  log('export says', JSON.stringify((await p.locator('[role=dialog]:visible').last().innerText()).slice(0, 220)));
} catch (x) { log('ERROR', String(x).slice(0, 220)); await shot('err').catch(() => 0); }
if (errors.length) log('console errors', errors.slice(0, 3));
process.exit(0);
