// node reelcheck.js name1,name2 : runs the rule check (draw.js check()) on EVERY frame of the named Reels in reels-fix.json
// and writes ../qa/fixpass-reels-check.json (frames, passing frames, frames carrying the brand-deal label, failure kinds). Fix pass, D-A4.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
(async () => { const V = JSON.parse(fs.readFileSync('reels-fix.json')).filter((v) => process.argv[2].split(',').includes(v.name));
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, 'render.html')); await p.evaluate(() => document.fonts.ready); const out = {};
  for (const v of V) { const n = Math.round(v.dur * 30); let ok = 0, lab = 0; const F = {};
    for (let i = 0; i < n; i++) { const { rep } = await p.evaluate((j) => window.draw(j), { ...v.job, t: i / 30, fast: true });
      if (await p.evaluate(() => document.querySelectorAll('[data-disclosure]').length)) lab++;
      if (rep.pass) ok++; else { const k = JSON.stringify([rep.loud, rep.unsafe.map((s) => s.slice(0, 18)), rep.overlap, rep.onPhoto, rep.disc]); F[k] = (F[k] || 0) + 1; } }
    out[v.name] = { frames: n, pass: ok, labelFrames: lab, fails: F }; console.log(v.name, n, ok, 'label on', lab); }
  fs.writeFileSync(path.join(__dirname, '..', 'qa', 'fixpass-reels-check.json'), JSON.stringify(out, null, 1)); await b.close(); })();
