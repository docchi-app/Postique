// Jobs 2a 2d 2e. After each way of leaving and coming back every visible card takes over and moves. URL=<built site> [URL0=<built with VITE_TPL_PAGE=0>] node qa/smooth-review/states.mjs [filter]
import { phone, touch, cardsState, say } from './lib.mjs';
import { seed } from '../drafts-lib.mjs';
const only = process.argv[2] || '', OUT = process.env.OUT, U = process.env.URL, U0 = process.env.URL0;
const w = (p, ms) => p.waitForTimeout(ms);
const back = async (p) => { await p.goBack().catch(() => {}); await w(p, 900); };
const blankAt = (p) => p.evaluate(() => { const e = [...document.querySelectorAll('.card')].find((e) => { const r = e.getBoundingClientRect(); return r.top > 60 && r.bottom < innerHeight - 90 && e.querySelector('canvas[data-blank]'); }); return e?.dataset.tid; });
const LONG = { scroll: async (p, y) => { await p.evaluate((y) => scrollTo(0, y), y); } };
const CASES = {
  'sides there and back': [U, async (p) => { const s = p.locator('.split button'); await s.nth(1).tap(); await w(p, 250); await s.nth(0).tap(); await w(p, 250); await s.nth(1).tap(); await w(p, 1200); await s.nth(0).tap(); }],
  'the other side': [U, async (p) => { await p.locator('.split button').nth(1).tap(); }],
  'Music tab and back': [U, async (p) => { await LONG.scroll(p, 900); const t = p.locator('.tabbar button, nav button'); console.log('  tabs', await t.count()); if (await t.count() > 1) { await t.nth(1).tap(); await w(p, 1200); await t.nth(0).tap(); } }],
  'Hindi and back': [U, async (p) => { await p.locator('.lang button').nth(1).tap(); await w(p, 1500); console.log('  in Hindi:', say(await cardsState(p, 5000))); await p.locator('.lang button').nth(0).tap(); }],
  'editor and back, unpainted card (page off)': [U0, async (p) => { await LONG.scroll(p, 2600); await w(p, 60); const id = await blankAt(p); await p.locator(`[data-tid="${id}"]`).first().tap(); const film = []; for (let i = 0; i < 6; i++) { film.push(await p.screenshot()); await w(p, 60); } if (OUT) (await import('node:fs')).writeFileSync(`${OUT}/arrive-2.png`, film[2]), (await import('node:fs')).writeFileSync(`${OUT}/arrive-0.png`, film[0]), (await import('node:fs')).writeFileSync(`${OUT}/arrive-4.png`, film[4]); await w(p, 1800); console.log('  tapped', id, 'editor', await p.locator('.editor.v2').count()); await back(p); }],
  'template page and back, unpainted card': [U, async (p) => { await LONG.scroll(p, 2600); await w(p, 60); const id = await blankAt(p); await p.locator(`[data-tid="${id}"]`).first().tap(); const film = []; for (let i = 0; i < 6; i++) { film.push(await p.screenshot()); await w(p, 60); } if (OUT) for (const i of [0, 2, 4]) (await import('node:fs')).writeFileSync(`${OUT}/page-${i}.png`, film[i]); await w(p, 1500); console.log('  tapped', id, 'page', await p.locator('.tp').count(), 'copy left', await p.locator('.tp-copy').count()); await back(p); }],
  'editor through the page and back twice': [U, async (p) => { await LONG.scroll(p, 700); await w(p, 1500); await p.locator('.grid .card').nth(3).tap(); await w(p, 900); await p.getByRole('button', { name: 'Use this template' }).tap(); await w(p, 2500); await back(p); await back(p); console.log('  editor', await p.locator('.editor.v2').count(), 'page', await p.locator('.tp').count()); }],
  'turned twice': [U, async (p) => { await w(p, 500); await p.setViewportSize({ width: 915, height: 412 }); await w(p, 1500); console.log('  on its side:', say(await cardsState(p, 4000))); await p.setViewportSize({ width: 412, height: 915 }); }],
  'turned at once on opening': [U, async (p) => { await p.setViewportSize({ width: 800, height: 360 }); await w(p, 300); await p.setViewportSize({ width: 360, height: 800 }); }],
  'reduced motion': [U, async () => {}, { reduce: true }],
  'drafts present': [U, async (p) => { await seed(p, [{ tplId: 'w0-dump' }, { tplId: 'w0-dump' }]).catch((e) => console.log('  seed', String(e).slice(0, 80))); await p.reload(); await p.waitForSelector('[data-tid]'); }],
  'page hidden while in line': [U, async (p, c, ctx) => { await LONG.scroll(p, 1500); const q = await ctx.newPage(); await q.bringToFront(); await w(p, 1500); await p.bringToFront(); await q.close(); }],
  'scroll by a wheel all the way, stop in the middle': [U, async (p) => { for (let i = 0; i < 14; i++) { await p.mouse.wheel(0, 700); await w(p, 90); } }],
};
const run = async (name) => {
  const [url, act, o = {}] = CASES[name]; if (!url) return;
  const x = await phone({ url, ...o }); const { b, ctx, p, cdp, errs } = x;
  p.setDefaultTimeout(8000);
  try { await w(p, 1500); await act(p, cdp, ctx); } catch (e) { console.log('  script:', name, String(e).split('\n')[0]); }
  await w(p, 1500);
  const s = await cardsState(p, 6500);
  if (OUT) await p.screenshot({ path: `${OUT}/state-${name.replace(/\W+/g, '-')}.png` });
  console.log(s.some((c) => !c.taken) || !s.length ? 'FAIL' : 'ok  ', name, '|', say(s), errs[0] || ''); await b.close();
};
const names = Object.keys(CASES).filter((n) => n.includes(only));
const PAR = +process.env.PAR || 2;
for (let i = 0; i < names.length; i += PAR) await Promise.all(names.slice(i, i + PAR).map(run));
