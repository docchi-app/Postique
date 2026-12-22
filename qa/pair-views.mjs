// Contact sheet of every before/after view with long Hindi words, whole pairs then a missing photo: node qa/pair-views.mjs out.jpg (run from the repo root)
import { openPage, serve } from './creator-lib.mjs';
import fs from 'fs';
const srv = await serve(5184); const { browser, page } = await openPage();
await page.addInitScript(() => localStorage.setItem('postique.dev.creator', '1'));
await page.goto(srv.url + '/'); await page.waitForSelector('.grid .card', { timeout: 60000 });
const imgs = ['before', 'after'].map((n) => fs.readFileSync(`qa/fixtures/ba/pair2-${n}.jpg`).toString('base64'));
const url = await page.evaluate(async (imgs) => {
  const { buildCreatorDraft } = await import('/src/creator/draft.ts'); const { renderFrame, STILL_TIME } = await import('/src/engine/render.ts');
  const { creatorDraw } = await import('/src/creator/live.ts'); const { kitStore } = await import('/src/creator/kitStore.ts'); const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
  const { pairLayoutsFor } = await import('/src/engine/doc/pairLayouts.ts'); const { setPerFrame } = await import('/src/creator/panels/model.ts'); const { addSlide } = await import('/src/ui/seqEdit.ts');
  const { neutralImg } = await import('/src/engine/neutral.ts');
  await kitStore.put({ ...NEUTRAL_KIT, name: 'मीरा पॉटरी स्टूडियो', lang: 'hi', priceLists: [] });
  const bl = imgs.map((s) => new Blob([Uint8Array.from(atob(s), (c) => c.charCodeAt(0))], { type: 'image/jpeg' }));
  const ph = bl.map((blob) => ({ blob, ow: 1200, oh: 1600 }));
  const sheet = Object.assign(document.createElement('canvas'), { width: 8 * 250, height: 320 + 450 + 320 + 450 }); const g = sheet.getContext('2d'); g.fillStyle = '#777'; g.fillRect(0, 0, 9999, 9999);
  const H = 'पुराने टूटे गमले से बिल्कुल नया, सिर्फ़ दो दिन में'; const N = 'हाथ से बना मिट्टी का बड़ा गमला'; const PR = '₹12,500 से शुरू';
  const show = (d, x, y, h, page = 0) => { const pages = d.seq ? 3 : 1; const c = Object.assign(document.createElement('canvas'), { width: 480 * (d.seq ? Math.ceil(d.seq.length / (d.creator.perFrame || 1)) + 1 : 1), height: h * 2 });
    renderFrame(c, { template: d.tpl, photos: d.raw, text: d.text, accent: d.accent, watermark: false, type: d.type, seq: d.seq, creator: creatorDraw(d) }, STILL_TIME); g.drawImage(c, 0, 0, 480, h * 2, x * 250 + 5, y + 5, 240, h); };
  const words = (d) => { const t = { ...d.text, head: H, before: 'पहले', after: 'बाद में' }; for (const id of d.seq ? d.seq.map((s) => s.id) : ['b1']) { t[id + '.name'] = N; t[id + '.price'] = PR; } return { ...d, text: t }; };
  let y = 0;
  for (const lone of [false, true]) for (const fmt of ['feed45', 'reel916']) {
    const h = fmt === 'feed45' ? 300 : 427; let x = 0;
    const d = words(await buildCreatorDraft({ job: 'cr-ba', fmt, photos: ph }));
    if (lone) d.raw = d.raw.map((r, i) => (i === 0 ? neutralImg(d.raw[1], true, '#B5506B') : r));
    for (const o of pairLayoutsFor(1)) show({ ...d, creator: { ...d.creator, layout: { 1: o.id } } }, x++, y, h);
    if (fmt === 'feed45') { let t = await buildCreatorDraft({ job: 'cr-ba', fmt, photos: [...ph, ...ph] }); while (t.seq.length < 2) t = addSlide(t, 'hi'); while (t.raw.length < 4) t.raw.push(null); t = words(setPerFrame({ ...t, raw: [d.raw[0], d.raw[1], d.raw[1], lone ? d.raw[0] : d.raw[0]] }, 2));
      for (const o of pairLayoutsFor(2)) show({ ...t, creator: { ...t.creator, layout: { 2: o.id } } }, x++, y, h); }
    y += h + 20;
  }
  return sheet.toDataURL('image/jpeg', 0.88);
}, imgs);
fs.writeFileSync(process.argv[2], Buffer.from(url.split(',')[1], 'base64'));
await browser.close(); await srv.close();
