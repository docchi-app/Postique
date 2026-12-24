#!/usr/bin/env node
/* R1 fix-3 self-check: every count x layout x frame x aspect (real engine + creator rules), geometry, draft round-trip, old-draft open. node qa/r1f3-layouts.mjs */
import './shell-on.mjs';
import { serve, openPage } from './creator-lib.mjs';
const srv = await serve(5198);
const { browser, page, errors } = await openPage();
await page.goto(srv.url + '/qa/r1f3-layouts.html');
await page.waitForFunction(() => window.r1f3, null, { timeout: 60000 });
let bad = 0;
const ok = (n, c, x = '') => (console.log((c ? 'ok   ' : 'FAIL ') + n + (x ? '  ' + x : '')), c || bad++);
const g = await page.evaluate(() => window.r1f3.geometry());
ok(`geometry: ${g.n} layout x aspect options, no slot ratio < 0.5, inside the margins`, !g.bad.length, g.bad.slice(0, 5).join('; '));
ok('defaults 1 hero, 2 sbs, 3 hero2 (feed) / rows (status), 4 grid', JSON.stringify(g.defaults) === JSON.stringify([['hero', 'hero'], ['sbs', 'sbs'], ['hero2', 'rows'], ['grid', 'grid']]));
const r = await page.evaluate(() => window.r1f3.run());
ok(`${r.drawn} posts drawn (count x layout x frame x aspect, full + short last page): floor, safe zone, text/photo/text overlap, canvas, tiny photos`, !r.fails.length, `${(r.ms / 1000).toFixed(0)} s, min text ${r.minPx} px`);
// grouped by kind of failure (digits stripped), one example each
const grp = new Map();
for (const f of r.fails) for (const m of f.fails) { const k = m.replace(/[\d.,]+/g, '#').slice(0, 60); const e = grp.get(k) ?? { n: 0, ex: f.where + ': ' + m }; e.n++; grp.set(k, e); }
for (const [k, e] of [...grp].sort((a, b) => b[1].n - a[1].n).slice(0, 25)) console.log(`   FAIL x${e.n}  ${e.ex}`);
// ---- drafts: layout per count round-trips; an old draft (no layout) opens at the defaults; Post <-> Status keeps picks, status-only ids fall back
const hp = await (await import('./creator-lib.mjs')).openPage();
await hp.page.goto(srv.url + '/qa/harness.html');
await hp.page.waitForFunction(() => window.qa);
const d = await hp.page.evaluate(async () => {
  const codec = await import('/src/drafts/codec.ts');
  const { variantOf } = await import('/src/creator/share/render.ts');
  const { pickLayout } = await import('/src/engine/doc/layouts.ts');
  const mk = (layout, per = 3, fmt = 'feed45', tpl = 'cr-newin') => JSON.stringify({ tpl, raw: [], text: {}, creator: { job: 'cr-newin', fmt, look: {}, perFrame: per, ...(layout ? { layout } : {}) } });
  const rt = async (json) => codec.decode(codec.encode(await codec.decode(json, 3, new Map()), () => 'x'), 3, new Map());
  const a = await rt(mk({ 1: 'full', 3: 'stagger', 4: 'herostrip' }));
  const old = await codec.decode(mk(undefined, 3), 2, new Map());
  const junk = await codec.decode(mk({ 3: 'nope', 9: 'x', 2: 42 }), 3, new Map());
  const st = variantOf(await codec.decode(mk({ 3: 'stagger', 4: 'grid' }, 4), 3, new Map()), 'status916');
  const st2 = variantOf(await codec.decode(mk({ 3: 'stagger' }, 3), 3, new Map()), 'status916');
  const back = variantOf(await codec.decode(mk({ 4: 'zigzag' }, 4, 'status916', 'cr-newin-status916'), 3, new Map()), 'feed45');
  return {
    kept: a.creator.layout, oldHas: 'layout' in old.creator, oldFeed3: pickLayout(old.creator.layout, 3, false), oldStatus3: pickLayout(old.creator.layout, 3, true), junk: junk.creator.layout ?? null,
    statusKeeps: st2?.creator.layout, statusPick3: pickLayout(st2?.creator.layout, 3, true), statusOnly: st?.creator.layout, backPick4: pickLayout(back?.creator.layout, 4, false), backTpl: back?.tpl.id,
  };
});
ok('draft round-trip keeps each count\'s own layout', JSON.stringify(d.kept) === JSON.stringify({ 1: 'full', 3: 'stagger', 4: 'herostrip' }), JSON.stringify(d.kept));
ok('old draft (no layout field) opens at the defaults: 3-up = hero2 on Post, rows on Status', !d.oldHas && d.oldFeed3 === 'hero2' && d.oldStatus3 === 'rows');
ok('junk layout values are dropped (unknown id/count/type)', d.junk === null || (!d.junk[9] && !d.junk[2]), JSON.stringify(d.junk));
ok('Post -> Status keeps the picks; stagger stays stagger', d.statusPick3 === 'stagger' && d.statusKeeps?.[3] === 'stagger');
ok('Status-only zigzag (4-up) falls back to grid on Post', d.backPick4 === 'grid', d.backTpl);
await hp.browser.close();
// ---- motion video: one real export per count (non-default layout, both aspects) + a frame scan for empty/black frames; layouts go through the same compileDoc path
const mp = await (await import('./creator-lib.mjs')).openPage();
await mp.page.goto(srv.url + '/qa/motion.html');
await mp.page.waitForFunction(() => window.qa);
await mp.page.evaluate(() => window.qa.init());
const MV = [[1, 'full'], [2, 'bigsmall'], [3, 'stagger'], [4, 'herostrip']];
const OV = [[1, 'side'], [2, 'bigsmall'], [3, 'stagger'], [4, 'offset']];
const OVF = [[1, 'side'], [2, 'bigsmall'], [3, 'stagger'], [4, 'grid']]; // 4-up offset is not offered on the Offer post (skip list)
// Offer (O1): the ticket's own choreography reads the layout's slot rects; one export per count on Post, Status and Reel
for (const [job, fmt, tpl, set] of [['cr-newin', 'feed45', 'cr-newin', MV], ['cr-newin', 'status916', 'cr-newin-status916', MV], ['cr-offer', 'feed45', 'cr-offer-feed45', OVF], ['cr-offer', 'status916', 'cr-offer', OV], ['cr-offer', 'reel916', 'cr-offer-reel916', OV]])
  for (const [per, lay0] of set) {
    const layout = fmt === 'reel916' && lay0 === 'offset' ? 'grid' : lay0; // offset is not offered on the Reel (the doc's skip list)
    const j = { job, fmt, tpl, n: fmt === 'reel916' ? per : per + 1, level: 'lively', kit: 'k1', per, layout };
    let e;
    for (let t = 0; t < 2; t++) {
      e = await mp.page.evaluate((x) => window.qa.encode(x), j).catch((er) => ({ err: String(er).slice(0, 120) }));
      if (!e.err) break;
      await mp.page.waitForFunction(() => window.qa).catch(() => 0);
    }
    const sc = e.err || fmt === 'reel916' ? null : // the Reel opens from black by design (the one-item classic scores the same), so it is scanned only for the export
       await mp.page.evaluate((x) => window.qa.scan(x), j);
    ok(`video ${tpl} ${per}-up ${layout}: exports (${e.err ?? e.clips.map((c) => c.bytes).length + ' clip(s), ' + e.clips.map((c) => c.seconds.toFixed(1) + 's').join('+')}), no empty/black frames`, !e.err && e.clips.every((c) => c.bytes > 20000) && (!sc || ((sc.minRatio === null || sc.minRatio >= 0.35) && sc.blackMax <= sc.blackBase)), e.err ?? (sc ? `min content ${sc.minRatio?.toFixed(2) ?? 'n/a (carousel)'}` : 'export only'),);
  }
await mp.browser.close();
await browser.close();
await srv.close();
if (errors.length) (console.log('PAGE ERRORS', errors.slice(0, 5)), bad++);
process.exit(bad ? 1 : 0);
