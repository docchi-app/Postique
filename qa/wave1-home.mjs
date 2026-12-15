#!/usr/bin/env node
/*
 * Static mockup of Home with the Personal | Creator split (templates-v2 step 1/3, wave 1). Not wired into the app:
 * it rebuilds the Home markup with the app's own stylesheet (src/styles.css) and real thumbnails (slide 1 of each
 * carousel, the still frame of each story), adds a segmented control under the top bar, and screenshots it.
 *
 *   node qa/wave1-home.mjs OUTDIR        (dev server up; URL=http://localhost:5173)
 *
 * Writes home-fold.jpg (both tabs, first screen, side by side) and home-personal.jpg / home-creator.jpg (the whole
 * list). Wave-0 thumbnails come from the harness once feat/wave0 is merged, else from the approved wave-0 renders on
 * the design/wave0 branch. Each JPEG ≤300 kB.
 */
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2];
if (!out) throw new Error('usage: node qa/wave1-home.mjs OUTDIR');
mkdirSync(out, { recursive: true });
const url = process.env.URL || 'http://localhost:5173';

/*
 * The two lists. name: what it is (the count moves to the subline). sub: slides or photos, as a range where the
 * template has a variant or will get variable slides (features/variable-slides.md). best: the card's "best for" line.
 * Shared templates (P + C) appear on both sides.
 */
const W0 = { 'w0-dump': 'dump-1', 'w0-tips': 'tips-1', 'w0-wrapped': 'wrapped-1' };
const PERSONAL = [
  { id: 'w0-dump', name: 'Photo dump', sub: '3–10 slides', best: 'The week, the month, the trip' },
  { id: 'w1-trip', name: 'Trip', sub: '3–10 slides', best: 'Long weekends and holidays', isNew: true },
  { id: 'w1-birthday', name: 'Birthday', sub: '3–10 slides', best: 'Your birthday, or a friend’s', isNew: true },
  { id: 'w1-besties', name: 'Besties', sub: 'Strip + 1–3 slides', best: 'Nights out with your people', isNew: true },
  { id: 'w1-scrapbook', name: 'Scrapbook page', sub: '1 or 3 slides', best: 'One day worth keeping', isNew: true },
  { id: 'w1-festive', name: 'Festive card', sub: '1 or 3 slides', best: 'Lohri, Sankranti, Republic Day', isNew: true },
  { id: 'w0-wrapped', name: 'Year wrapped', sub: '5 slides', best: 'Your year, album style' },
  { id: 'monthrecap', name: 'Month recap', sub: '3 slides', best: 'Monthly recap' },
  { id: 'dump', name: 'Photo dump story', sub: 'Story · 3–4 photos', best: 'Photo dumps' },
  { id: 'flashcut', name: 'Flash-cut Reel', sub: 'Reel · 5 photos', best: 'High-energy Reels' },
  { id: 'booth', name: 'Photo booth strip', sub: 'Story · 4 photos', best: 'Selfies with your people' },
  { id: 'ticket', name: 'Trip ticket', sub: 'Story · 2 photos', best: 'Trip announcements' },
  { id: 'bestie', name: 'You & me', sub: 'Story · 2 photos', best: 'Best friend or couple posts' },
  { id: 'cover', name: 'Solo cover', sub: 'Story · 1 photo', best: 'Main-character moments' },
  { id: 'birthday', name: 'Birthday wish', sub: 'Story · 1 photo', best: 'Birthday wishes' },
  { id: 'split', name: 'Then / now', sub: 'Story · 2 photos', best: 'Then and now' },
  { id: 'puzzle', name: 'Profile puzzle', sub: '3, 6 or 9 posts', best: 'A big picture on your profile' },
  { id: 'dumpgrid', name: 'Photo dump grid', sub: '2 slides', best: 'Photo dumps' },
];
const CREATOR = [
  { id: 'w0-tips', name: 'Tips carousel', sub: '3–10 slides', best: 'Weekly tips that get saved' },
  { id: 'w1-beforeafter', name: 'Before / after', sub: '1–3 pairs', best: 'Makeovers, services, edits', isNew: true },
  { id: 'catalogue', name: 'Product carousel', sub: '3–10 slides', best: 'Selling with details' },
  { id: 'drop', name: 'Product drop story', sub: 'Story · 2 photos', best: 'Selling one product' },
  { id: 'countdown', name: 'Announcement', sub: 'Story · 1 photo', best: 'Big reveals' },
  { id: 'w1-festive', name: 'Festive card', sub: '1 or 3 slides', best: 'Greetings from your page', isNew: true },
  { id: 'dayinlife', name: 'Day in my life', sub: 'Story · 5 photos', best: 'A day at the studio' },
  { id: 'w0-wrapped', name: 'Year wrapped', sub: '5 slides', best: 'Your year, album style' },
  { id: 'puzzle', name: 'Profile puzzle', sub: '3, 6 or 9 posts', best: 'A big picture on your profile' },
];

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, ignoreHTTPSErrors: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.route('**/qa/samples/**', (r) => r.continue({ url: r.request().url().replace('/qa/samples/', '/samples/') }));
await page.goto(url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);
await page.evaluate(() => window.qa.init());
await page.evaluate(() => window.qa.loadSamples());

