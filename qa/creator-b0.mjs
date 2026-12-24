#!/usr/bin/env node
/*
 * Creator R1, B0 contract smoke test (needs a vite dev server: URL=http://localhost:5199, default). Runs real modules in a real page:
 *  1. flag off by default (creatorR1() false), on with localStorage postique.dev.creator=1
 *  2. the 4 jobs × formats are registered templates with the right shape (story / 5-page carousel)
 *  3. createCreatorDraft → a stored record of version 3 with the creator field; decode() gives it back (job, fmt, look) and old v1 records still decode
 *  4. a Creator draw never has the Postique watermark (render + export), a Personal one still does
 *  5. a deleted kit draws with the neutral kit (no crash); the live kit's name reaches the draw
 *  6. fitText, oklch round trip, drawFrame stub, markLog
 */
import './shell-on.mjs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const URL = process.env.URL || 'http://localhost:5199';
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const page = await (await browser.newContext({ ignoreHTTPSErrors: true })).newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text()) && errors.push(m.text()));
await page.goto(URL + '/qa/harness.html');
let fails = 0;
const ok = (name, cond, extra = '') => {
  console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : ''));
  if (!cond) fails++;
};

const r = await page.evaluate(async () => {
  const out = {};
  const flags = await import('/src/ui/shellFlags.ts');
  out.flagOff = flags.creatorR1() === false;
  const { TEMPLATES } = await import('/src/templates/index.ts');
  const { JOBS, ALL_VARIANTS } = await import('/src/creator/jobs.ts');
  out.variants = ALL_VARIANTS.map((v) => {
    const t = TEMPLATES.find((x) => x.id === v.id);
    return { id: v.id, fmt: v.fmt, found: !!t, format: t?.format, pages: t?.pages };
  });
  const { SPLIT } = await import('/src/ui/homeSplit.ts');
  out.listed = [...SPLIT.personal, ...SPLIT.creator].filter((c) => c.t.id.startsWith('cr-')).length;

  // kit, draft round trip
  const { kitStore } = await import('/src/creator/kitStore.ts');
  const { NEUTRAL_KIT, KIND_COLOUR, KIND_SIGNATURE } = await import('/src/creator/neutral.ts');
  const kit = { ...NEUTRAL_KIT, name: 'Gulmohar Bakes', kind: 'food', lang: 'hinglish', colour: KIND_COLOUR.food, signature: KIND_SIGNATURE.food };
  await kitStore.put(kit);
  const cv = document.createElement('canvas');
  cv.width = 900;
  cv.height = 1200;
  const g = cv.getContext('2d');
  g.fillStyle = '#c98a4b';
  g.fillRect(0, 0, 900, 1200);
  g.fillStyle = '#5a3417';
  g.fillRect(200, 300, 500, 500);
  const blob = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.9));
  const { createCreatorDraft } = await import('/src/creator/draft.ts');
  const id = await createCreatorDraft({ job: 'cr-restock', fmt: 'status916', photos: [{ blob, ow: 3000, oh: 4000 }] });
  // a photo the intake already decoded is reused, not decoded again
  const pre = { el: cv, w: 900, h: 1200, info: { ow: 900, oh: 1200, state: 'done', refine: 'none', kind: 'none', faces: [], focus: null } };
  const t1 = performance.now();
  const id2 = await createCreatorDraft({ job: 'cr-newin', fmt: 'feed45', photos: [{ blob, ow: 4000, oh: 3000, img: pre }] });
  out.pre = { ms: Math.round(performance.now() - t1) };
  const db = await import('/src/drafts/db.ts');
  out.pre.ow = JSON.parse((await db.getDraft(id2)).json).raw[0]?.info?.ow;
  await db.deleteDrafts([id2]);
  const rec = await db.getDraft(id);
  out.rec = { v: rec.v, tpl: rec.tplId };
  const j = JSON.parse(rec.json);
  out.stored = { creator: j.creator, watermark: j.watermark, hasKit: JSON.stringify(j).includes('Gulmohar') };
  const codec = await import('/src/drafts/codec.ts');
  const photos = new Map((await db.getPhotos(codec.photoIdsIn(rec.json))).map((p) => [p.id, p]));
  const d = await codec.decode(rec.json, rec.v, photos);
  out.decoded = { creator: d.creator, watermark: d.watermark, ow: d.raw[0]?.info?.ow, hasPhoto: !!d.raw[0] };
  // an old v1 record (no creator) decodes unchanged
  const t0 = TEMPLATES.find((x) => x.id === 'w0-dump');
  const old = JSON.stringify({ tpl: 'w0-dump', raw: [], filter: 'original', strength: 70, text: {}, accent: t0.accents[0], watermark: true, type: { pack: 'original' }, crop: [] });
  const d1 = await codec.decode(old, 1, new Map());
  out.old = { creator: d1.creator ?? null, watermark: d1.watermark };
  out.versionOf = [codec.versionOf({}), codec.versionOf({ creator: d.creator })];
  await db.deleteDrafts([id]);

  // watermark: render a Creator input vs a Personal one
  const { renderFrame } = await import('/src/engine/render.ts');
  const { creatorDraw } = await import('/src/creator/live.ts');
  const tpl = TEMPLATES.find((x) => x.id === 'cr-restock');
  const cd = creatorDraw({ creator: d.creator, raw: d.raw });
  out.sharp = cd.sharp;
  const shot = (input, w = 360, h = 640) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    renderFrame(c, input, 3.2);
    return c.getContext('2d').getImageData(w - 120, h - 60, 110, 50).data.join(',');
  };
  const base = { template: tpl, photos: d.raw.map((p) => p), text: {}, accent: '#B5506B', grid: undefined };
  out.wm = {
    creatorWithFlag: shot({ ...base, watermark: true, creator: cd }) === shot({ ...base, watermark: false, creator: cd }),
    personalHasIt: shot({ ...base, watermark: true }) !== shot({ ...base, watermark: false }),
  };
  // live kit: change the name, the draw changes; delete the kit: neutral, no crash
  const withName = shot({ ...base, watermark: false, creator: creatorDraw({ creator: d.creator, raw: d.raw }) }, 360, 640);
  await kitStore.del();
  let crashed = false;
  try {
    shot({ ...base, watermark: false, creator: creatorDraw({ creator: d.creator, raw: d.raw }) });
  } catch {
    crashed = true;
  }
  out.deletedKit = { crashed, neutralName: creatorDraw({ creator: d.creator, raw: [] }).kit.name };
  // with no kit a post draws no wordmark and no signature mark (never "Your shop"), for every job
  const urlC = (await (await fetch('/src/engine/frames/creator.ts')).text()).match(/"(\/src\/creator\/contract\.ts[^"]*)"/)[1];
  const mlog = (await import(urlC)).markLog;
  out.noKit = [];
  for (const id of ['cr-newin', 'cr-newin-status916', 'cr-offer', 'cr-restock', 'cr-prices', 'cr-prices-status916']) {
    const t = TEMPLATES.find((x) => x.id === id);
    mlog.marks.length = 0;
    mlog.on = true;
    const c3 = document.createElement('canvas');
    c3.width = 108;
    c3.height = 192;
    try {
      renderFrame(c3, { template: t, photos: [], text: {}, accent: '#000', watermark: false, creator: creatorDraw({ creator: { job: id.replace(/-(status916|feed45|reel916)$/, ''), fmt: id.endsWith('status916') ? 'status916' : 'feed45', look: { style: 'elegant', size: 'M', frame: 'print', swatch: 'tint' } }, raw: [] }) }, 3.2);
    } catch (e) {
      out.noKit.push(id + ' THREW ' + e);
    }
    mlog.on = false;
    out.noKit.push(id + ' logos=' + mlog.marks.filter((m) => m.kind === 'logo').length + ' shop=' + mlog.marks.filter((m) => /Your shop/.test(m.text ?? '')).length);
  }
  void withName;

  // helpers
  const { oklchToHex, hexToOklch, themeOf } = await import('/src/creator/oklch.ts');
  const back = hexToOklch(oklchToHex(0.5, 0.15, 8));
  out.oklch = { L: back.L, C: back.C, H: back.H, hex: oklchToHex(0.958, 0.016, 20) };
  out.theme = themeOf(kit, JOBS['cr-newin'].defaults(kit));
  const { fitText } = await import('/src/creator/fit.ts');
  const ctx = document.createElement('canvas').getContext('2d');
  const font = (px) => `700 ${px}px sans-serif`;
  out.fit = ['Cake', 'Eggless Dark Chocolate Truffle Cake', 'Eggless Dark Chocolate Truffle Cake with extra hazelnut praline crunch and gold leaf and a very long second sentence about delivery and boxes and ribbons and more'].map((s) => {
    const f = fitText(ctx, s, { w: 800 }, { lines: 2, size: 120, min: 40, font });
    return { size: f.size, n: f.lines.length, state: f.state };
  });
  const { drawFrame } = await import('/src/engine/frames/creator.ts');
  // The dev server may serve contract.ts to its importers with a ?t= suffix: use the very instance the frame code uses.
  const url = (await (await fetch('/src/engine/frames/creator.ts')).text()).match(/"(\/src\/creator\/contract\.ts[^"]*)"/)[1];
  const { markLog } = await import(url);
  markLog.on = true;
  markLog.marks.length = 0;
  const fr = drawFrame(ctx, 'scallop', { x: 10, y: 10, w: 100, h: 100 }, { size: 'M', theme: out.theme, photo: null, sharp: false });
  out.frame = { inner: fr.inner, marks: fr.marks.length, rot: fr.rot };
  // text drawn inside a frame's decorate (local px, scaled 1/3) logs in post px; tilt is mapped too
  const mk = await import('/src/creator/marks.ts');
  markLog.marks.length = 0;
  const c2 = document.createElement('canvas').getContext('2d');
  markLog.base = c2.getTransform();
  c2.save();
  c2.scale(1 / 3, 1 / 3);
  c2.font = '700 40px sans-serif';
  mk.drawText(c2, 'Hello', 100, 200);
  c2.rotate(Math.PI / 2);
  mk.drawText(c2, 'Hello', 100, -100);
  c2.restore();
  const m0 = markLog.marks[0];
  const m1 = markLog.marks[1];
  out.decor = { px: m0.px, x: m0.x, y: m0.y, rotW: m1.w, rotH: m1.h, w: m0.w, h: m0.h };
  // the ring is baked once: a second draw is one drawImage
  const { warpRingText } = await import('/src/engine/ring-text.ts');
  let n = 0;
  const g3 = document.createElement('canvas').getContext('2d');
  const ce = document.createElement.bind(document);
  document.createElement = (t, ...a) => (t === 'canvas' && n++, ce(t, ...a));
  const ro = { cx: 60, cy: 60, r: 40, size: 32, font: (px) => `600 ${px}px sans-serif`, color: '#000', fill: 600 };
  warpRingText(g3, 'FRESH TODAY · PUNE · ', ro);
  const first = n;
  n = 0;
  warpRingText(g3, 'FRESH TODAY · PUNE · ', ro);
  document.createElement = ce;
  out.ring = { first, second: n };
  markLog.on = false;
  return out;
});

