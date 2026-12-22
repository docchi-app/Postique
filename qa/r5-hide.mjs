#!/usr/bin/env node
/* R5 S1 + S3: no arrow circle in anything shared; the chat cut and blur reach the exported file and the draft picture, and the cut follows its photo
 * through reorder, remove + undo and Replace; the hint shows once. The circle is checked on every surface by real taps.
 *   node qa/r5-hide.mjs   (own vite server + Chromium; URL=… reuses one). Exit 1 on any failure. */
import { openPage, serve } from './creator-lib.mjs';

const srv = await serve(5197);
const { browser, page } = await openPage();
await page.addInitScript(() => localStorage.setItem('postique.dev.creator', '1'));
await page.goto(srv.url + '/');
await page.waitForSelector('.grid .card', { timeout: 120000 });
const res = await page.evaluate(async () => {
  const { kitStore } = await import('/src/creator/kitStore.ts');
  const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  const { buildCreatorDraft } = await import('/src/creator/draft.ts');
  const { renderDraft } = await import('/src/creator/share/render.ts');
  const { snapshot } = await import('/src/drafts/snap.ts');
  const { switchCreatorFmt } = await import('/src/creator/panels/format.ts');
  const { moveItem } = await import('/src/creator/panels/model.ts');
  const { encode, decode } = await import('/src/drafts/codec.ts');
  await kitStore.put({ ...NEUTRAL_KIT, name: 'Test Shop', priceLists: [] });
  const out = [];
  const ok = (name, pass, note = '') => out.push({ name, pass: !!pass, note });
  const photo = async (w, h, redShare, rest = '#0f0') => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d');
    g.fillStyle = rest; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f00'; if (redShare === 'bars') { for (let x = 0; x < w; x += 40) g.fillRect(x, 0, 20, h); } else g.fillRect(0, 0, w, Math.round(h * redShare));
    return { blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.95)), ow: w, oh: h };
  };
  const pixels = async (blob) => {
    const im = await createImageBitmap(blob);
    const c = Object.assign(document.createElement('canvas'), { width: im.width, height: im.height });
    const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    return { d: g.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height };
  };
  const red = async (blob) => { const { d } = await pixels(blob); let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i + 1] < 70 && d[i + 2] < 70) n++; return n; };
  const withCut = (d, k, cut) => ({ ...d, raw: d.raw.map((r, i) => (i === k ? { ...r, cut } : r)) });
  const save = async (d, fmt) => (await renderDraft(d, fmt))[0];

  for (const r of [1, 1.19, 1.5, 2.2]) {
    const d = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [await photo(1000, Math.round(1000 * r), 0.4)] });
    const auto = await red((await save(d, 'feed45')).blob);
    const cut = withCut(d, 0, 0.45);
    const after = await red((await save(cut, 'feed45')).blob);
    const thumb = await red(await snapshot(cut));
    ok(`cut at h/w ${r}: export and draft picture`, auto > 500 && after === 0 && thumb === 0, `red auto ${auto}, cut ${after}, thumb ${thumb}`);
    const sum = async (x) => (await pixels((await save(x, 'feed45')).blob)).d;
    const striped = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [await photo(1000, Math.round(1000 * r), 'bars')] });
    const a = await sum(striped);
    const b = await sum({ ...striped, creator: { ...striped.creator, show: { ...striped.creator.show, hideName: true } } });
    let diff = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) > 60) diff++;
    ok(`blur at h/w ${r} changes the export`, diff > 100, `${diff} px`);
  }

  let d = await buildCreatorDraft({ job: 'cr-love', fmt: 'feed45', photos: [await photo(1000, 1500, 0.4), await photo(1000, 1500, 0.4, '#00f')] });
  d = withCut(d, 0, 0.45);
  const first = d.raw[0].el;
  const holds = (x) => x.raw.find((r) => r && r.cut === 0.45)?.el;
  ok('cut follows reorder', holds(moveItem(d, 0, 1)) === first && moveItem(d, 0, 1).raw[1].cut === 0.45);
  const other = switchCreatorFmt(d, 'status916');
  ok('cut follows a format switch', holds(other) === first && holds(switchCreatorFmt(other, 'feed45')) === first);
  const files = new Map();
  const json = encode(d, (f) => { const id = 'p' + files.size; files.set(id, { id, draftId: 'x', blob: f, name: f.name, type: f.type, modified: f.lastModified }); return id; });
  const back = await decode(json, 1, files).catch((e) => String(e));
  ok('cut survives save and reopen', back.raw?.[0]?.cut === 0.45 && back.raw?.[1]?.cut === undefined, typeof back === 'string' ? back : '');

  const ba = await buildCreatorDraft({ job: 'cr-ba', fmt: 'feed45', photos: [await photo(1200, 1500, 0, '#0f0'), await photo(1200, 1500, 0, '#0f0')] });
  // the circle is the only Paper thing this wide: count pale pixels 12..24 px right of the line, at the pair's middle
  const pale = async (blob) => {
    const { d: p, w, h } = await pixels(blob);
    let best = 0;
    for (let y = Math.round(h * 0.2); y < h * 0.8; y += 4) {
      const at = (x) => { const i = (y * w + x) * 4; return p[i] > 200 && p[i + 1] > 200 && p[i + 2] > 180; };
      const m = Math.round(w / 2);
      if (at(m + Math.round(w * 0.017)) && at(m - Math.round(w * 0.017)) && !at(m + Math.round(w * 0.06))) best++;
    }
    return best;
  };
  for (const fmt of ['feed45']) {
    const n = await pale((await save(ba, fmt)).blob).catch((e) => String(e));
    ok(`no circle in the exported ${fmt} picture`, n === 0, String(n));
  }
  const n = await pale(await snapshot(ba));
  ok('no circle in the draft picture', n === 0, String(n));
  return out;
});
// ---- by real taps: every place the post is seen or shared, and the chat cut and hint
async function ui() {
  const out = [];
  const ok = (name, pass, note = '') => out.push({ name, pass: !!pass, note });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', ignoreHTTPSErrors: true });
  // count what pairSweep paints in any canvas: the 4 px divider (the sweep ran) and the 28 px knob (the "< >" circle)
  await ctx.addInitScript(() => {
    localStorage.setItem('postique.dev.creator', '1'); localStorage.setItem('postique.homeSide', 'creator');
    window.__k = { knob: 0, line: 0, offKnob: 0, offLine: 0 };
    // "off" = a canvas that is not the one on the editor's stage (that one is meant to have the circle)
    const off = (g) => !g.canvas.isConnected || !!g.canvas.closest('[role=dialog]');
    for (const P of [CanvasRenderingContext2D.prototype, OffscreenCanvasRenderingContext2D.prototype]) {
      const { arc, fillRect } = P;
      P.arc = function (x, y, r, a, b, c) { if (r === 28 && b - a > 6.2) { window.__k.knob++; if (off(this)) window.__k.offKnob++; } return arc.call(this, x, y, r, a, b, c); };
      P.fillRect = function (x, y, w, h) { if (w === 4 && h > 200) { window.__k.line++; if (off(this)) window.__k.offLine++; } return fillRect.call(this, x, y, w, h); };
    }
  });
  const p = await ctx.newPage();
  await p.goto(srv.url + '/');
  await p.waitForSelector('.grid .card', { timeout: 120000 });
  const tids = await p.evaluate(async () => {
    const { kitStore } = await import('/src/creator/kitStore.ts');
    const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
    const { templateFor } = await import('/src/creator/jobs.ts');
    await kitStore.put({ ...NEUTRAL_KIT, name: 'Test Shop', priceLists: [] });
    return { ba: templateFor('cr-ba', 'feed45'), love: templateFor('cr-love', 'feed45') };
  });
  const jpg = async (w, h, col) => ({ name: col.slice(1) + '.jpg', mimeType: 'image/jpeg', buffer: Buffer.from(await p.evaluate(async ([w, h, col]) => {
    const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, w, h);
    return c.toDataURL('image/jpeg').split(',')[1];
  }, [w, h, col]), 'base64') });
  const counts = () => p.evaluate(() => ({ ...window.__k }));
  const zero = () => p.evaluate(() => { window.__k = { knob: 0, line: 0, offKnob: 0, offLine: 0 }; });
  const clean = async (name, run) => {
    await zero();
    const note = await run().catch((e) => 'error: ' + String(e.message || e).split('\n')[0]);
    const k = await counts();
    ok(`no circle: ${name}`, k.line > 0 && k.knob === 0 && !String(note ?? '').startsWith('error'), `${JSON.stringify(k)} ${note ?? ''}`);
  };
  const home = async () => { await p.goto(srv.url + '/'); await p.waitForSelector('.cr-grid .card'); };
  const open = async (tid) => {
    await home();
    await p.locator(`.cr-grid .card[data-tid="${tid}"]`).tap();
    const ask = p.locator('.cr-askdraft button').first();
    await Promise.race([p.waitForSelector('.v2-top'), ask.waitFor()]);
    if (await ask.count()) await ask.tap();
    await p.waitForSelector('.v2-top');
    await p.waitForTimeout(1200);
  };
  const choose = async (target, files) => {
    const [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 8000 }), target.tap()]);
    await fc.setFiles(files);
    await p.waitForTimeout(1500);
  };
  const tool = async (label) => {
    const b = p.locator('.v2-tool', { hasText: label });
    if ((await b.getAttribute('aria-pressed')) !== 'true') await b.tap();
    await p.waitForTimeout(600);
  };
  const newestId = () => p.evaluate(async () => (await (await import('/src/drafts/db.ts')).listDrafts()).sort((a, b) => b.updated - a.updated)[0]?.id);

  // (a) Before / after
  await open(tids.ba);
  await tool('Items');
  await zero();
  await choose(p.locator('.ci-thumb:visible').nth(0), await jpg(1200, 1500, '#0f0'));
  if (await p.locator('.ci-thumb.empty:visible').count()) await choose(p.locator('.ci-thumb.empty:visible').first(), await jpg(1200, 1500, '#00f'));
  await p.waitForTimeout(2500);
  const ed = await counts();
  ok('circle is on the editor canvas', ed.knob > 0, JSON.stringify(ed));
  const id = await newestId();
  const render = (fmt, o) => p.evaluate(async ([id, fmt, o]) => {
    const { loadDraft, renderDraft } = await import('/src/creator/share/render.ts');
    const d = await loadDraft(id);
    const r = await renderDraft(d, fmt, o);
    return r.map((x) => `${x.blob.type} ${Math.round(x.blob.size / 1024)}kB`).join(', ');
  }, [id, fmt, o]);
  await home();
  await p.waitForTimeout(3000);
  await clean('exported Reel frames', () => render('reel916'));
  await clean('animated Post (clip)', () => render('feed45', { motion: true }));
  await clean('exported still Post', () => render('feed45'));
  await clean('cover (draft picture)', () => p.evaluate(async (id) => {
    const { loadDraft } = await import('/src/creator/share/render.ts');
    const { snapshot } = await import('/src/drafts/snap.ts');
    return `${(await snapshot(await loadDraft(id))).size} bytes`;
  }, id));
  await open(tids.ba);
  // A Creator post has no full-screen Preview: its button opens the Share sheet, whose small picture is drawn off the stage.
  await zero();
  await p.locator('.v2-preview').tap();
  await p.waitForSelector('[role=dialog]');
  await p.waitForTimeout(3000);
  const sh = await counts();
  if (process.env.OUT) await p.screenshot({ path: process.env.OUT + '/sheet.png' });
  ok('no circle: preview in the Share sheet', sh.offLine > 0 && sh.offKnob === 0, JSON.stringify(sh));
  await clean('Home card', async () => { await home(); await p.locator(`.cr-grid .card[data-tid="${tids.ba}"]`).scrollIntoViewIfNeeded(); await p.waitForTimeout(4000); });

  // (b) chat cut: remove + undo, then Replace
  await open(tids.love);
  await tool('Items');
  const reset = p.locator('.ci-cut .chip:visible');
  await choose(p.locator('.ci-thumb:visible').nth(0), await jpg(1000, 1000, '#0a0'));
  const hint = { count: () => p.evaluate(() => [...document.querySelectorAll('.ci-items [role=status]')].filter((e) => !e.closest('[inert]') && e.textContent.startsWith('Name bar still showing?')).length) };
  const first = await hint.count();
  await choose(p.locator('.ci-thumb.add:visible'), await jpg(1000, 1100, '#00a'));
  const second = await hint.count();
  await p.locator('.ci-thumb:visible').nth(0).tap(); await p.waitForTimeout(600);
  const again = await hint.count();
  await open(tids.love);
  await tool('Items');
  await p.locator('.ci-thumb:visible').nth(0).tap(); await p.waitForTimeout(600);
  const reopened = await hint.count();
  ok('hint shows once only', first === 1 && second === 0 && again === 0 && reopened === 0, `first ${first}, 2nd photo ${second}, back to 1st ${again}, reopened ${reopened}`);
  const cuts = () => p.evaluate(async () => {
    const d = (await (await import('/src/drafts/db.ts')).listDrafts()).sort((a, b) => b.updated - a.updated)[0];
    const { loadDraft } = await import('/src/creator/share/render.ts');
    return (await loadDraft(d.id)).raw.filter(Boolean).map((r) => r.cut ?? 'auto').join(',');
  });
  const settle = () => p.waitForTimeout(2000);
  await p.locator('.ci-cut [aria-label="Cut more"]:visible').tap(); await settle();
  const before = await cuts();
  await p.locator('.ci-rm:visible').tap(); await settle();
  const removed = await cuts();
  await p.locator('.ci-undo button:visible').tap(); await settle();
  const undone = await cuts();
  ok('cut survives remove + undo', before !== removed && undone === before && /\d/.test(before), `${before} | removed ${removed} | undo ${undone}`);
  await p.locator('.ci-thumb:visible').nth(0).tap(); await p.waitForTimeout(600);
  const had = await reset.isEnabled();
  await choose(p.locator('.ci-photo .chip:visible', { hasText: 'Replace' }), await jpg(1000, 1600, '#a00'));
  await settle();
  const after = await cuts();
  ok('replaced photo starts at the automatic cut', had && (await reset.isDisabled()) && after.split(',')[0] === 'auto', after);
  await ctx.close();
  return out;
}
res.push(...(await ui()));
for (const r of res) console.log(r.pass ? 'PASS' : 'FAIL', r.name, r.note);
await browser.close();
await srv.close?.();
process.exit(res.every((r) => r.pass) ? 0 : 1);
