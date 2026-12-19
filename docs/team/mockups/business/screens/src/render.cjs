// node render.cjs [scale] [outdir] [only-substring]: screenshots every .phone (and boards.html) to PNG.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const scale = +(process.argv[2] || 2);
const out = path.resolve(process.argv[3] || path.join(__dirname, '..'));
const only = process.argv[4] || '';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: scale });
  const errs = [];
  p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'screens.html'));
  await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => document.fonts.ready);
  await p.waitForFunction(() => [...document.images].every((i) => i.complete));
  await p.waitForTimeout(400);
  const ids = await p.$$eval('.phone', (els) => els.map((e) => e.id));
  const taps = {};
  for (const id of ids) {
    if (only && !id.includes(only)) continue;
    const el = await p.$('[id="' + id + '"]');
    taps[id] = await el.evaluate((ph) => {
      const r0 = ph.getBoundingClientRect();
      return [...ph.querySelectorAll('[data-tap]')].map((t) => { const r = t.getBoundingClientRect(); return { k: t.dataset.tap, x: r.left - r0.left + r.width / 2, y: r.top - r0.top + r.height / 2 }; });
    });
    await el.screenshot({ path: path.join(out, id + '.png') });
  }
  if (!only && scale === 2) fs.writeFileSync(path.join(__dirname, 'taps.json'), JSON.stringify(taps, null, 1));
  if (!only || only === 'board') {
    const tj = JSON.parse(fs.readFileSync(path.join(__dirname, 'taps.json'), 'utf8'));
    await p.goto('file://' + path.join(__dirname, 'boards.html'));
    await p.evaluate((t) => { window.TAPS = t; const s = document.createElement('script'); s.src = 'boards.js'; document.body.appendChild(s); }, tj);
    await p.waitForFunction(() => window.__ready);
    await p.evaluate(() => document.fonts.ready);
    await p.waitForFunction(() => [...document.images].every((i) => i.complete));
    for (const id of await p.$$eval('.phone', (els) => els.map((e) => e.id))) await (await p.$('[id="' + id + '"]')).screenshot({ path: path.join(out, id + '.png') });
  }
  console.log('shots', ids.length, 'errors', errs.length, errs.slice(0, 5).join(' | '));
  await b.close();
})();