// Thumbnails: slide 1 of a carousel (360 × 450 at 2×) or the story's still frame (360 × 640 at 2×).
const ids = [...new Set([...PERSONAL, ...CREATOR].map((c) => c.id))];
const fmt = await page.evaluate(() =>
  Object.fromEntries([...window.qa.list(true).map((t) => [t.id, t.format]), ...window.qa.drafts().map((d) => [d.id, 'carousel'])]),
);
const thumbs = {};
for (const id of ids) {
  if (fmt[id]) {
    thumbs[id] = await page.evaluate(
      async ({ id, format }) => {
        const img = await new Promise((ok) => Object.assign(new Image(), { onload() { ok(this); }, src: window.qa.shot({ id, scale: 2 }) }));
        // A carousel's card shows slide 1; a story or a puzzle block shows whole.
        const sw = format === 'carousel' ? 720 : img.width;
        const sh = format === 'carousel' ? 900 : img.height;
        const c = document.createElement('canvas');
        c.width = 720;
        c.height = Math.round((sh * 720) / sw);
        c.getContext('2d').drawImage(img, 0, 0, sw, sh, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', 0.85);
      },
      { id, format: fmt[id] },
    );
  } else if (W0[id]) {
    const buf = execSync(`git show origin/design/wave0:docs/team/mockups/wave0/${W0[id]}.jpg`, { maxBuffer: 8e6 });
    thumbs[id] = 'data:image/jpeg;base64,' + buf.toString('base64');
  } else throw new Error('no thumbnail for ' + id);
}

// Build the Home markup with the app's stylesheet.
await page.evaluate(
  async ({ PERSONAL, CREATOR, thumbs }) => {
    await new Promise((ok) => {
      const l = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/src/styles.css', onload: ok, onerror: ok });
      document.head.append(l);
    });
    const extra = document.createElement('style');
    extra.textContent = `
      body { font-family: var(--font); color: var(--text); -webkit-font-smoothing: antialiased; }
      .seg { position: relative; display: grid; grid-template-columns: 1fr 1fr; margin: 4px 16px 20px; padding: 4px;
             background: var(--raised); border-radius: 999px; }
      .seg-pill { position: absolute; top: 4px; left: 4px; width: calc(50% - 4px); height: calc(100% - 8px);
                  border-radius: 999px; background: var(--text); }
      .seg.creator .seg-pill { transform: translateX(100%); }
      .seg button { position: relative; height: 40px; font-size: 15px; font-weight: 600; color: var(--muted); }
      .seg button.on { color: var(--bg); }
      .seg button small { font-weight: 500; opacity: .7; margin-left: 6px; font-size: 12px; }
      .card-frame img { display: block; width: 100%; border-radius: var(--radius); }
      .card-new { position: absolute; top: 10px; right: 10px; z-index: 1; font-size: 11px; font-weight: 700; padding: 5px 9px;
                  border-radius: 999px; background: var(--accent); color: var(--bg); }
      .tagline { font-size: 26px; }
    `;
    document.head.append(extra);
    const card = (c) => `
      <button class="card">
        <span class="card-frame">
          <img src="${thumbs[c.id]}" alt="">
          ${/slide|pair|Strip/.test(c.sub) ? '<span class="card-badge">⇆ Carousel</span>' : ''}
          ${c.isNew ? '<span class="card-new">New</span>' : ''}
        </span>
        <span class="card-meta">
          <span class="card-name">${c.name}</span>
          <span class="card-best">${c.best}</span>
          <span class="card-sub">${c.sub}</span>
        </span>
      </button>`;
    const home = (side, list) => `
      <div class="home" data-side="${side}">
        <header class="top">
          <div class="brand"><span class="logo">Postique</span><span class="dot"></span></div>
          <div class="lang"><span class="lang-pill"></span><button class="on">EN</button><button class="hi">हिं</button></div>
        </header>
        <div class="seg ${side}"><span class="seg-pill"></span>
          <button class="${side === 'personal' ? 'on' : ''}">Personal<small>${PERSONAL.length}</small></button>
          <button class="${side === 'creator' ? 'on' : ''}">Creator<small>${CREATOR.length}</small></button>
        </div>
        <p class="tagline">${side === 'personal' ? 'Pick a template. Add your photos. Post.' : 'Posts for your page: tips, drops, before / after.'}</p>
        <div class="grid">${list.map(card).join('')}</div>
      </div>`;
    window.__homes = { personal: home('personal', PERSONAL), creator: home('creator', CREATOR) };
    document.body.innerHTML = '';
  },
  { PERSONAL, CREATOR, thumbs },
);

async function shot(side, full) {
  await page.evaluate((side) => (document.body.innerHTML = window.__homes[side]), side);
  await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => (i.onload = r))))));
  await page.evaluate(() => document.fonts.ready);
  return page.screenshot({ fullPage: full, type: 'png' });
}

