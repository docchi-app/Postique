#!/usr/bin/env node
/*
 * Creator R1 fix-2 blockers (Review DA B1..B3). Runs real modules in the harness page (vite dev server, or URL=...) and the real feed for B3.
 *   B1 share/export honour Per frame: New in, 5 items, Per frame 2 -> 3 files, none blank, and a 3-frame 9:16 clip
 *   B2 switching View and back keeps every item (photos + words)
 *   B3 a feed card opens with the kit's photos as items (up to 3)
 */
import './shell-on.mjs';
import { serve, openPage } from './creator-lib.mjs';
import { readFileSync } from 'node:fs';

const srv = await serve(5198);
const { browser, page, errors } = await openPage();
let fails = 0;
const ok = (name, cond, extra = '') => (console.log((cond ? 'ok   ' : 'FAIL ') + name + (extra ? '  ' + extra : '')), cond || fails++);
await page.goto(srv.url + '/qa/harness.html');
await page.waitForFunction(() => window.qa);

// ---- B1 + B2 on a 5-item New in draft
const r = await page.evaluate(async () => {
  const { createCreatorDraft } = await import('/src/creator/draft.ts');
  const { loadDraft, renderDraft, variantOf } = await import('/src/creator/share/render.ts');
  const { switchCreatorFmt } = await import('/src/creator/panels/format.ts');
  const { seqOfLength, seqSlots, seqFields } = await import('/src/engine/seq.ts');
  const { motionPlan } = await import('/src/engine/export.ts');
  const { creatorDraw } = await import('/src/creator/live.ts');
  const photo = async (i) => {
    const cv = document.createElement('canvas');
    cv.width = 900; cv.height = 1200;
    const g = cv.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 900, 1200);
    gr.addColorStop(0, `hsl(${i * 60},70%,55%)`); gr.addColorStop(1, `hsl(${i * 60 + 40},60%,25%)`);
    g.fillStyle = gr; g.fillRect(0, 0, 900, 1200);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(450, 600, 250, 0, 7); g.fill();
    return { blob: await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.9)), ow: 900, oh: 1200 };
  };
  const photos = []; for (let i = 0; i < 5; i++) photos.push(await photo(i));
  const id = await createCreatorDraft({ job: 'cr-newin', fmt: 'feed45', photos });
  let d = await loadDraft(id);
  // grow to 5 items with words + a photo each, Per frame 2
  const spec = d.tpl.seq;
  const seq = seqOfLength(spec, 5);
  const slots = seqSlots(d.tpl, seq);
  const { loadFile } = await import('/src/engine/photo.ts');
  const raw = []; for (let i = 0; i < slots; i++) raw.push(await loadFile(new File([photos[i % 5].blob], 'p' + i + '.jpg', { type: 'image/jpeg' }), 600));
  const text = { ...d.text };
  for (const f of seqFields(d.tpl, seq)) if (/name$/.test(f.key)) text[f.key] = 'Item ' + f.key;
  d = { ...d, seq, raw, crop: Array(slots).fill('auto'), text, creator: { ...d.creator, perFrame: 2 } };
  // B1
  const files = await renderDraft(d, 'feed45');
  const live = [];
  for (const f of files) {
    const bm = await createImageBitmap(f.blob);
    const c = new OffscreenCanvas(64, 64); const g = c.getContext('2d'); g.drawImage(bm, 0, 0, 64, 64);
    const px = g.getImageData(0, 0, 64, 64).data; const set = new Set();
    for (let i = 0; i < px.length; i += 16) set.add((px[i] >> 4) + ',' + (px[i + 1] >> 4) + ',' + (px[i + 2] >> 4));
    live.push({ size: f.blob.size, colours: set.size });
  }
  const dv = variantOf(d, 'status916');
  const plan = motionPlan({ template: dv.tpl, text: dv.text, accent: dv.accent, watermark: false, grid: dv.grid, type: dv.type, seq: dv.seq, creator: creatorDraw(dv), photos: [] });
  const dvf = variantOf(d, 'feed45');
  const plan45 = motionPlan({ template: dvf.tpl, text: dvf.text, accent: dvf.accent, watermark: false, grid: dvf.grid, type: dvf.type, seq: dvf.seq, creator: creatorDraw(dvf), photos: [] });
  // B2
  const key = (x) => JSON.stringify({ n: x.seq?.length, raw: x.raw.map((p) => !!p), text: Object.fromEntries(Object.entries(x.text).filter(([k, v]) => /^b\d+\./.test(k) && v)), per: x.creator.perFrame });
  const before = key(d);
  const st = switchCreatorFmt(d, 'status916');
  const mid = { n: st.seq?.length, raw: st.raw.filter(Boolean).length, tplPer: st.tpl.seq?.perPage, per: st.creator.perFrame, name4: st.text['b4.name'] };
  const back = switchCreatorFmt(st, 'feed45');
  return { files: live, clipFrames: plan.clips.map((c) => c.length), clipSecs: plan.seconds, pages45: plan45.clips.length, before, after: key(back), mid, perDoc: dv.tpl.seq.perPage };
});
ok('B1 Per frame 2 with 5 items shares 3 files (not 5)', r.files.length === 3, 'files=' + r.files.length);
ok('B1 every file has content (not blank)', r.files.every((f) => f.size > 8000 && f.colours > 12), JSON.stringify(r.files));
ok('B1 9:16 clip = ONE clip of 3 frames', r.clipFrames.length === 1 && r.clipFrames[0] === 3, JSON.stringify(r.clipFrames));
ok('B1 clip length is 3 frames x T(3)', r.clipSecs.length === 1 && r.clipSecs[0] > 0 && r.clipSecs[0] <= 24, JSON.stringify(r.clipSecs));
ok('B1 4:5 motion = 3 clips', r.pages45 === 3, 'clips=' + r.pages45);
ok('B1 variant carries Per frame 2', r.perDoc === 2, 'perPage=' + r.perDoc);
ok('B2 View switch keeps all 5 items, photos and words', r.mid.n === 5 && r.mid.raw === 5 && r.mid.name4 === 'Item b4.name', JSON.stringify(r.mid));
ok('B2 …and switching back restores the same draft', r.before === r.after, r.before === r.after ? '' : r.before + ' vs ' + r.after);
ok('B2 Per frame stays in step with the template', r.mid.tplPer === r.mid.per, JSON.stringify(r.mid));

