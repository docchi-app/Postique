// node check.js out.json : renders EVERY option combination (frame x size x colour/look x kit x format) without screenshots
// and records the rule check (26 px floor, safe zone, one loud thing; fix pass D-A4 adds text-on-text and text-on-photo
// collisions, fit failures and the brand-deal label rule). Frames that auto-fall back for a shop are hidden in the app, so they are skipped.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const SW = ['tint', 'mid', 'deep', 'BOLD'];
const FMT = { newin: [{ slide: 0 }, { status: true }], reel: [{ fmt: 'story', t: 0, beat: 0.6667 }, { fmt: 'story', t: 0, beat: 0.6667, target: 'reel' }],
  prices: [{}, { fmt: 'story' }], offer: [{}, { fmt: 'story' }, { fmt: 'story', target: 'reel' }], love: [{ slide: 0 }, { slide: 1 }, { slide: 2 }],
  restock: [{}, { fmt: 'story' }], ba: [{ slide: 0 }], fest: [{}, { status: true }] };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.resolve(__dirname, 'render.html')); await p.evaluate(() => document.fonts.ready);
  const OPTS = await p.evaluate(() => window.OPTS);
  const res = {}, fails = [];
  for (const tpl of Object.keys(OPTS)) {
    const O = OPTS[tpl]; let n = 0, ok = 0, minFs = 999, hidden = 0;
    for (const kit of tpl === 'ba' ? ['k3'] : ['k1', 'k2', 'k3']) for (const f of FMT[tpl]) for (const frame of O.frames) for (const size of O.sizes ? ['S', 'M', 'L'] : ['M']) for (const sw of SW) {
      const j = { tpl, kit, frame, size, fast: true, ...f, ...(sw === 'BOLD' ? { look: 'bold' } : { swatch: sw }) };
      let { rep } = await p.evaluate((j) => window.draw(j), j);
      // a frame that needs a sharp photo (bleed, garland) is greyed in the app on a soft photo; test it on a sharp stand-in photo instead
      if (rep.auto) { hidden++; j.photos = [{ n: 'k1-cake2', fy: 55, hr: 1 }, { n: 'k1-cake2', fy: 40, hr: 1 }, { n: 'k1-cake2', fy: 60, hr: 1 }]; rep = (await p.evaluate((j) => window.draw(j), j)).rep; }
      n++; if (rep.pass) ok++; else fails.push({ j, rep }); minFs = Math.min(minFs, rep.minFs);
    }
    res[tpl] = { combos: n, pass: ok, minFs, sharpStandIn: hidden }; console.log(tpl, n, ok, minFs, 'sharp stand-in', hidden);
  }
  fs.writeFileSync(process.argv[2], JSON.stringify({ res, fails }, null, 1)); await b.close();
})();
