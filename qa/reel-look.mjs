// node qa/reel-look.mjs URL OUT [sheet ...] : the Product reel on real sample photos, one sheet per theme
import './shell-on.mjs';
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire('/')('playwright');
const [url, out, ...only] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const FILES = Object.fromEntries(fs.readdirSync('public/samples/full').filter((f) => f.endsWith('.jpg')).map((f) => [f.split('.')[0], `/samples/full/${f}`]));
const five = ['dupatta-turned', 'diya-diwali', 'bangles-hands', 'cake-after', 'kulhad-chai']; const P = (n) => five.slice(0, n); const W3 = { w1: 'Eggless', w2: 'Fresh daily', w3: 'Free delivery' };
const pages = ['p0', 'p1', 'p2', 'end']; const look = (l) => ({ look: l });
const S = {
  ends: [2, 3, 4, 5].flatMap((n) => [{ t: `${n} products S`, ph: P(n), ...look({ size: 'S' }), fs: ['end'] }, { t: `${n} M`, ph: P(n), fs: ['end'] }, { t: `${n} L`, ph: P(n), ...look({ size: 'L' }), fs: ['end'] }]),
  ends2: [...[2, 3, 5].map((n) => ({ t: `${n} landscape`, ph: ['goa-beach-wide', 'thali', 'market-spice', 'biryani', 'mithai'].slice(0, n), fs: ['end'] })), ...[2, 3, 5].map((n) => ({ t: `${n} long names`, ph: P(n), names: 'long', fs: ['end'] })), ...[2, 3, 5].map((n) => ({ t: `${n} Hindi`, ph: P(n), names: 'hi', kit: 'k3', fs: ['end'] })), ...[2, 3, 5].map((n) => ({ t: `${n} centred, no WhatsApp`, ph: P(n), wa: false, type: { align: 'centre' }, fs: ['end'] }))],
  pages: ['S', 'M', 'L'].map((s) => ({ t: 'size ' + s, ph: P(5), ...look({ size: s }), fs: ['p0', 'p1', 'p2', 'p3', 'p4'] })),
  words: [{ t: 'benefit words', ph: P(3), text: W3, fs: pages }, { t: 'words, centred', ph: P(3), text: W3, type: { align: 'centre' }, fs: pages }, { t: 'words, no WhatsApp, S', ph: P(3), text: W3, wa: false, ...look({ size: 'S' }), fs: pages }],
  bleed: [{ t: 'Full bleed', ph: P(3), ...look({ frame: 'bleed' }), fs: pages }, { t: 'Full bleed + words', ph: ['goa-beach-wide', 'dupatta-turned', 'thali'], text: W3, ...look({ frame: 'bleed' }), fs: pages }, { t: 'Full bleed centred, long', ph: P(3), names: 'long', type: { align: 'centre' }, ...look({ frame: 'bleed' }), fs: pages }],
  names: [{ t: 'long names', ph: P(3), names: 'long', fs: pages }, { t: 'Hindi + words', ph: P(3), names: 'hi', kit: 'k3', text: { w1: 'ताज़ा', w2: 'हाथ से बना' }, fs: pages }, { t: 'short names L', ph: P(3), names: 'short', ...look({ size: 'L' }), fs: pages }],
  one: [{ t: '1 product, song', ph: P(1), fs: ['p0', 'p2', 'end', 'still'] }, { t: '1 product, no song, words', ph: ['thali'], song: false, text: W3, fs: ['p0', 'p1', 'end', 'still'] }, { t: '5, few beats', ph: P(5), beats: 4, fs: ['p0', 'p2', 'p4', 'end'] }, { t: '5, no song', ph: P(5), song: false, fs: ['p0', 'p2', 'p4', 'end'] }],
  frames: ['scallop', 'stack', 'cameo', 'deckle', 'circle'].map((f) => ({ t: f, ph: P(3), ...look({ frame: f }), fs: ['p0', 'p1', 'end', 'still'] })),
  status: [{ t: 'status', ph: P(3), fmt: 'status916', fs: [20, 60, 100, 'still'] }, { t: 'status words S', ph: P(3), fmt: 'status916', text: W3, ...look({ size: 'S' }), fs: [20, 60, 100, 'still'] }, { t: 'status bleed hi', ph: P(3), fmt: 'status916', names: 'hi', kit: 'k3', ...look({ frame: 'bleed' }), fs: [20, 60, 100, 'still'] }],
};
const b = await chromium.launch(); const names = Object.keys(S).filter((k) => !only.length || only.includes(k)); let errs = 0;
await Promise.all(names.map(async (k) => {
  const p = await b.newPage({ viewport: { width: 1200, height: 900 } }); p.on('pageerror', (e) => { errs++; console.log('ERR', k, String(e).slice(0, 300)); });
  await p.addInitScript((f) => { window.FILES = f; }, FILES); await p.goto(url + '/qa/reel-look.html'); await p.waitForFunction(() => window.run, null, { timeout: 60000 }); await p.evaluate(() => window.ready);
  const rows = S[k];
  const info = await p.evaluate((r) => window.run(r), rows); if (process.env.PLAN) console.log(k, JSON.stringify(info));
  if (k.startsWith('ends')) await p.evaluate((n) => { const o = document.getElementById('o'); const H = o.height / n, W = o.width, C = 6, c = document.createElement('canvas'); c.width = W * C; c.height = H * Math.ceil(n / C); const g = c.getContext('2d'); for (let i = 0; i < n; i++) g.drawImage(o, 0, i * H, W, H, (i % C) * W, Math.floor(i / C) * H, W, H); o.width = c.width; o.height = c.height; o.getContext('2d').drawImage(c, 0, 0); }, rows.length);
  await p.locator('#o').screenshot({ path: `${out}/${k}.png` }); await p.close();
}));
console.log('sheets', names.length, 'errors', errs); await b.close(); process.exit(errs ? 1 : 0);