// ---- B3: the real feed. Onboarding with 3 photos, then the New in card opens with 3 items.
const P = new URL('../public/samples/full/', import.meta.url).pathname;
const PHOTOS = ['cake-candles.dc1616.jpg', 'biryani.66f779.jpg', 'chaat.f3d2e7.jpg'].map((f) => ({ name: f, mimeType: 'image/jpeg', buffer: readFileSync(P + f) }));
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
await ctx.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { sessionStorage.setItem('s', '1'); localStorage.setItem('postique.dev.creator', '1'); } } catch {} });
const pg = await ctx.newPage();
pg.on('pageerror', (e) => errors.push(String(e)));
await pg.goto(srv.url);
await pg.waitForSelector('.cr-tile-c');
await pg.click('.cr-tile-c');
await pg.fill('.cr-field input', 'Gulmohar Bakes');
await pg.click('.cr-go');
const [fc] = await Promise.all([pg.waitForEvent('filechooser'), pg.click('.cr-add')]);
await fc.setFiles(PHOTOS);
await pg.waitForSelector('.cr-today');
await pg.waitForTimeout(1500);
const kcards = await pg.locator('.cr-grid .card, .cr-grid > *').count();
// open the first photo card that is not the price list (chips filter; New in is a "photos" job card)
const items = async (label) => {
  await pg.evaluate(() => { try { indexedDB.databases?.(); } catch {} });
  return pg.evaluate(async () => {
    const db = await import('/src/drafts/db.ts');
    const all = await db.listDrafts?.();
    return all ?? null;
  });
};
void kcards; void items;
const before = await pg.evaluate(async () => { const db = await import('/src/drafts/db.ts'); return (await db.listDrafts()).length; });
await pg.locator('.cr-grid .card').first().click();
await pg.waitForSelector('.v2-top', { timeout: 20000 });
await pg.waitForTimeout(1200);
// Opening writes nothing now (r1f3 F4): the first change makes the draft.
await pg.locator('.v2-tool', { hasText: 'Words' }).first().click();
await pg.waitForTimeout(500);
await pg.locator('.a-sheet input, .a-sheet textarea').first().fill('Fresh today');
await pg.waitForTimeout(1800);
const rec = await pg.evaluate(async () => {
  const db = await import('/src/drafts/db.ts');
  const all = await db.listDrafts();
  const last = all.sort((a, b) => (b.updated ?? 0) - (a.updated ?? 0))[0];
  const j = JSON.parse(last.json);
  return { n: all.length, job: j.creator?.job, seq: j.seq?.length ?? null, filled: (j.raw ?? []).filter(Boolean).length };
});
ok('B3 the first feed card opens a draft', rec.n === before + 1, JSON.stringify(rec));
ok('B3 …with the 3 kit photos as 3 items (not 1)', rec.seq === 3 && rec.filled === 3, JSON.stringify(rec));
await ctx.close();

ok('0 page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
await browser.close();
await srv.close();
console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
