// Live capture of the opening (not stepped). node qa/opening.mjs <url> <out dir>. W= H= for the size. Builds one strip per mode: normal, 6x slower, page blocked.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { mkdirSync, writeFileSync } from 'node:fs';
const [url, out] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const TIMES = [0, 160, 240, 320, 500, 780, 960, 1060, 1180, 1280, 1360, 1440, 1540, 1640, 1900];
const b = await chromium.launch();
const errors = [];
for (const mode of (process.env.MODES || 'normal,slow,blocked,reduced').split(',')) {
  const c = await b.newContext({ viewport: { width: Number(process.env.W || 390), height: Number(process.env.H || 844) }, reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference' });
  const p = await c.newPage();
  p.on('pageerror', (e) => errors.push(mode + ': ' + e.message));
  await p.addInitScript(() => {
    const was = Element.prototype.animate;
    Element.prototype.animate = function (...a) {
      const r = was.apply(this, a);
      if (!window.__first && this.closest('#opening')) {
        window.__first = r;
        r.ready.then(() => (window.__t0 = performance.timeOrigin + r.startTime));
      }
      return r;
    };
    window.__long = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(`${Math.round(e.startTime)}+${Math.round(e.duration)}`))).observe({ type: 'longtask', buffered: true });
    const seen = setInterval(() => {
      if (!window.__home && document.querySelector('.home')) window.__home = performance.now();
      if (document.querySelector('.home') && !document.getElementById('opening')) (window.__end = performance.now()), clearInterval(seen);
    }, 8);
  });
  const cdp = await c.newCDPSession(p);
  if (mode === 'slow') await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  const shots = [];
  cdp.on('Page.screencastFrame', (f) => {
    shots.push([f.metadata.timestamp * 1000, f.data]);
    void cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId });
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80 });
  await p.goto(url, { waitUntil: 'commit' });
  if (mode === 'blocked') {
    await p.waitForFunction(() => window.__t0, null, { polling: 4 });
    await p.evaluate(() => { const t = performance.now(); while (performance.now() - t < 2000); });
  }
  await p.waitForFunction(() => window.__end, null, { timeout: 20000 });
  await p.waitForTimeout(700);
  await cdp.send('Page.stopScreencast');
  const i = await p.evaluate(() => ({ t0: window.__t0 ?? performance.timeOrigin, o: performance.timeOrigin, home: Math.round(window.__home), end: Math.round(window.__end), long: window.__long.slice(0, 8).join(' '), left: document.getAnimations().filter((a) => !a.animationName).length }));
  const during = shots.filter(([t]) => t >= i.t0 && t <= i.t0 + 1700).map(([t]) => t);
  const gaps = during.slice(1).map((t, k) => [Math.round(t - during[k]), Math.round(during[k] - i.t0)]).sort((x, y) => y[0] - x[0]).slice(0, 4).map(([d, f]) => `${d} from ${f}`);
  console.log(mode, 'start', Math.round(i.t0 - i.o), 'home mounted', i.home, 'js long tasks', i.long, 'end', i.end, 'frames', during.length, 'longest gaps (ms, opening time)', gaps.join(', '), 'animations left', i.left);
  const pick = TIMES.map((t) => shots.filter(([x]) => x <= i.t0 + t + 8).pop() ?? shots[0]);
  const s = await b.newPage({ viewport: { width: 1280, height: 540 * 2 } });
  await s.setContent(`<body style="margin:0;background:#555;color:#fff;font:12px sans-serif;display:grid;grid-template-columns:repeat(8,1fr);gap:4px">${pick.map(([, d], k) => `<div>${TIMES[k]}<br><img style="width:100%" src="data:image/jpeg;base64,${d}"></div>`).join('')}`);
  await s.screenshot({ path: `${out}/${mode}.png`, clip: { x: 0, y: 0, width: 1280, height: 740 } });
  writeFileSync(`${out}/${mode}-last.jpg`, Buffer.from(shots.at(-1)[1], 'base64'));
  await c.close();
}
console.log('errors', errors);
await b.close();
