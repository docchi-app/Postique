// Renders the day-1 and setup variants of D-A's templates with D-A's own renderer, so the screens show the real designs
// with only honest values: what setup gave (name, logo, colour, number, photos) and nothing invented.
// Usage: node da-render.cjs <path to D-A templates/_renderer (from design/business-templates)>   -> da/gen/*.jpg (720 wide)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const R = path.resolve(process.argv[2]);
const out = path.join(__dirname, 'da', 'gen');
fs.mkdirSync(out, { recursive: true });

// Helpers that run in the page after D-A's draw(): change only values, never the layout.
const HELPERS = `
window.$c = () => document.getElementById('c');
window.leafs = (str) => [...$c().querySelectorAll('*')].filter((e) => e.textContent.includes(str) && ![...e.children].some((ch) => ch.textContent.includes(str)));
window.hideIncl = (str, up = 0) => leafs(str).forEach((e) => { for (let i = 0; i < up; i++) e = e.parentElement; e.style.visibility = 'hidden'; });
window.setText = (str, txt) => leafs(str).forEach((e) => { e.textContent = txt; });
window.hidePrice = () => [...$c().querySelectorAll('.pill')].filter((e) => e.textContent.includes('₹')).forEach((e) => (e.style.visibility = 'hidden'));
window.hidePhoto = (bg = 'rgba(246,241,233,.10)') => $c().querySelectorAll('.ph img').forEach((i) => { i.style.visibility = 'hidden'; i.parentElement.style.background = bg; });
window.hideRupees = () => [...$c().querySelectorAll('*')].filter((e) => !e.children.length && e.textContent.trim() === '₹').forEach((e) => (e.style.visibility = 'hidden'));
window.dashLogo = (col) => $c().querySelectorAll('svg').forEach((s) => { if (s.parentElement && s.parentElement.style.display === 'flex' && s.nextElementSibling && s.nextElementSibling.tagName === 'SPAN') {
  const w = s.getAttribute('width'); s.outerHTML = '<svg width="' + w + '" height="' + w + '" viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="' + col + '" stroke-width="5" stroke-dasharray="10 9"/></svg>'; } });
`;
const K0 = `
KITS.k0 = { ...KITS.k1, id: 'k0', name: 'Your shop', city: '', wa: 'Your number', handle: '',
  acc: 'oklch(0.48 0.012 60)', accLight: 'oklch(0.80 0.012 60)', ground: 'oklch(0.955 0.006 80)', mat: 'oklch(0.905 0.010 80)', deep: 'oklch(0.27 0.010 60)', deepMat: 'oklch(0.33 0.010 60)' };
COPY.k0 = JSON.parse(JSON.stringify(COPY.k1));
Object.assign(COPY.k0.newin, { label: 'New in', month: 'Your month', name: 'Your product', price: '0', unit: '' });
Object.assign(COPY.k0.reel, { name: 'Your product', price: '0', unit: '' });
Object.assign(COPY.k0.prices, { title: 'Price list', sub: 'Your prices', note: 'Your note', sections: [['Your list', [['Item', '0'], ['Item', '0'], ['Item', '0'], ['Item', '0'], ['Item', '0']]]] });
Object.assign(COPY.k0.offer, { title: 'Your offer', ends: 'Your dates', kicker: 'Your offer' });
Object.assign(COPY.k0.fest, { order: 'Your order line' });
Object.assign(COPY.k0.restock, { name: 'Your product', price: '0', unit: '', sub: 'Your words', word: 'BACK', ring: 'YOUR SHOP · YOUR CITY · ' });
PHOTOS.k0 = Object.fromEntries(Object.keys(PHOTOS.k1).map((t) => [t, [{ n: 'k0-blank' }]]));
`;
const day1 = (kit) => {
  const C = `COPY.${kit}`;
  const gen = kit === 'k3' ? 'इस हफ़्ते नया' : 'New this week';
  return [
    { tpl: 'newin', kit, out: `newin-${kit}-d1`, edit: `setText(${C}.newin.name, ${JSON.stringify(gen)}); hidePrice();` },
    { tpl: 'reel', kit, fmt: 'story', t: 0, beat: 0.6667, out: `reel-${kit}-d1`, edit: `setText(${C}.reel.name, ${JSON.stringify(gen)}); hidePrice();` },
    { tpl: 'prices', kit, out: `prices-${kit}-d1`, patch: `${C}.prices = { ...${C}.prices, sub: ${JSON.stringify(kit === 'k3' ? 'आपके दाम' : 'Your prices')}, note: '', sections: ${C}.prices.sections.map(([h, r]) => ['', r.map(() => ['', ''])]) };`, edit: `hideRupees();` },
    { tpl: 'offer', kit, out: `offer-${kit}-d1`, edit: `['big','off','title','ends','kicker'].forEach((f) => ${C}.offer[f] && hideIncl(${C}.offer[f]));` },
    { tpl: 'love', kit, slide: 0, out: `love-${kit}-d1`, edit: `['head','quote','who','count'].forEach((f) => hideIncl(${C}.love[f]));` },
    { tpl: 'fest', kit, look: kit === 'k2' ? 'paper' : 'deep', out: `fest-${kit}-d1`, edit: `hideIncl(${C}.fest.order);` },
  ];
};
const F = (o) => ({ tpl: 'fest', kit: 'k1', look: 'deep', ...o });
const JOBS = [
  ...day1('k1'), ...day1('k2'), ...day1('k3'),
  // setup preview: the Christmas post becomes theirs step by step (no order date: nothing invented)
  F({ out: 'setup-a', edit: `hidePhoto(); hideIncl(COPY.k1.fest.order); hideIncl(KITS.k1.wa, 1); dashLogo('rgba(246,241,233,.7)');` }),
  F({ out: 'setup-b', edit: `hidePhoto(); hideIncl(COPY.k1.fest.order); hideIncl(KITS.k1.wa, 1);` }),
  F({ out: 'setup-c', edit: `hidePhoto(); hideIncl(COPY.k1.fest.order);` }),
  // Today flow: the slot waits for today's photo / uses Tue's photo
  F({ out: 'fest-k1-empty', edit: `hidePhoto();` }),
  F({ out: 'fest-k1-tue', photos: `PHOTOS.k1.fest = [{ n: 'k1-cake2', fy: 58 }];` }),
  // no kit yet: D-A's layouts in a neutral kit with empty slots
  { tpl: 'newin', kit: 'k0', out: 'k0-newin', edit: `hidePrice(); dashLogo('rgba(27,23,20,.45)');` },
  { tpl: 'reel', kit: 'k0', fmt: 'story', t: 0, beat: 0.6667, out: 'k0-reel', edit: `hidePrice(); dashLogo('rgba(27,23,20,.45)');` },
  { tpl: 'prices', kit: 'k0', out: 'k0-prices', edit: `[...$c().querySelectorAll('*')].filter((e) => e.textContent.trim() === '₹0' && ![...e.children].some((ch) => ch.textContent.includes('₹0'))).forEach((e) => (e.textContent = '₹ —')); dashLogo('rgba(27,23,20,.45)');` },
  { tpl: 'offer', kit: 'k0', out: 'k0-offer', edit: `hideIncl(COPY.k0.offer.big); hideIncl(COPY.k0.offer.off); dashLogo('rgba(27,23,20,.45)');` },
  { tpl: 'fest', kit: 'k0', look: 'deep', out: 'k0-fest', edit: `dashLogo('rgba(246,241,233,.6)');` },
  { tpl: 'restock', kit: 'k0', out: 'k0-restock', edit: `hidePrice(); dashLogo('rgba(27,23,20,.45)');` },
];

