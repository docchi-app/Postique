// Shared by the review scripts of the smooth Home (docs/team/features/smooth-home-review.md).
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
export const { chromium } = require(process.env.PW || '/opt/node22/lib/node_modules/playwright');
/** One phone page. o: w h dpr reduce side cpu lang opening flags url init */
export async function phone(o = {}) {
  const b = await chromium.launch({ args: o.args || [] });
  const ctx = await b.newContext({ viewport: { width: o.w || 412, height: o.h || 915 }, deviceScaleFactor: o.dpr || 2.625, isMobile: true, hasTouch: true, serviceWorkers: 'block', reducedMotion: o.reduce ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(String(e)));
  p.on('console', (m) => m.type() === 'error' && !/Failed to load|ERR_/.test(m.text()) && errs.push(m.text()));
  if (!o.opening) await p.addInitScript(() => (window.PQLaunch = { mode: () => 'skip', painted() {} }));
  await p.addInitScript(([side, lang]) => { try { if (location.port === '4180' || location.port === '4181') localStorage.setItem('postique.dev.page', '0'); localStorage.setItem('postique.homeSide', side); localStorage.setItem('postique.lang', lang); } catch {} }, [o.side || 'personal', o.lang || 'en']);
  if (o.init) await p.addInitScript(o.init);
  if (o.route) await o.route(p, ctx);
  const cdp = await ctx.newCDPSession(p);
  if (o.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: o.cpu });
  await p.goto(o.url);
  await p.waitForSelector('[data-tid]');
  return { b, ctx, p, cdp, errs };
}
export const touch = (cdp, type, pts = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
/** Which cards on screen are still pictures, and which canvases change over `ms`. */
export const cardsState = (p, ms = 3500) => p.evaluate(async (ms) => {
  const seen = () => [...document.querySelectorAll('.card')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight - 40 && r.bottom > 40 && r.left < innerWidth - 20 && r.right > 20; });
  const s = new OffscreenCanvas(40, 50), g = s.getContext('2d', { willReadFrequently: true });
  const h = (c) => { g.clearRect(0, 0, 40, 50); g.drawImage(c, 0, 0, 40, 50); let x = 7; for (const v of g.getImageData(0, 0, 40, 50).data) x = (x * 31 + v) | 0; return x; };
  const map = new Map(); const end = performance.now() + ms;
  do { for (const e of seen()) { const c = e.querySelector('canvas:not(.ghost)'); const m = map.get(e) || map.set(e, new Set()).get(e); if (c && c.width) m.add(h(c)); } await new Promise((r) => setTimeout(r, 120)); } while (performance.now() < end);
  return seen().map((e) => { const c = e.querySelector('canvas:not(.ghost)'); return { id: e.dataset.tid || e.dataset.rid, taken: !c.hasAttribute('data-blank') && !!e.querySelector('.live.ready'), poster: !!e.querySelector('img.poster'), frames: map.get(e)?.size ?? 0 }; });
}, ms);
export const say = (list) => { const stuck = list.filter((c) => !c.taken).map((c) => c.id), still = list.filter((c) => c.taken && c.frames < 2).map((c) => c.id); return `${list.length} on screen, not taken over [${stuck}], taken but not moving [${still}]`; };
