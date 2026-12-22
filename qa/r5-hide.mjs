#!/usr/bin/env node
/* R5 S1 + S3: no arrow circle in anything shared; the chat cut and blur reach the exported file and the draft picture, and the cut follows its photo.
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
for (const r of res) console.log(r.pass ? 'PASS' : 'FAIL', r.name, r.note);
await browser.close();
await srv.close?.();
process.exit(res.every((r) => r.pass) ? 0 : 1);
