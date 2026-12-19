// node render.cjs [only-substring]  -> ../NN-name.png (@2x) + taps.json (tap centres per screen, CSS px)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const only = process.argv[2];
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: 2 });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('console', m.text()); });
  await p.goto('file://' + path.resolve(__dirname, 'screens.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => console.error('IMG ' + i.src)))));
  await p.waitForTimeout(500);
  const ids = await p.evaluate(() => window.SCREENS);
  const taps = fs.existsSync(path.join(__dirname, 'taps.json')) ? JSON.parse(fs.readFileSync(path.join(__dirname, 'taps.json'))) : {};
  for (const id of ids) {
    if (only && !id.includes(only)) continue;
    const el = p.locator(`[id="${id}"]`);
    await el.screenshot({ path: path.join(__dirname, '..', id + '.png') });
    taps[id] = await p.evaluate((id) => { const s = document.getElementById(id), r0 = s.getBoundingClientRect();
      return [...s.querySelectorAll('[data-tap]')].map((e) => { const r = e.getBoundingClientRect(); return { n: e.dataset.tap, x: Math.round(r.left - r0.left + r.width / 2), y: Math.round(r.top - r0.top + r.height / 2) }; }); }, id);
    console.log('ok', id);
  }
  fs.writeFileSync(path.join(__dirname, 'taps.json'), JSON.stringify(taps, null, 1));
  await b.close();
})();
