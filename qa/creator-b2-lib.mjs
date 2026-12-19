/*
 * Shared by qa/creator-b2.mjs (and its sheets): opens the harness page on a vite dev server (URL, default http://127.0.0.1:5199), loads the mockups' fonts and
 * photos (MOCK = the design/business-templates checkout's `docs/team/mockups/business/templates` folder), builds the three fake kits (kits.md) and exposes
 * `render(page, o)` → a JPEG buffer of one frame of a Creator template. Not part of the app.
 */
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
export const URL = process.env.URL || 'http://127.0.0.1:5199';
export const MOCK = process.env.MOCK || '/tmp/claude-0/s/252802652770/scratchpad/mock/docs/team/mockups/business/templates';

/** kits.md, canonical. Colours are OKLCH strings converted in the page; photos per template come from the mockups' photos.js. */
export const KITS = {
  k1: { name: 'Gulmohar Bakes', kind: 'food', lang: 'hinglish', city: 'Pune', wa: '9876543210', handle: '@gulmohar.bakes', signature: 'scallop',
    c: { seed: [0.5, 0.15, 8], tint: [0.958, 0.016, 20], mid: [0.86, 0.065, 12], deep: [0.255, 0.06, 8], bold: [0.5, 0.15, 8] } },
  k2: { name: 'Neel Threads', kind: 'clothes', lang: 'en', city: 'Jaipur', wa: '9829012345', handle: '@neel.threads', signature: 'print',
    c: { seed: [0.4, 0.14, 268], tint: [0.957, 0.012, 255], mid: [0.86, 0.05, 262], deep: [0.235, 0.065, 268], bold: [0.4, 0.14, 268] } },
  k3: { name: 'मेहर स्टूडियो', kind: 'beauty', lang: 'hi', city: 'लखनऊ', wa: '9415067890', handle: '@mehr.studio', signature: 'cameo',
    c: { seed: [0.47, 0.095, 122], tint: [0.958, 0.018, 105], mid: [0.87, 0.065, 108], deep: [0.255, 0.045, 128], bold: [0.47, 0.095, 122] } },
};
/** copy.js: the posts' words per kit (what a shop would have typed). */
export const WORDS = {
  offer: {
    k1: { big: '15', title: 'on every Christmas order above ₹1,500', ends: 'Till Sunday, 21 Dec', kicker: 'This weekend' },
    k2: { big: '20', title: 'on every bandhani dupatta', ends: 'Till Sunday, 21 Dec', kicker: 'Winter sale' },
    k3: { big: '20', title: 'पूरे दुल्हन पैकेज पर', ends: 'रविवार, 21 दिसंबर तक', kicker: 'शादी का मौसम' },
  },
};
/** photos.js (n = file, hr = the original is ≥ 1600 px wide). */
export const PHOTOS = {
  offer: {
    k1: [{ n: 'k1-cake2', hr: 1 }, { n: 'k1-cookies', hr: 1 }, { n: 'k1-brownies', hr: 1 }],
    k2: [{ n: 'k2-drape' }, { n: 'k2-indigo' }, { n: 'k2-redblue' }],
    k3: [{ n: 'k3-hand1' }, { n: 'k3-hand4' }, { n: 'k3-hand3' }],
  },
  prices: { k1: [{ n: 'k1-plate' }], k2: [{ n: 'k2-shop' }], k3: [{ n: 'k3-hand4' }] },
};

