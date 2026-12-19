// node run.js jobs.json outdir [scale]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2]));
  const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (/FIT|IMG|rror/.test(m.text())) console.log('  console:', m.text()); });
  p.on('pageerror', (e) => console.log('  pageerror:', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'r/render.html'));
  await p.evaluate(() => document.fonts.ready);
  for (const j of jobs) {
    const { W, H } = await p.evaluate((j) => window.draw(j), j);
    const f = path.join(out, j.out);
    await p.locator('#c').screenshot({ path: f, type: f.endsWith('.png') ? 'png' : 'jpeg', quality: f.endsWith('.png') ? undefined : 90 });
    console.log('ok', j.out);
  }
  await b.close();
})();
