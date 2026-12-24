// The first frame and who decides (index.html): PQLaunch.mode(), painted() on every load, hung font host, pq-home-ready. node qa/opening-start.mjs <url> [name filter]. Cases run side by side.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [url, only = ''] = process.argv.slice(2);
const b = await chromium.launch();
const launchFrame = ({ mode, dy = 0, silent }) => {
  window.__log = [];
  window.PQLaunch = {
    dy: () => dy,
    painted: () => {
      window.__log.push('painted ' + (document.getElementById('opening') ? 'mark' : 'no mark'));
      if (!silent) setTimeout(() => dispatchEvent(new Event('pq-launch-gone')), 30);
    },
    ...(mode ? { mode: () => mode } : {}),
  };
};
const plays = (r) => r.opened && r.ended;
const CASES = {
  'web, cold': [{}, plays],
  'web, reload': [{ reload: true }, (r) => !r.opened],
  'web, hash': [{ hash: '#x' }, (r) => !r.opened],
  'mode play': [{ L: { mode: 'play' } }, (r) => plays(r) && r.log.join() === 'painted mark'],
  'mode play, page kept on a screen': [{ L: { mode: 'play' }, reload: true }, (r) => plays(r) && r.log.join() === 'painted mark'],
  'mode skip': [{ L: { mode: 'skip' } }, (r) => !r.opened && r.log.join() === 'painted no mark'],
  'no mode (first APK), cold': [{ L: {} }, (r) => plays(r) && r.log.join() === 'painted mark'],
  'no mode, reload': [{ L: {}, reload: true }, (r) => !r.opened && r.log.join() === 'painted no mark'],
  'launch frame never says gone, dy -12': [{ L: { mode: 'play', dy: -12, silent: true } }, (r) => plays(r) && r.markY === 844 / 2 - 12],
  'update waiting: play, then the page reloads': [{ L: { mode: 'play' }, reload: true, second: 'skip' }, (r) => !r.opened && r.log.join() === 'painted no mark'],
  'font host hangs': [{ hang: true }, (r) => r.fcp > 0 && r.fcp < 1500 && r.markY === 422],
};
let bad = 0;
await Promise.all(Object.entries(CASES).filter(([k]) => k.includes(only)).map(async ([name, [o, ok]]) => {
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  const p = await c.newPage(), errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  if (o.hang) await p.route(/fonts\.googleapis/, () => {});
  await p.addInitScript(() => {
    addEventListener('pq-home-ready', () => (window.__home = Math.round(performance.now())));
    window.__seen = [];
    setInterval(() => {
      const e = document.getElementById('opening'), f = e?.querySelector('.op-first')?.getBoundingClientRect();
      if (f?.height && window.__markY === undefined) window.__markY = f.top + f.height / 2;
      if (f?.height || (e && window.__opened)) window.__opened = true;
      else if (window.__opened && !window.__ended) (window.__ended = Math.round(performance.now()));
    }, 4);
  });
  if (o.L) await p.addInitScript(launchFrame, o.L);
  await p.goto(url + (o.hash ?? ''), { waitUntil: 'commit' });
  if (o.reload) {
    await p.waitForTimeout(600);
    if (o.second) await p.addInitScript(launchFrame, { ...o.L, mode: o.second });
    await p.reload({ waitUntil: 'commit' });
  }
  await p.waitForTimeout(o.hang ? 2500 : 5000);
  const r = await p.evaluate(() => ({ opened: !!window.__opened, ended: window.__ended, log: window.__log ?? [], home: window.__home, markY: window.__markY, root: document.querySelectorAll('.home .card').length, fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0) }));
  const pass = ok(r) && !errors.length && (o.hang || r.root > 0);
  if (!pass) bad++;
  console.log(pass ? 'PASS' : 'FAIL', name, JSON.stringify(r), errors.join(' | '));
  await c.close();
}));
await b.close();
process.exit(bad ? 1 : 0);