// Compose and compress in the page (canvas → JPEG under a size cap).
async function jpeg(pngs, gap, scale, kb) {
  return page.evaluate(
    async ({ pngs, gap, scale, kb }) => {
      const imgs = await Promise.all(pngs.map((b) => new Promise((ok) => Object.assign(new Image(), { onload() { ok(this); }, src: 'data:image/png;base64,' + b }))));
      const w = imgs.reduce((s, i) => s + i.width * scale, 0) + gap * (imgs.length + 1);
      const h = Math.max(...imgs.map((i) => i.height * scale)) + gap * 2;
      const c = document.createElement('canvas');
      c.width = Math.round(w);
      c.height = Math.round(h);
      const g = c.getContext('2d');
      g.fillStyle = '#26262a';
      g.fillRect(0, 0, c.width, c.height);
      let x = gap;
      for (const i of imgs) {
        g.drawImage(i, x, gap, i.width * scale, i.height * scale);
        x += i.width * scale + gap;
      }
      for (let q = 0.88; q > 0.3; q -= 0.04) {
        const d = c.toDataURL('image/jpeg', q);
        if ((d.length - 23) * 0.75 <= kb * 1024) return d;
      }
      return c.toDataURL('image/jpeg', 0.3);
    },
    { pngs: pngs.map((b) => b.toString('base64')), gap, scale, kb },
  );
}
const save = (name, d) => {
  const buf = Buffer.from(d.split(',')[1], 'base64');
  writeFileSync(`${out}/${name}`, buf);
  console.log(`${name} ${Math.round(buf.length / 1024)} kB`);
};

save('home-fold.jpg', await jpeg([await shot('personal', false), await shot('creator', false)], 32, 0.75, 295));
save('home-personal.jpg', await jpeg([await shot('personal', true)], 0, 0.8, 295));
save('home-creator.jpg', await jpeg([await shot('creator', true)], 0, 0.8, 295));
await browser.close();
