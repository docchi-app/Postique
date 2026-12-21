// node mock/build.mjs  (dev server on :5173). Writes PNGs into mock/.
import path from 'node:path';
import fs from 'node:fs';
process.env.URL ||= 'http://localhost:5173';
const Q = path.resolve(import.meta.dirname, '../qa');
const { boot } = await import(Q + '/music-common.mjs');
const { addPhotos, chromium } = await import(Q + '/drafts-lib.mjs');
const { oneFrames, manyFrames, COPY } = await import('./frames.mjs');
const OUT = import.meta.dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 1) Reel frames (1080x1920 -> 3 frames side by side per choice+lang) and a hook still for the editor preview
const br = await chromium.launch({ args: ['--no-sandbox'] });
const still = {};
for (const lang of ['en', 'hi']) for (const [k, fn] of [['one', oneFrames], ['many', manyFrames]]) {
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 0.4 });
  const bufs = [];
  for (const h of fn(lang)) { await pg.setContent(h, { waitUntil: 'networkidle' }); await pg.evaluate(() => document.fonts.ready); await sleep(300); bufs.push((await pg.screenshot()).toString('base64')); }
  const sh = await br.newPage({ viewport: { width: 3 * 432 + 4 * 24, height: 768 + 120 }, deviceScaleFactor: 1 });
  const cap = lang === 'en' ? ['Hook (0 s)', 'Middle', 'End (loops to hook)'] : ['शुरुआत (0 सेकंड)', 'बीच में', 'अंत (फिर शुरुआत)'];
  await sh.setContent(`<body style="margin:0;background:#0b0b0c;color:#a1a1a6;font:600 22px Geist,Inter,sans-serif;display:flex;gap:24px;padding:24px;align-items:flex-start">${bufs.map((b, i) => `<div><img style="width:432px;height:768px;border-radius:24px;display:block" src="data:image/png;base64,${b}"><div style="padding-top:14px;text-align:center">${cap[i]}</div></div>`).join('')}</body>`);
  await sh.screenshot({ path: `${OUT}/reel-${k}-${lang}.png` });
  still[`${k}-${lang}`] = bufs[0];
  await pg.close(); await sh.close();
}
await br.close();

