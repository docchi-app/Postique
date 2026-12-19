// node render-boards.cjs -> ../00-board-*.png (@1x: boards are already large)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  fs.writeFileSync(path.join(__dirname, 'taps.js'), 'window.TAPS = ' + fs.readFileSync(path.join(__dirname, 'taps.json')) + ';');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 2400, height: 1200 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'boards.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => console.error('IMG ' + i.src)))));
  for (const id of await p.evaluate(() => window.BOARDS)) {
    await p.locator(`[id="${id}"]`).screenshot({ path: path.join(__dirname, '..', id + '.png') });
    console.log('ok', id);
  }
  await b.close();
})();
