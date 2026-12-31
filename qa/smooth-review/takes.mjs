// Every card whose PICTURE is on screen, at rest, with its photos in, takes over within a few seconds, whatever happened before.
// URL=<built site> node qa/smooth-review/takes.mjs [filter]
import { phone } from './lib.mjs';
const only = process.argv[2] || '';
const w = (p, ms) => p.waitForTimeout(ms);
const T = '**/samples/thumb/**';
/** The cards whose picture (not only the caption under it) is on screen, and which of them have not taken over. */
const look = (p) => p.evaluate(() => {
  const on = [...document.querySelectorAll('.card')].filter((e) => { const r = e.querySelector('canvas:not(.ghost)').getBoundingClientRect(); return r.width > 0 && r.bottom > 0.5 && r.top < innerHeight - 0.5 && r.right > 0.5 && r.left < innerWidth - 0.5; });
  return { n: on.length, waiting: on.filter((e) => e.querySelector('canvas[data-blank]') || !e.querySelector('.live.ready')).map((e) => e.dataset.tid || e.dataset.rid) };
});
/** A photo that fails until `p.works()`. `pick` says which: all, or only the first one asked for. */
const failing = (one) => async (p) => {
  let off = true, first;
  p.works = () => (off = false);
  p.tries = [];
  await p.route(T, (r) => {
    const u = r.request().url();
    first ??= u;
    if (!off || (one && u !== first)) return r.continue();
    p.tries.push([u, Date.now()]);
    return r.abort();
  });
};
/** Until the photo works: every picture stays whole, and it is not asked for in a tight loop. */
const until = async (p, ms) => {
  await w(p, ms);
  const holes = await p.evaluate(() => [...document.querySelectorAll('.card')].filter((e) => { const r = e.getBoundingClientRect(); const i = e.querySelector('img.poster'); return r.width && r.top < innerHeight - 40 && r.bottom > 40 && !(i && i.complete && i.naturalWidth) && !e.querySelector('.live.ready'); }).length);
  const gap = Math.min(...p.tries.map(([u, t], i) => Math.min(...p.tries.slice(i + 1).filter((o) => o[0] === u).map((o) => o[1] - t))));
  return `failed ${p.tries.length} times, closest two tries of one photo ${gap === Infinity ? 'none' : gap + ' ms'}, empty cards ${holes}`;
};
const CASES = {
  'one photo fails, then works (nothing announces it)': { route: failing(true), act: async (p) => { console.log('  while failing:', await until(p, 6000), JSON.stringify(await look(p))); p.works(); await w(p, 22000); } },
  'all photos fail, then work (nothing announces it)': { route: failing(false), act: async (p) => { console.log('  while failing:', await until(p, 24000), JSON.stringify(await look(p))); p.works(); await w(p, 22000); } },
  'photos fail, app left and back after they work': { route: failing(false), act: async (p, c) => { await w(p, 4000); await c.send('Page.setWebLifecycleState', { state: 'frozen' }); p.works(); await w(p, 21000); await c.send('Page.setWebLifecycleState', { state: 'active' }); await w(p, 3000); } },
  'photos fail, scrolled away and back after they work': { route: failing(false), act: async (p) => { await w(p, 4000); await p.evaluate(() => scrollTo(0, 2600)); p.works(); await w(p, 21000); await p.evaluate(() => scrollTo(0, 0)); await w(p, 3000); } },
  'photos fail, network back at once': { route: failing(false), act: async (p) => { await w(p, 3000); p.works(); await p.evaluate(() => dispatchEvent(new Event('online'))); await w(p, 4000); } },
  'card touching the bottom of the screen, then brought up': { act: async (p) => {
    await w(p, 2500);
    // A card further down, still a picture: the grid is nudged so its picture starts exactly where the screen ends.
    const r = await p.evaluate(async () => {
      const c = document.querySelectorAll('.grid .card canvas[data-blank]')[6];
      const grid = c.closest('.grid');
      scrollTo(0, Math.round(scrollY + c.getBoundingClientRect().top - innerHeight));
      grid.style.position = 'relative';
      grid.style.top = innerHeight - c.getBoundingClientRect().top + 'px';
      await new Promise((r) => setTimeout(r, 2500));
      const edge = c.getBoundingClientRect().top - innerHeight;
      scrollBy(0, 2);
      await new Promise((r) => setTimeout(r, 300));
      scrollBy(0, 40);
      return { edge, id: c.closest('.card').dataset.tid };
    });
    console.log('  card', r.id, 'picture top against the screen bottom', r.edge, 'px');
    await w(p, 3000);
  } },
  'app left while cards wait, and back': { act: async (p, c) => { await w(p, 1500); await p.evaluate(() => scrollTo(0, 1500)); await w(p, 60); await c.send('Page.setWebLifecycleState', { state: 'frozen' }); await w(p, 2000); await c.send('Page.setWebLifecycleState', { state: 'active' }); await w(p, 4000); } },
  'turned while cards wait': { act: async (p) => { await w(p, 1500); await p.evaluate(() => scrollTo(0, 1500)); await w(p, 200); await p.setViewportSize({ width: 915, height: 412 }); await w(p, 250); await p.setViewportSize({ width: 412, height: 915 }); await w(p, 4000); } },
  'other side and back while cards wait': { act: async (p) => { await w(p, 800); const s = p.locator('.split button'); await s.nth(1).tap(); await w(p, 700); await s.nth(0).tap(); await w(p, 4000); } },
  'template page and back while cards wait': { act: async (p) => { await w(p, 1500); await p.evaluate(() => scrollTo(0, 1500)); await w(p, 60); await p.locator('.grid .card canvas[data-blank]').first().evaluate((c) => c.closest('.card').click()); await w(p, 1500); await p.goBack(); await w(p, 4000); } },
  'template, editor and back while cards wait': { act: async (p) => { await w(p, 1500); await p.evaluate(() => scrollTo(0, 700)); await w(p, 60); await p.locator('.grid .card').nth(3).evaluate((c) => c.click()); await w(p, 1500); await p.getByRole('button', { name: 'Use this template' }).tap(); await w(p, 2500); await p.goBack(); await w(p, 900); await p.goBack(); await w(p, 4000); } },
};
const run = async (name) => {
  const { route, act } = CASES[name];
  const { b, p, cdp, errs } = await phone({ url: process.env.URL, route });
  p.setDefaultTimeout(8000);
  try { await act(p, cdp); } catch (e) { console.log('  script:', name, String(e).split('\n')[0]); errs.push('script'); }
  const s = await look(p);
  console.log(s.n && !s.waiting.length && !errs.length ? 'ok  ' : 'FAIL', name, '|', s.n, 'pictures on screen, not taken over [' + s.waiting + ']', errs[0] || '');
  await b.close();
};
const names = Object.keys(CASES).filter((n) => n.includes(only));
const PAR = +process.env.PAR || 2;
for (let i = 0; i < names.length; i += PAR) await Promise.all(names.slice(i, i + PAR).map(run));