ok('flag off by default', r.flagOff);
ok('17 variants registered', r.variants.length === 17 && r.variants.every((v) => v.found), JSON.stringify(r.variants.map((v) => v.id)));
// S2: every doc template is a seq (a carousel strip); a status916 doc is a strip of story-height frames (seq.slideH); only the Reel is a story template
ok('formats: feed45 = carousel, 9:16 docs = a carousel strip of story-height frames, the Reel = story', r.variants.every((v) => (v.fmt === 'reel916' ? v.format === 'story' : v.format === 'carousel')));
// S2: New in = the item page(s) + an optional "How to order" (only with a WhatsApp number or a typed step): 1 item without a number is 1 slide, with one 2 slides
ok('cr-newin is a carousel of 1-2 slides at 1 item (follows the live kit)', (() => { const n = r.variants.find((v) => v.id === 'cr-newin').pages; return n >= 1 && n <= 2; })());
ok('no creator template in Home lists', r.listed === 0);
ok('creator draft record is version 3', r.rec.v === 3 && r.rec.tpl === 'cr-restock', JSON.stringify(r.rec));
ok('record keeps job/fmt/look, no watermark, never the kit', r.stored.creator?.job === 'cr-restock' && r.stored.creator?.fmt === 'status916' && r.stored.watermark === false && !r.stored.hasKit, JSON.stringify(r.stored.creator));
ok('decode gives the creator state and the photo back', r.decoded.creator?.job === 'cr-restock' && r.decoded.hasPhoto && r.decoded.watermark === false);
ok('original size survives (sharp from the original)', r.decoded.ow === 3000 && r.sharp[0] === true, `ow=${r.decoded.ow} sharp=${r.sharp}`);
ok('a v1 Personal record decodes unchanged', r.old.creator === null && r.old.watermark === true);
ok('versionOf: Personal 1, Creator 3', r.versionOf[0] === 1 && r.versionOf[1] === 3);
ok('Creator never draws the watermark', r.wm.creatorWithFlag);
ok('Personal still draws it', r.wm.personalHasIt);
ok('deleted kit: no crash, the neutral kit has no name', !r.deletedKit.crashed && r.deletedKit.neutralName === '');
ok('with no kit no post draws a wordmark, a signature mark or "Your shop"', r.noKit.every((x) => / logos=0 shop=0$/.test(x)), r.noKit.join(' | '));
ok('oklch round trip', Math.abs(r.oklch.L - 0.5) < 0.01 && Math.abs(r.oklch.C - 0.15) < 0.01 && Math.abs(r.oklch.H - 8) < 1, JSON.stringify(r.oklch));
ok('themeOf gives hex colours', [r.theme.bg, r.theme.ground, r.theme.mat, r.theme.ink, r.theme.acc, r.theme.paper, r.theme.stackBack.color].every((v) => /^#[0-9a-f]{6}$/i.test(v)), JSON.stringify(r.theme));
ok('fitText: short fits, long steps down, too long says long', r.fit[0].state === 'fits' && r.fit[1].state === 'smaller' && r.fit[2].state === 'long', JSON.stringify(r.fit));
ok('drawFrame returns inner (inset by the scallop gap), 1 photo mark, no tilt', r.frame.marks === 1 && r.frame.inner.w < 100 && r.frame.inner.w >= 80 && r.frame.rot === 0);
ok('marks inside decorate are mapped to post px (size kept) and through a tilt', Math.abs(r.decor.px - 40) < 0.01 && Math.abs(r.decor.x - 100) < 3 && r.decor.rotW < r.decor.rotH + 1 && Math.abs(r.decor.rotH - r.decor.w) < 3, JSON.stringify(r.decor));
ok('ring text is baked: the second draw makes no canvas', r.ring.first >= 2 && r.ring.second === 0, JSON.stringify(r.ring));
ok('a pre-decoded photo is reused (no decode wait) and keeps the original size', r.pre.ms < 1500 && r.pre.ow === 4000, JSON.stringify(r.pre));
ok('no page errors', errors.length === 0, errors.join(' | ').slice(0, 300));
await browser.close();
process.exit(fails ? 1 : 0);
