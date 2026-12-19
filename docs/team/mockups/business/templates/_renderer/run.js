// node run.js jobs.json outdir [scale]
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const jobs = JSON.parse(fs.readFileSync(process.argv[2]));
  const out = process.argv[3]; fs.mkdirSync(out, { recursive: true });
  const REP = {};
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (/FIT|IMG|rror/.test(m.text())) console.log('  console:', m.text()); });
  p.on('pageerror', (e) => console.log('  pageerror:', e.message));
  await p.goto('file://' + path.resolve(__dirname, 'render.html'));
  await p.evaluate(() => document.fonts.ready);
  for (const j of jobs) {
    const { W, H, rep } = await p.evaluate((j) => window.draw(j), j);
    REP[j.out] = rep; if (!rep.pass) console.log('  RULES', j.out, JSON.stringify(rep));
    const f = path.join(out, j.out);
    await p.locator('#c').screenshot({ path: f, type: f.endsWith('.png') ? 'png' : 'jpeg', quality: f.endsWith('.png') ? undefined : 90 });
    console.log('ok', j.out);
  }
  if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify(REP, null, 1));
  await b.close();
})();