(async () => {
  // the empty photo slot for the no-kit set: plain stone with a small picture glyph is drawn by the card frame, so a flat tone is enough
  const blank = path.join(R, 'photos', 'use', 'k0-blank.jpg');
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 720 / 1080 });
  p.on('pageerror', (e) => console.log('pageerror', e.message));
  if (!fs.existsSync(blank)) {
    await p.setContent('<div id="b" style="width:800px;height:800px;background:#ddd6cb"></div>');
    await (await p.$('#b')).screenshot({ path: blank, type: 'jpeg', quality: 90 });
  }
  await p.goto('file://' + path.join(R, 'render.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.evaluate(HELPERS + K0);
  for (const j of JOBS) {
    await p.evaluate(({ patch, photos }) => {
      window.__save = { COPY: JSON.parse(JSON.stringify(COPY)), PHOTOS: JSON.parse(JSON.stringify(PHOTOS)) };
      if (patch) eval(patch);
      if (photos) eval(photos);
    }, j);
    await p.evaluate((j) => window.draw(j), j);
    if (j.edit) await p.evaluate(j.edit);
    await p.evaluate(() => Promise.all([...document.querySelectorAll('#c img')].map((i) => i.decode().catch(() => {}))));
    await p.locator('#c').screenshot({ path: path.join(out, j.out + '.jpg'), type: 'jpeg', quality: 86 });
    await p.evaluate(() => { Object.assign(COPY, window.__save.COPY); Object.assign(PHOTOS, window.__save.PHOTOS); });
    console.log('ok', j.out);
  }
  await b.close();
})();