/** kits.md price lists (flat: a Creator list has a title and items, no sections). */
export const PRICELISTS = {
  k1: [{ id: 'l1', title: 'Menu', items: [['Cakes, per kg', ''], ['Chocolate truffle', '1100'], ['Gulkand pista', '1200'], ['Red velvet', '1150'], ['Lotus Biscoff', '1350'], ['Christmas plum cake\nwith rum-soaked fruit, or without', '900'], ['Cookies & brownies', ''], ['Brown butter cookies (6)', '450'], ['Double choc cookies (6)', '480'], ['Fudge brownies (4)', '380'], ['Walnut brownies (4)', '420'], ['Tea loaves', ''], ['Banana walnut', '520'], ['Orange poppyseed', '480'], ['Marble', '450']].map(([name, price]) => ({ name, price })) }],
  k2: [{ id: 'l1', title: 'Price list', items: [['Kurtas', ''], ['Dabu indigo kurta', '1850'], ['Bagru straight kurta', '1650'], ['Kalamkari A-line', '2100'], ['Dupattas', ''], ['Bandhani mul dupatta', '990'], ['Indigo bandhani dupatta', '1450'], ['Bandhani chanderi dupatta', '1850']].map(([name, price]) => ({ name, price })) }],
  k3: [{ id: 'l1', title: 'रेट कार्ड', items: [['मेहंदी', ''], ['दुल्हन मेहंदी, हाथ और पैर', '5100'], ['दुल्हन मेहंदी, सिर्फ़ हाथ', '3100'], ['अरेबिक मेहंदी, दोनों हाथ', '500'], ['मेहमानों की मेहंदी, प्रति व्यक्ति', '250'], ['सैलून', ''], ['फ़ेशियल', '1200'], ['थ्रेडिंग', '50'], ['वैक्सिंग, फ़ुल आर्म्स', '300']].map(([name, price]) => ({ name, price })) }],
};

