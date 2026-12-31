/*
 * The opening, played live on a built site: which way it ends, where the page stands still, and a strip of pictures.
 *   node qa/splash-film.mjs <url> [filter]                   one line per case (cold and warm, 390x844 and 384x832, 0 and 3 drafts, CPU 1x and 4x)
 *   APP=1 FONTS=<ms> SIZES=412x915 DRAFTS=12 CPU=4            the app's launch frame, a slow font host, other sizes and draft counts
 *   OUT=<dir> node qa/splash-film.mjs <url> film [name]      12-frame strips at 390x844 @2, warm, with and without drafts (never commit them on a code branch)
 */
import { seed } from './drafts-lib.mjs';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const [url, mode = ''] = process.argv.slice(2);
const b = await chromium.launch();

// Runs in the page before the app: watches the opening and every frame.
const watch = () => {
  const L = (window.__film = { frames: [], loaf: [] });
  let s, last = 0;
  const ms = () => Math.round(performance.now());
  const rect = () => {
    const r = document.querySelector('.home:not([hidden]) .starts .st-photos')?.getBoundingClientRect();
    const bar = document.querySelector('.tabs')?.getBoundingClientRect().top ?? innerHeight;
    return r ? [Math.round(r.top), Math.round(r.bottom), Math.round(bar)] : null;
  };
  const tick = (t) => {
    if (last) L.frames.push([last, t - last]);
    last = t;
    s ||= document.getElementById('opening');
    if (s) {
      const a = s.querySelector('.op-mk')?.getAnimations()[0];
      if (a?.startTime != null) L.t0 ??= Number(a.startTime);
      if (s.querySelector('.op-tile i') && !L.two) (L.two = ms()), (L.aimed = rect());
      if (s.style.opacity === '0' && !L.faded) (L.faded = ms()), (L.atFade = rect()), (L.rowAtFade = !!document.querySelector('.home [data-draft]'));
      if (!s.isConnected && !L.ended) (L.ended = ms()), (L.atEnd = rect()), (L.row = !!document.querySelector('.home [data-draft]'));
    }
    if (!L.homeAt && document.querySelector('.home')) L.homeAt = ms();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  addEventListener('click', () => (L.tapped = ms()), true);
  new PerformanceObserver((l) => l.getEntries().forEach((e) => L.loaf.push([e.startTime, e.duration]))).observe({ type: 'long-animation-frame', buffered: true });
};

async function open({ w, h, drafts, dpr = 1 }) {
  const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  // The shipped app, not the hidden features drafts-lib switches on for its own tests.
  await c.addInitScript(() => ['music', 'reels', 'hindi'].forEach((k) => localStorage.setItem('postique.dev.' + k, '0')));
  await c.addInitScript(watch);
  // APP=1: the Android app's launch frame (LaunchPlugin), so the opening starts when it says it is gone.
  if (process.env.APP) await c.addInitScript(() => (window.PQLaunch = { mode: () => 'play', dy: () => 12, painted: () => setTimeout(() => dispatchEvent(new Event('pq-launch-gone')), 150) }));
  // FONTS=<ms>: a slow font host.
  if (process.env.FONTS) await c.route(/fonts\.(googleapis|gstatic)\.com/, async (r) => (await new Promise((k) => setTimeout(k, +process.env.FONTS)), r.continue().catch(() => {})));
  const p = await c.newPage();
  await p.goto(url);
  await p.waitForSelector('.home');
  if (drafts) await seed(p, Array.from({ length: drafts }, (_, i) => ({ id: 'd' + i, tplId: 'w5-album' })));
  // A phone that has been used: the list of designs seen and the note about drafts are there.
  await p.evaluate((n) => (localStorage.setItem('pq.nodrafts.v1', n ? '0' : '1'), localStorage.getItem('pq.seen.v1') || localStorage.setItem('pq.seen.v1', '[]')), drafts);
  await p.waitForTimeout(1200);
  await p.goto('about:blank');
  const cdp = await c.newCDPSession(p);
  return { c, p, cdp };
}

async function start({ p, cdp }, { cold, cpu }) {
  await p.goto('about:blank');
  if (cold) await cdp.send('Network.clearBrowserCache');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  await p.goto(url, { waitUntil: 'commit' });
}

const gap = (frames, from, to) => Math.round(Math.max(0, ...frames.filter(([t, d]) => t + d > from && t < to).map(([, d]) => d)));

function verdict(L) {
  if (L.tapped) return 'skipped';
  if (!L.faded) return L.two && L.ended - L.t0 < 7000 ? 'FULL END' : 'no end';
  if (!L.two) return 'fade: no button' + (L.atFade ? ` (button ${L.atFade[0]}..${L.atFade[1]}, bar ${L.atFade[2]})` : ' (not mounted)');
  return `fade: button moved (${L.aimed?.[0]} -> ${L.atFade?.[0]})`;
}

if (mode !== 'film') {
  const cases = [];
  const list = (v, d) => (process.env[v] ? process.env[v].split(',') : d);
  for (const [w, h] of list('SIZES', ['390x844', '384x832']).map((v) => v.split('x').map(Number)))
    for (const drafts of list('DRAFTS', ['0', '3']).map(Number)) for (const cpu of list('CPU', ['1', '4']).map(Number)) cases.push({ w, h, drafts, cpu });
  for (const o of cases) {
    const x = await open({ ...o, dpr: +(process.env.DPR || 1) });
    for (const cold of [true, false]) {
      const name = `${cold ? 'cold' : 'warm'} ${o.w}x${o.h} drafts=${o.drafts} cpu=${o.cpu}x`;
      if (!name.includes(mode)) continue;
      await start(x, { cold, cpu: o.cpu });
      await x.p.waitForFunction(() => window.__film?.ended, null, { timeout: 30000 }).catch(() => {});
      await x.p.waitForTimeout(1200);
      const L = await x.p.evaluate(() => window.__film);
      const t0 = L.t0 ?? 0;
      console.log(`${name} | ${verdict(L)} | home +${Math.round(L.homeAt - t0)} end +${Math.round(L.ended - t0)}${o.drafts ? ' row=' + L.row : ''} | gap part1 ${gap(L.frames, t0, t0 + 800)} fold-end ${gap(L.frames, t0 + 800, L.ended)} after ${gap(L.frames, L.ended, L.ended + 1000)}`);
    }
    await x.c.close();
  }
} else {
  // Played live with the screencast on; 12 pictures from the fold to a moment after the end.
  const out = process.env.OUT || '.';
  const only = process.argv[4] ?? '';
  for (const drafts of [0, 3]) {
    for (const cpu of [1, 4]) {
      const name = `drafts${drafts}-cpu${cpu}`;
      if (!name.includes(only)) continue;
      const x = await open({ w: 390, h: 844, drafts, dpr: 2 });
      const shots = [];
      x.cdp.on('Page.screencastFrame', (e) => {
        shots.push([e.metadata.timestamp * 1000, e.data]);
        x.cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {});
      });
      await x.cdp.send('Page.startScreencast', { format: 'jpeg', quality: 70, maxWidth: 780, maxHeight: 1688 });
      await start(x, { cpu });
      await x.p.waitForFunction(() => window.__film?.ended, null, { timeout: 30000 }).catch(() => {});
      await x.p.waitForTimeout(1500);
      await x.cdp.send('Page.stopScreencast');
      const L = await x.p.evaluate(() => ({ ...window.__film, origin: performance.timeOrigin }));
      const rel = shots.map(([t, d]) => [t - L.origin - (L.t0 ?? 0), d]).filter(([t]) => t > -100);
      console.log(name, verdict(L), 'screen changes (ms from start):', rel.map(([t]) => Math.round(t)).filter((t) => t > 700 && t < 2200).join(' '));
      const want = [400, 1000, 1150, 1230, 1280, 1330, 1380, 1430, 1500, 1580, 1680, 2400];
      const pick = want.map((w) => rel.filter(([t]) => t <= w).at(-1) ?? rel[0]);
      const q = await b.newPage({ viewport: { width: 1570, height: 900 } });
      await q.setContent('<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;font:12px sans-serif;background:#888">' + pick.map(([t, d], i) => `<div>${want[i]} ms (shot at ${Math.round(t)})<br><img width=258 src="data:image/jpeg;base64,${d}"></div>`).join(''));
      await q.waitForTimeout(400);
      await q.screenshot({ path: `${out}/${name}.png`, fullPage: true });
      await q.close();
      await x.c.close();
    }
  }
}
await b.close();
