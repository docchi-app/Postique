// Late fonts: the list loader never covers a card's ready-made picture, and still comes where no card has one. URL=<built site> [FONTS=3000] node qa/smooth-review/late-fonts.mjs
import { chromium } from './lib.mjs';
const { URL: U = 'http://localhost:4173/', FONTS = 3000 } = process.env;
let bad = 0;
for (const lang of ['en', 'hi']) {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), p = await ctx.newPage(), c = await ctx.newCDPSession(p);
  let held = 0;
  await ctx.route((u) => /\.(woff2?|ttf|otf)(\?|$)/.test(u.href) || /fonts\.googleapis/.test(u.host), async (r) => { held++; await new Promise((x) => setTimeout(x, +FONTS)); await r.continue().catch(() => {}); });
  // Seen on every frame: was the loader up, and did it hide a card whose picture had already been on screen.
  await p.addInitScript((lang) => {
    localStorage.setItem('postique.homeSide', 'personal'); localStorage.setItem('postique.lang', lang);
    localStorage.setItem('postique.dev.hindi', '1'); // Hindi is paused (ui/shellFlags.ts); its cards have no ready-made picture
    const s = (window.seen = { pictured: 0, loader: 0, covered: 0 });
    const tick = () => {
      const g = document.querySelector('.grid');
      if (g) {
        const n = [...g.querySelectorAll('img.poster')].filter((i) => i.complete && i.naturalWidth).length;
        s.pictured = Math.max(s.pictured, n);
        if (g.classList.contains('bl-wait')) { s.loader++; if (n) s.covered++; }
      }
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, lang);
  await c.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await p.goto(U, { waitUntil: 'commit' });
  await p.waitForTimeout(+FONTS + 5000);
  const s = await p.evaluate(() => ({ ...window.seen, left: !!document.querySelector('.grid.bl-wait'), cards: document.querySelectorAll('.grid>.card').length }));
  // en: pictures, so no loader. hi: no pictures, so the loader comes and then leaves.
  const ok = held > 0 && s.cards > 0 && !s.left && (lang === 'en' ? s.pictured > 0 && !s.loader : s.pictured === 0 && s.loader > 0);
  if (!ok) bad++;
  console.log(ok ? 'ok  ' : 'FAIL', lang, `cards ${s.cards}, with a picture ${s.pictured}, frames with the loader ${s.loader} (over pictures ${s.covered}), loader left up ${s.left}, fonts held ${held}`);
  await b.close();
}
process.exit(bad ? 1 : 0);