// 2) The real editor, Items panel patched to the new control
const STYLE = `
.pr-seg{display:flex;margin:0 var(--gutter);padding:4px;border-radius:999px;background:var(--raised);box-shadow:inset 0 0 0 1px var(--line)}
.pr-seg button{flex:1;min-height:44px;border-radius:999px;font-weight:700;font-size:15px;color:var(--muted)}
.pr-seg button.on{background:var(--accent);color:#111}
.pr-cap{margin:0 var(--gutter);font-size:13px;line-height:18px;color:var(--muted)}
.pr-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0 var(--gutter)}
.pr-opt{position:relative;text-align:left;padding:12px;border-radius:16px;background:var(--raised);box-shadow:inset 0 0 0 1px var(--line);display:flex;flex-direction:column;gap:6px}
.pr-opt.on{box-shadow:inset 0 0 0 2px var(--accent)}
.pr-opt b{font-size:15px;color:var(--text)}.pr-opt span{font-size:12px;line-height:16px;color:var(--muted)}
.pr-ill{display:flex;gap:3px;height:34px;align-items:flex-end}.pr-ill i{display:block;width:22px;border-radius:11px 11px 4px 4px;background:#3a3a40}.pr-ill i.h{width:34px;height:34px;background:var(--accent)}
.pr-ill.m i{width:15px;height:30px;background:#3a3a40}.pr-ill.m i:first-child{background:var(--accent)}
.pr-opt.on .pr-tick{position:absolute;top:10px;right:10px;width:20px;height:20px;border-radius:50%;background:var(--accent);color:#111;font-size:13px;line-height:20px;text-align:center;font-weight:800}
.pr-list{display:flex;flex-direction:column;gap:8px;margin:0 var(--gutter)}
.pr-card{display:flex;align-items:center;gap:10px;padding:8px;border-radius:16px;background:var(--raised);box-shadow:inset 0 0 0 1px var(--line)}
.pr-card.on{box-shadow:inset 0 0 0 2px var(--accent)}
.pr-th{position:relative;flex:none;width:56px;height:56px;border-radius:12px;overflow:hidden}.pr-th img{width:100%;height:100%;object-fit:cover}
.pr-th b{position:absolute;top:3px;left:3px;min-width:18px;height:18px;border-radius:9px;background:var(--accent);color:#111;font-size:11px;line-height:18px;text-align:center}
.pr-f{flex:1;display:flex;flex-direction:column;gap:4px;min-width:0}
.pr-in{height:44px;border-radius:10px;background:var(--surface);box-shadow:inset 0 0 0 1px var(--line);padding:0 10px;display:flex;align-items:center;font-size:15px;color:var(--text);white-space:nowrap;overflow:hidden}
.pr-in.ph{color:var(--muted)}.pr-pr{width:92px;flex:none}
.pr-row{display:flex;gap:6px}
.pr-x{flex:none;width:44px;height:44px;color:var(--muted);font-size:20px;border-radius:50%;text-align:center;line-height:44px}
.pr-add{margin:0 var(--gutter);min-height:48px;border-radius:16px;box-shadow:inset 0 0 0 1.5px var(--accent);color:var(--accent);font-weight:700;font-size:15px;display:flex;align-items:center;justify-content:center}
`;
const T = {
  en: { one: 'One product', many: 'Several products', capOne: 'One product, 1–6 photos, shown one after another.', capMany: 'Each product gets its own name and price, one after another.',
        optOne: ['One product', 'Many photos of the same thing'], optMany: ['Several products', 'One photo, name and price each'],
        count1: '3 photos · about 4 s', count2: '4 products · about 8 s', add: 'Add product', addPhoto: 'Add photo', name: 'Product name', price: 'Price',
        items: [['Chocolate cake', '₹1,200'], ['Biryani box', '₹320'], ['Mithai box', '₹450'], ['Chaat kit', '']], tool: 'Items' },
  hi: { one: 'एक प्रोडक्ट', many: 'कई प्रोडक्ट', capOne: 'एक प्रोडक्ट, 1–6 फ़ोटो, एक के बाद एक।', capMany: 'हर प्रोडक्ट का अपना नाम और दाम, एक के बाद एक।',
        optOne: ['एक प्रोडक्ट', 'एक ही चीज़ की कई फ़ोटो'], optMany: ['कई प्रोडक्ट', 'हर एक की फ़ोटो, नाम और दाम'],
        count1: '3 फ़ोटो · करीब 4 सेकंड', count2: '4 प्रोडक्ट · करीब 8 सेकंड', add: 'प्रोडक्ट जोड़ें', addPhoto: 'फ़ोटो जोड़ें', name: 'प्रोडक्ट का नाम', price: 'दाम',
        items: [['चॉकलेट केक', '₹1,200'], ['बिरयानी बॉक्स', '₹320'], ['मिठाई बॉक्स', '₹450'], ['चाट किट', '']], tool: 'आइटम' },
};
const SM = (n) => `http://localhost:5173/samples/full/${n}`;
const TH = ['cake-candles.dc1616.jpg', 'biryani.66f779.jpg', 'mithai.254583.jpg', 'chaat.f3d2e7.jpg'];
const html = (lang, variant, state) => {
  const t = T[lang];
  const control = variant === 'A'
    ? `<div class="pr-seg" role="group"><button class="${state === 'one' ? 'on' : ''}">${t.one}</button><button class="${state === 'many' ? 'on' : ''}">${t.many}</button></div><p class="pr-cap">${state === 'one' ? t.capOne : t.capMany}</p>`
    : `<div class="pr-two"><div class="pr-opt ${state === 'one' ? 'on' : ''}"><div class="pr-ill"><i class="h"></i><i style="height:24px"></i><i style="height:18px"></i></div><b>${t.optOne[0]}</b><span>${t.optOne[1]}</span>${state === 'one' ? '<em class="pr-tick">✓</em>' : ''}</div><div class="pr-opt ${state === 'many' ? 'on' : ''}"><div class="pr-ill m"><i></i><i></i><i></i><i></i></div><b>${t.optMany[0]}</b><span>${t.optMany[1]}</span>${state === 'many' ? '<em class="pr-tick">✓</em>' : ''}</div></div>`;
  const body = state === 'one'
    ? `<div class="hrow ci-strip">${[0, 1, 2].map((i) => `<div class="ci-item"><button class="ci-thumb ${i === 0 ? 'on' : ''}"><img class="slot-img" src="${SM(['cake-candles.dc1616.jpg', 'cake-candles.dc1616.jpg', 'cake-candles.dc1616.jpg'][i])}" style="${i === 1 ? 'transform:scale(1.5)' : ''}"><b>${i + 1}</b></button><span class="ci-cap">${lang === 'hi' ? 'फ़ोटो' : 'Photo'} ${i + 1}</span></div>`).join('')}<div class="ci-item"><button class="ci-thumb add"><span class="ci-plus">+</span></button><span class="ci-cap">${t.addPhoto}</span></div></div><p class="pr-cap">${t.count1}</p>`
    : `<div class="pr-list">${t.items.map(([n, p], i) => `<div class="pr-card ${i === 0 ? 'on' : ''}"><div class="pr-th"><img src="${SM(TH[i])}"><b>${i + 1}</b></div><div class="pr-f"><div class="pr-in ${n ? '' : 'ph'}">${n || t.name}</div><div class="pr-row"><div class="pr-in pr-pr ${p ? '' : 'ph'}" style="flex:1">${p || t.price}</div></div></div><span class="pr-x">×</span></div>`).join('')}</div><div class="pr-add">+ ${t.add}</div><p class="pr-cap">${t.count2}</p>`;
  return `<style>${STYLE}</style>${control}${body}`;
};