export async function open(opts = {}) {
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text()) && errors.push(m.text()));
  // the mockups' own OFL fonts, served from disk, so Hindi and the mockup faces are exactly the mockup's (offline)
  await page.route('**/mockfonts/**', (r) => {
    const f = join(MOCK, '_renderer/fonts', r.request().url().split('/mockfonts/')[1]);
    return existsSync(f) ? r.fulfill({ body: readFileSync(f), contentType: 'font/woff2' }) : r.abort();
  });
  await page.goto(URL + '/qa/harness.html');
  const css = readFileSync(join(MOCK, '_renderer/fonts.local.css'), 'utf8').replace(/url\(['"]?fonts\//g, "url('/mockfonts/");
  await page.addStyleTag({ content: css });
  await page.evaluate(async () => {
    await Promise.all(
      ['400 20px "Instrument Serif"', '500 20px "Inter Tight"', '600 20px "Inter Tight"', '400 20px "Tiro Devanagari Hindi"', '500 20px Mukta', '600 20px Mukta', '700 20px Mukta']
        .map((f) => document.fonts.load(f, 'Aआ').catch(() => [])),
    );
    await document.fonts.ready;
  });
  const photoCache = new Map();
  const photoB64 = (n) => {
    if (!photoCache.has(n)) photoCache.set(n, readFileSync(join(MOCK, '_renderer/photos/use', n + '.jpg')).toString('base64'));
    return photoCache.get(n);
  };
  return { browser, page, errors, photoB64 };
}

/** In the page: builds a kit, loads photos as real Imgs (info.ow = 2000 for hr photos) and draws one frame. Returns { jpg (base64), marks }. */
export async function render(h, o) {
  // o: { tpl, kit, look?, fmt, t?, text?, photos: [{n, hr}], reel?: bool, marks?: bool, cols?: kit override, size? [w,h] }
  const sent = (h.sent ??= new Set());
  // each photo's bytes cross into the page once; the page keeps the decoded Imgs
  const photos = (o.photos || []).map((p) => { const first = !sent.has(p.n + p.hr); sent.add(p.n + p.hr); return { ...p, b64: first ? h.photoB64(p.n) : null }; });
  return h.page.evaluate(async ({ o, photos, KITS }) => {
    const { TEMPLATES } = await import('/src/templates/index.ts');
    const { renderFrame } = await import('/src/engine/render.ts');
    const { loadFile, PREVIEW_SIDE } = await import('/src/engine/photo.ts');
    const { oklchToHex } = await import('/src/creator/oklch.ts');
    const { JOBS } = await import('/src/creator/jobs.ts');
    const { markLog, FMT_PX } = await import('/src/creator/contract.ts');
    const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
    const tpl = TEMPLATES.find((t) => t.id === o.tpl);
    if (!tpl) throw new Error('no template ' + o.tpl);
    const K = { ...KITS[o.kit], ...(o.kitPatch || {}) };
    const col = Object.fromEntries(Object.entries(K.c).map(([k, v]) => [k, oklchToHex(...v)]));
    const kit = { ...NEUTRAL_KIT, name: K.name, kind: K.kind, lang: K.lang, city: K.city, handle: K.handle, signature: K.signature, colour: { ...col, ink: '#1B1714', paper: '#F6F1E9' }, wa: o.noWa ? undefined : { number: K.wa, app: 'wa' }, priceLists: o.priceLists ?? [] };
    const { kitStore } = await import('/src/creator/kitStore.ts');
    await kitStore.put(kit); // the live kit: drafts read it at render time, and a post's slide count follows it
    const job = o.job;
    const look = { ...JOBS[job].defaults(kit), ...(o.look || {}) };
    const imgs = [];
    const cache = (window.__qaImgs ??= new Map());
    for (const p of photos) {
      if (cache.has(p.n + p.hr)) { imgs.push(cache.get(p.n + p.hr)); continue; }
      const bin = Uint8Array.from(atob(p.b64), (c) => c.charCodeAt(0));
      const file = new File([bin], p.n + '.jpg', { type: 'image/jpeg' });
      const img = await loadFile(file, PREVIEW_SIDE);
      if (img.info) Object.assign(img.info, { ow: p.hr ? 2000 : img.w, oh: p.hr ? 2500 : img.h, state: 'done' });
      cache.set(p.n + p.hr, img);
      imgs.push(img);
    }
    const slots = tpl.slots;
    const raw = Array.from({ length: slots }, (_, i) => imgs[i] ?? null);
    const placeholder = (await import('/src/engine/placeholder.ts')).placeholderImg;
    const shown = raw.map((r) => r ?? placeholder());
    const sharp = raw.map((r) => !!r && Math.max(r.info?.ow ?? r.w, 0) >= 1600);
    const creator = { kit, look, fmt: o.fmt, sharp, ...(o.preview ? { preview: true } : {}) };
    const fmtPx = FMT_PX[o.fmt];
    const pages = tpl.format === 'carousel' ? (tpl.pages ?? 1) : 1;
    const cv = document.createElement('canvas');
    cv.width = fmtPx.w * (tpl.format === 'carousel' ? pages : 1);
    cv.height = fmtPx.h;
    const text = Object.fromEntries(tpl.fields.map((f) => [f.key, f.value]));
    Object.assign(text, o.text || {});
    markLog.on = true;
    markLog.marks.length = 0;
    const input = { template: tpl, photos: shown, text, accent: tpl.accents[0], watermark: false, creator, ...(tpl.beat ? { reel: { len: 'short', tr: 'cut', ...(o.music ? { music: o.music } : {}) } } : {}) };
    renderFrame(cv, input, o.t ?? 99, undefined, undefined, true);
    const marks = markLog.marks.slice();
    markLog.on = false;
    // text on a photo (check.js `collide`): a text may not sit on a photo unless it has its own opaque pill / card or a designed shade under it
    const g = document.createElement('canvas').getContext('2d');
    const onPhoto = [];
    const covers = marks.filter((m) => m.kind === 'shade' || m.kind === 'opaque');
    for (const t of marks.filter((m) => m.kind === 'text' && !m.pill)) {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (covers.some((c) => cx >= c.x && cx <= c.x + c.w && cy >= c.y && cy <= c.y + c.h)) continue;
      for (const p of marks.filter((m) => m.kind === 'photo')) {
        const x0 = Math.max(t.x, p.x), x1 = Math.min(t.x + t.w, p.x + p.w), y0 = Math.max(t.y, p.y), y1 = Math.min(t.y + t.h, p.y + p.h);
        if (x1 - x0 < 3 || y1 - y0 < 3) continue;
        let hit = 0;
        for (let ix = 0; ix < 9; ix++) for (let iy = 0; iy < 5; iy++) {
          const x = x0 + ((x1 - x0) * (ix + 0.5)) / 9, y = y0 + ((y1 - y0) * (iy + 0.5)) / 5;
          if (p.shape ? g.isPointInPath(p.shape, x, y) : true) hit++;
        }
        if (hit >= 2) { onPhoto.push(t.text); break; }
      }
    }
    return { onPhoto, jpg: cv.toDataURL('image/jpeg', 0.92).split(',')[1], marks, w: cv.width, h: cv.height };
  }, { o, photos, KITS });
}
