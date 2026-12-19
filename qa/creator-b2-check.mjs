#!/usr/bin/env node
/*
 * B2's own pre-flight of check.js's rules over every option combination of cr-offer and cr-prices (marks only: 26 px floor, safe zone, text on text, exactly one
 * loud thing). The full run (incl. text on photo and covered text, long names, Reel frames) is C's qa/creator-check.mjs; this one exists so B2 can
 * work before it lands and stays as a quick local check afterwards.   node qa/creator-b2-check.mjs [offer|prices]   (vite dev server on URL, MOCK photos)
 */
import { open, render, PHOTOS, WORDS, PRICELISTS } from './creator-b2-lib.mjs';
const which = process.argv[2];
const h = await open();
const SAFE = {
  feed45: { x0: 66, x1: 1014, y0: 56, y1: 1294 },
  status916: { x0: 66, x1: 1014, y0: 250, y1: 1670 },
  reel916: { x0: 66, x1: 1014, y0: 230, y1: 1482 },
};
function rules(marks, fmt, slideW) {
  const bad = [];
  const T = marks.filter((m) => m.kind === 'text');
  const S = SAFE[fmt];
  for (const m of T) {
    if (m.px < 25.9) bad.push(`floor ${m.px.toFixed(1)} "${m.text}"`);
    const x = fmt === 'feed45' ? m.x % slideW : m.x;
    if (x < S.x0 - 2 || x + m.w > S.x1 + 2 || m.y < S.y0 - 2 || m.y + m.h > S.y1 + 2) bad.push(`safe "${m.text}" [${x | 0},${m.y | 0},${(x + m.w) | 0},${(m.y + m.h) | 0}]`);
    if (fmt === 'reel916' && m.y + m.h > 730 && x + m.w > 906 + 2) bad.push(`reel-strip "${m.text}"`);
  }
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) {
    const a = T[i], b = T[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 3 && oy > 3) bad.push(`overlap "${a.text}" x "${b.text}"`);
  }
  const loud = marks.filter((m) => m.loud).length;
  if (loud !== 1) bad.push(`loud ${loud}`);
  return bad;
}
const KS = ['k1', 'k2', 'k3'];
const looks = (frames) => frames.flatMap((frame) => ['S', 'M', 'L'].flatMap((size) => [{ style: 'elegant', swatch: 'tint' }, { style: 'elegant', swatch: 'mid' }, { style: 'elegant', swatch: 'deep' }, { style: 'bold', swatch: 'tint' }].map((l) => ({ ...l, size, frame }))));
let n = 0, ok = 0;
const fails = [];
async function run(o, fmtForRules) {
  const r = await render(h, o);
  // a carousel draws its slides side by side in strip coordinates: each slide is checked on its own
  const slides = Math.max(1, Math.round(r.w / 1080));
  const bad = r.onPhoto.map((x) => `on-photo "${x}"`);
  for (let i = 0; i < slides; i++) bad.push(...rules(r.marks.filter((m) => Math.floor((m.x + m.w / 2) / 1080) === i), fmtForRules, 1080));
  n++;
  if (!bad.length) ok++;
  else fails.push({ tpl: o.tpl, kit: o.kit, look: o.look, t: o.t, bad });
}
if (!which || which === 'offer') {
  for (const kit of KS) for (const look of looks(['scallopc', 'circle', 'ticket', 'stamp'])) {
    for (const [fmt, tpl] of [['status916', 'cr-offer'], ['feed45', 'cr-offer-feed45']]) await run({ tpl, job: 'cr-offer', kit, fmt, look, photos: PHOTOS.offer[kit], text: WORDS.offer[kit], t: 99 }, fmt);
    // the Reels cut: still frames across the plan (settled, drop, a photo swap, end card in and out)
    for (const t of [0.3, 1.7, 2.1, 3.0, 8.05, 8.3, 8.9]) await run({ tpl: 'cr-offer-reel916', job: 'cr-offer', kit, fmt: 'reel916', look, photos: PHOTOS.offer[kit], text: WORDS.offer[kit], t }, 'reel916');
  }
}
if (!which || which === 'prices') {
  for (const kit of KS) for (const look of looks(['print', 'deckle', 'scallop'])) {
    for (const [fmt, tpl] of [['feed45', 'cr-prices'], ['status916', 'cr-prices-status916']]) {
      const pages = fmt === 'status916' ? [undefined, '2'] : [undefined];
      for (const page of pages) await run({ tpl, job: 'cr-prices', kit, fmt, look, photos: PHOTOS.prices[kit], priceLists: PRICELISTS[kit], text: page ? { page } : {}, t: 99 }, fmt);
    }
  }
}
// long names in every name slot (AC-C4: 35 EN "Eggless Dark Chocolate Truffle Cake", 41 HI): the shop name, the offer line, the first price row
const LONG = { en: 'Eggless Dark Chocolate Truffle Cake', hi: 'राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर' };
if (!which || which === 'offer') {
  for (const [kit, q] of [['k1', LONG.en], ['k3', LONG.hi]]) for (const frame of ['scallopc', 'circle', 'ticket', 'stamp']) for (const size of ['S', 'M', 'L']) {
    const look = { style: 'elegant', swatch: 'tint', size, frame };
    const text = { ...WORDS.offer[kit], title: kit === 'k3' ? q + ' पर' : 'on ' + q, ends: WORDS.offer[kit].ends };
    for (const [fmt, tpl, ts] of [['status916', 'cr-offer', [99]], ['feed45', 'cr-offer-feed45', [99]], ['reel916', 'cr-offer-reel916', [0.3, 2.1, 8.3]]]) for (const t of ts) await run({ tpl, job: 'cr-offer', kit, fmt, look, photos: PHOTOS.offer[kit], text, kitPatch: { name: q }, t }, fmt);
  }
}
if (!which || which === 'prices') {
  for (const [kit, q] of [['k1', LONG.en], ['k3', LONG.hi]]) for (const size of ['S', 'M', 'L']) {
    const lists = JSON.parse(JSON.stringify(PRICELISTS[kit]));
    lists[0].items[0].name = q;
    for (const [fmt, tpl] of [['feed45', 'cr-prices'], ['status916', 'cr-prices-status916']]) await run({ tpl, job: 'cr-prices', kit, fmt, look: { style: 'elegant', swatch: 'tint', size, frame: 'print' }, photos: PHOTOS.prices[kit], priceLists: lists, kitPatch: { name: q }, text: {}, t: 99 }, fmt);
  }
}
// a long list: 30 items under 3 headings (4:5 splits into text-only frames, Status into 8-row frames), every Status frame
if (!which || which === 'prices') {
  const items = [];
  for (const h of ['Cakes', 'Cookies', 'Loaves']) { items.push({ name: h, price: '' }); for (let i = 1; i <= 10; i++) items.push({ name: `${h} item number ${i}`, price: String(100 + i * 25) }); }
  for (const kit of ['k1', 'k3']) for (const size of ['S', 'M', 'L']) {
    const look = { style: 'elegant', swatch: 'tint', size, frame: 'print' };
    await run({ tpl: 'cr-prices', job: 'cr-prices', kit, fmt: 'feed45', look, photos: PHOTOS.prices[kit], priceLists: [{ id: 'l', title: 'Menu', items }], t: 99 }, 'feed45');
    for (const page of ['1', '2', '3', '4']) await run({ tpl: 'cr-prices-status916', job: 'cr-prices', kit, fmt: 'status916', look, photos: PHOTOS.prices[kit], priceLists: [{ id: 'l', title: 'Menu', items }], text: { page }, t: 99 }, 'status916');
  }
}
// day 1 (preview): no offer, no price list, with and without a photo: the prompt is the one loud thing and nothing collides
for (const kit of KS) {
  for (const photos of [PHOTOS.offer[kit], []]) {
    for (const size of ['S', 'M', 'L']) for (const [fmt, tpl] of [['status916', 'cr-offer'], ['feed45', 'cr-offer-feed45'], ['reel916', 'cr-offer-reel916']])
      await run({ tpl, job: 'cr-offer', kit, fmt, look: { style: 'elegant', swatch: 'tint', size, frame: 'scallopc' }, photos, text: {}, preview: true, t: 99 }, fmt);
  }
  for (const [fmt, tpl] of [['feed45', 'cr-prices'], ['status916', 'cr-prices-status916']]) await run({ tpl, job: 'cr-prices', kit, fmt, look: { style: 'elegant', swatch: 'tint', size: 'L', frame: 'print' }, photos: PHOTOS.prices[kit], priceLists: [], text: {}, preview: true, t: 99 }, fmt);
}
console.log(`${ok}/${n} combinations pass`);
const by = new Map();
for (const f of fails) for (const b of f.bad) { const k = `${f.tpl} t=${f.t ?? '-'} ${b.split(' ')[0]}`; by.set(k, (by.get(k) || 0) + 1); }
for (const [k, v] of [...by].sort()) console.log(String(v).padStart(4), k);
for (const f of fails.slice(0, 8)) console.log('FAIL', f.tpl, f.kit, JSON.stringify(f.look), f.t ?? '', f.bad.join('; ').slice(0, 300));
console.log('failing:', fails.length, '· page errors:', h.errors.length, h.errors.slice(0, 2).join(' | '));
await h.browser.close();
process.exit(fails.length || h.errors.length ? 1 : 0);
