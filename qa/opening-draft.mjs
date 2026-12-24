// Cold starts with and without a saved draft: does the slide land on the button, does the name ever come back, how long until Home can be used.
// node qa/opening-draft.mjs <url> [runs=6] [filter, e.g. "390 1x draft"]. Every start is a new browser on the same profile: a second page in one browser
// shares a process with the one before it, and at 4x that made one task of 5 s that no real start has.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import { seed, tmpProfile } from './drafts-lib.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const [url, runs = '6', only = ''] = process.argv.slice(2);
const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
let bad = 0;
for (const cpu of [1, 4])
  for (const [w, h] of [[390, 844], [360, 640]])
    for (const draft of [true, false]) {
      const name = `${w}x${h} ${cpu}x ${draft ? 'draft' : 'none'}`;
      if (!only.split(' ').every((k) => name.includes(k))) continue;
      const dir = tmpProfile('opening'), start = () => chromium.launchPersistentContext(dir, { viewport: { width: w, height: h }, serviceWorkers: 'block' });
      const c = await start(), first = c.pages()[0];
      await first.goto(url);
      await first.waitForSelector('.home');
      if (draft) await seed(first, [{ id: 'd1' }]);
      await first.waitForFunction(() => !document.getElementById('opening'), null, { timeout: 12000 });
      // The app keeps its own note of "no drafts"; a draft made in the editor sets it to 0, the seed goes past the app.
      if (draft) await first.evaluate(() => localStorage.setItem('pq.nodrafts.v1', '0'));
      await c.close();
      const out = [];
      for (let i = 0; i < Number(runs); i++) {
        const c = await start(), p = c.pages()[0], errors = [];
        p.on('pageerror', (e) => errors.push(e.message));
        if (cpu > 1) await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
        await p.addInitScript(() => {
          const r = (window.__r = { back: 0, faded: false });
          let folded = false;
          // Where the slide is sent, read from its movement: the browser plays it on while the page is blocked, and nothing here sees a frame then.
          const real = Element.prototype.animate;
          Element.prototype.animate = function (k, o) {
            if (this.parentElement?.className === 'op-tile' && !this.previousElementSibling)
              r.aim = parseFloat(this.closest('.op-c0').style.top) + Number(/translate\([^,]+,([-\d.]+)px/.exec(k.at(-1).transform)[1]);
            return real.call(this, k, o);
          };
          const tick = () => {
            const s = document.getElementById('opening'), now = performance.now();
            const one = s?.querySelector('.op-one'), btn = document.querySelector('.home .starts .st-photos');
            r.gap = Math.max(r.gap ?? 0, now - (r.last ?? now));
            r.last = now;
            if (one) {
              r.t0 ??= now;
              r.button ??= btn ? now : undefined;
              const o = Number(getComputedStyle(one).opacity);
              if (o < 0.01) folded = true;
              else if (folded) r.back++;
              if (s.style.opacity === '0') r.faded = true;
            }
            if (document.querySelector('.home [data-draft]')) r.row ??= now;
            if (!s && document.querySelector('.home .card canvas, .home .card img')) return void ((r.usable = now), setTimeout(() => (r.off = r.aim === undefined ? null : Math.round(Math.abs(r.aim - btn.getBoundingClientRect().top))), 400));
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        await p.goto(url, { waitUntil: 'commit' });
        await p.waitForFunction(() => window.__r.off !== undefined, null, { timeout: 20000 });
        const r = await p.evaluate(() => window.__r);
        r.ok = !r.back && !r.faded && r.off !== null && r.off < 2 && !!r.row === draft && !errors.length;
        if (!r.ok) bad++, console.log('  bad:', name, JSON.stringify({ ...r, errors }));
        out.push(r);
        await c.close();
      }
      const u = out.map((r) => Math.round(r.usable));
      console.log(`${name}: right ${out.filter((r) => r.ok).length}/${out.length}; usable median ${med(u)} (${Math.min(...u)}-${Math.max(...u)}); start to end ${med(out.map((r) => Math.round(r.usable - r.t0)))}; row at ${draft ? med(out.map((r) => Math.round(r.row ?? -1))) : '-'}; off ${out.map((r) => r.off)}; name back ${out.map((r) => r.back)}; faded ${out.filter((r) => r.faded).length}`);
      fs.rmSync(dir, { recursive: true, force: true });
    }
process.exit(bad ? 1 : 0);
