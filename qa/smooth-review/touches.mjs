// Job 2c. After each kind of touch: do the cards on screen take over and move again? URL=<built site> node qa/smooth-review/touches.mjs [filter]
import { phone, touch, cardsState, say } from './lib.mjs';
const only = process.argv[2] || '';
const at = (x, y, id = 0) => ({ x, y, id });
const CASES = {
  'one finger held 2.5 s': async (p, c) => { await touch(c, 'touchStart', [at(100, 400)]); await p.waitForTimeout(2500); await touch(c, 'touchEnd'); },
  'two fingers on ONE card, one after the other, lifted one by one': async (p, c) => { await touch(c, 'touchStart', [at(80, 400)]); await touch(c, 'touchStart', [at(80, 400), at(130, 440, 1)]); await p.waitForTimeout(100); await touch(c, 'touchEnd', [at(80, 400)]); await p.waitForTimeout(60); await touch(c, 'touchEnd'); },
  'two fingers on two cards, lifted one by one': async (p, c) => { await touch(c, 'touchStart', [at(80, 400)]); await touch(c, 'touchStart', [at(80, 400), at(320, 440, 1)]); await p.waitForTimeout(100); await touch(c, 'touchEnd', [at(80, 400)]); await p.waitForTimeout(60); await touch(c, 'touchEnd'); },
  'two fingers landing together on one card, lifted one by one': async (p, c) => { await touch(c, 'touchStart', [at(80, 400), at(130, 440, 1)]); await p.waitForTimeout(100); await touch(c, 'touchEnd', [at(80, 400)]); await p.waitForTimeout(60); await touch(c, 'touchEnd'); },
  'pinch on one card, lifted one by one': async (p, c) => { await touch(c, 'touchStart', [at(80, 400)]); await touch(c, 'touchStart', [at(80, 400), at(130, 440, 1)]); for (let i = 1; i < 10; i++) { await touch(c, 'touchMove', [at(80 - i * 3, 400 - i * 3), at(130 + i * 3, 440 + i * 3, 1)]); await p.waitForTimeout(16); } await touch(c, 'touchEnd', [at(53, 373)]); await p.waitForTimeout(60); await touch(c, 'touchEnd'); },
  'touchcancel': async (p, c) => { await touch(c, 'touchStart', [at(100, 400)]); await p.waitForTimeout(200); await touch(c, 'touchCancel'); },
  'dragged and lifted outside the page': async (p, c) => { await touch(c, 'touchStart', [at(100, 400)]); for (let i = 1; i < 10; i++) await touch(c, 'touchMove', [at(100 - i * 20, 400)]); await touch(c, 'touchEnd'); },
  'touched node removed, then lifted': async (p, c) => { await p.evaluate(() => { const d = document.createElement('div'); d.id = 'gone'; d.style.cssText = 'position:fixed;left:0;top:300px;width:200px;height:200px;z-index:99'; document.body.append(d); }); await touch(c, 'touchStart', [at(100, 400)]); await p.evaluate(() => document.getElementById('gone').remove()); await p.waitForTimeout(200); await touch(c, 'touchEnd'); },
  'touched node removed, then cancelled': async (p, c) => { await p.evaluate(() => { const d = document.createElement('div'); d.id = 'gone'; d.style.cssText = 'position:fixed;left:0;top:300px;width:200px;height:200px;z-index:99'; document.body.append(d); }); await touch(c, 'touchStart', [at(100, 400)]); await p.evaluate(() => document.getElementById('gone').remove()); await p.waitForTimeout(200); await touch(c, 'touchCancel'); },
  'to the background with a finger down (cancelled there), and back': async (p, c, ctx) => { await touch(c, 'touchStart', [at(100, 400)]); const q = await ctx.newPage(); await q.bringToFront(); await p.waitForTimeout(500); await touch(c, 'touchCancel'); await p.waitForTimeout(500); await p.bringToFront(); await q.close(); },
};
const run = async (name) => {
  const { b, ctx, p, cdp, errs } = await phone({ url: process.env.URL });
  await p.waitForTimeout(2500);
  await p.evaluate(() => scrollTo(0, 700)); await p.waitForTimeout(150);
  await CASES[name](p, cdp, ctx);
  await p.waitForTimeout(700);
  if (await p.locator('.tp').count()) { console.log('(opened a page)', name); await b.close(); return; }
  const s = await cardsState(p, 5000);
  const bad = s.some((c) => !c.taken) || s.every((c) => c.frames < 2);
  await touch(cdp, 'touchStart', [at(206, 10)]); await touch(cdp, 'touchEnd'); await p.waitForTimeout(600);
  const after = bad ? '  | after one more touch: ' + say(await cardsState(p, 5000)) : '';
  console.log(bad ? 'FAIL' : 'ok  ', name, '|', say(s), after, errs[0] || '');
  await b.close();
};
const names = Object.keys(CASES).filter((n) => n.includes(only));
const PAR = +process.env.PAR || 2;
for (let i = 0; i < names.length; i += PAR) await Promise.all(names.slice(i, i + PAR).map(run));