const VIEWS = [[390, 844], [360, 780]];
for (const [w, h] of VIEWS) for (const lang of ['en', 'hi']) {
  const b = await boot({ w, h, dpr: 2, lang, extra: "localStorage.setItem('postique.dev.creator','1');" });
  const { page } = b;
  const id = await page.evaluate(async () => {
    const { templateOf } = await import('/src/drafts/codec.ts'); const { newDraft } = await import('/src/ui/Editor.tsx'); const { newId } = await import('/src/drafts/store.ts');
    const { saver } = await import('/src/drafts/queue.ts'); const { JOBS } = await import('/src/creator/jobs.ts'); const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
    const d = { ...newDraft(templateOf('cr-offer-reel916')), watermark: false, creator: { job: 'cr-offer', fmt: 'reel916', look: JOBS['cr-offer'].defaults(NEUTRAL_KIT) } };
    const did = newId(); saver.save(did, d, undefined, 'draft'); await saver.flush(); return did;
  });
  await page.reload(); await page.waitForSelector('.grid .card'); await sleep(900);
  await page.locator(`.dc[data-draft="${id}"] .dc-open`).tap();
  await page.waitForSelector('.editor.v2', { timeout: 20000 }); await sleep(1800);
  await addPhotos(page, 3); await sleep(1200);
  for (const variant of ['A', 'B']) for (const state of ['one', 'many']) {
    const stillB64 = still[`${state}-${lang}`];
    await page.locator('.a-head').first().tap().catch(() => {}); await sleep(1000);
    await page.evaluate(([markup, b64]) => {
      const vis = (e) => e.getBoundingClientRect().height > 0;
      [...document.querySelectorAll('.ci-items')].filter(vis).forEach((e) => (e.innerHTML = markup));
      const cv = [...document.querySelectorAll('.editor.v2 canvas')].find((c) => c.getBoundingClientRect().height > 100) || document.querySelector('#pr-still');
      let im = document.getElementById('pr-still');
      const host = cv && cv.id !== 'pr-still' ? cv : null;
      if (host) { const r = host.getBoundingClientRect(); im = im || new Image(); im.id = 'pr-still'; host.parentElement.insertBefore(im, host); im.dataset.h = r.height; host.style.display = 'none'; }
      if (im) { im.src = 'data:image/png;base64,' + b64; const hh = +im.dataset.h; im.style.cssText = `height:${hh}px;aspect-ratio:9/16;border-radius:14px;display:block;margin:0 auto`; }
    }, [html(lang, variant, state), stillB64]);
    await page.evaluate(([a, c, lang0, state0]) => {
      const leaf = (re) => [...document.querySelectorAll('.editor.v2 *')].filter((e) => !e.children.length && re.test(e.textContent));
      leaf(/^(Offer \(Reel\)|ऑफ़र.*)$/).forEach((e) => (e.textContent = a));
      leaf(/^\d.*(photos|products|फ़ोटो|प्रोडक्ट)$/).forEach((e) => (e.textContent = c));
      leaf(/^(Items|आइटम)\s*·\s*\d/).forEach((e) => (e.textContent = (lang0 === 'hi' ? 'आइटम' : 'Items') + ' · ' + (state0 === 'one' ? 3 : 4)));
      leaf(/^(Saved|सेव हुआ)/).forEach((e) => (e.textContent = ''));
    }, [lang === 'hi' ? 'प्रोडक्ट रील' : 'Product Reel', state === 'one' ? (lang === 'hi' ? '3 फ़ोटो' : '3 photos') : (lang === 'hi' ? '4 प्रोडक्ट' : '4 products'), lang, state]);
    await sleep(500);
    await page.screenshot({ path: `${OUT}/items-${variant}-${state}-${lang}-${w}.png` });
    await page.locator('.a-head').first().tap().catch(() => {}); await sleep(700);
  }
  await b.close();
}
console.log('done');
