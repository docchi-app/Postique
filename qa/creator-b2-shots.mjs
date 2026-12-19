#!/usr/bin/env node
/*
 * B2 phone shots (EN: K1 Gulmohar Bakes, HI: K3 मेहर स्टूडियो): real drafts of cr-offer and cr-prices opened in the real Editor on a 390 × 844 (and 360 × 640) phone.
 *   node qa/creator-b2-shots.mjs <outdir>        (vite dev server on URL; MOCK = the mockups checkout, for the photos)
 * Needs the Creator flag: the script sets localStorage postique.dev.creator = 1 itself.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { URL as BASE, MOCK, KITS, PHOTOS, WORDS, PRICELISTS } from './creator-b2-lib.mjs';
const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  ({ chromium } = require('/opt/node22/lib/node_modules/playwright'));
}
const out = process.argv[2] || 'shots';
mkdirSync(out, { recursive: true });
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch({ args: ['--no-sandbox'], ...(proxy ? { proxy: { server: proxy, bypass: 'localhost,127.0.0.1' } } : {}) });
const b64 = (n) => readFileSync(join(MOCK, '_renderer/photos/use', n + '.jpg')).toString('base64');

const SHOTS = {
  en: { kit: 'k1', lang: 'en' },
  hi: { kit: 'k3', lang: 'hi' },
};
const DRAFTS = (kit) => [
  { name: 'offer-status', job: 'cr-offer', fmt: 'status916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit] },
  { name: 'offer-reel', job: 'cr-offer', fmt: 'reel916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit] },
  { name: 'offer-feed', job: 'cr-offer', fmt: 'feed45', photos: PHOTOS.offer[kit], text: WORDS.offer[kit] },
  { name: 'offer-day1', job: 'cr-offer', fmt: 'status916', photos: PHOTOS.offer[kit], text: {} },
  { name: 'prices-feed', job: 'cr-prices', fmt: 'feed45', photos: PHOTOS.prices[kit], text: {} },
  { name: 'offer-look', job: 'cr-offer', fmt: 'status916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit], look: { size: 'L' }, tool: 'look' },
  { name: 'offer-look-ticket-deep', job: 'cr-offer', fmt: 'status916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit], look: { size: 'L', frame: 'ticket', swatch: 'deep' }, tool: 'look' },
  { name: 'offer-look-bold', job: 'cr-offer', fmt: 'status916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit], look: { size: 'L', frame: 'ticket', style: 'bold' }, tool: 'look' },
  { name: 'offer-reel-music', job: 'cr-offer', fmt: 'reel916', photos: PHOTOS.offer[kit], text: WORDS.offer[kit], tool: 'music' },
  { name: 'prices-status-frame2', job: 'cr-prices', fmt: 'status916', photos: PHOTOS.prices[kit], text: { page: '2' } },
  { name: 'offer-words-long', job: 'cr-offer', fmt: 'status916', photos: PHOTOS.offer[kit], text: { ...WORDS.offer[kit], title: kit === 'k3' ? 'राजस्थानी दुल्हन मेहंदी दोनों हाथ और पैर और पूरे परिवार के लिए बहुत कुछ' : 'on every Eggless Dark Chocolate Truffle Cake order above ₹1,500 this whole festive week' }, tool: 'words' },
  { name: 'prices-status', job: 'cr-prices', fmt: 'status916', photos: PHOTOS.prices[kit], text: {} },
];
let errors = 0;
// B0's kit store is in memory only (A's version persists in IndexedDB): put the kit back after every reload
const putKit = (page, K, lists) =>
  page.evaluate(async ({ K, lists }) => {
    const { oklchToHex } = await import('/src/creator/oklch.ts');
    const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
    const { kitStore } = await import('/src/creator/kitStore.ts');
    const col = Object.fromEntries(Object.entries(K.c).map(([k, v]) => [k, oklchToHex(...v)]));
    await kitStore.put({ ...NEUTRAL_KIT, name: K.name, kind: K.kind, lang: K.lang, city: K.city, handle: K.handle, signature: K.signature, colour: { ...col, ink: '#1B1714', paper: '#F6F1E9' }, wa: { number: K.wa, app: 'wa' }, priceLists: lists });
  }, { K, lists });
for (const [lk, S] of Object.entries(SHOTS)) {
  for (const [w, h, part] of (process.env.SIZES ? [[390, 844]] : [[390, 844], [360, 640]]).flatMap(([w, h]) => [[w, h, 0], [w, h, 1]])) {
    const ALL = DRAFTS(S.kit);
    const list = part ? ALL.slice(6) : ALL.slice(0, 6); // Home's "Continue editing" row lists only the newest drafts
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block', ignoreHTTPSErrors: true });
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem('postique.dev.creator', '1');
        localStorage.setItem('postique.lang', l);
      } catch { /* */ }
    }, S.lang);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => (errors++, console.log('PAGE ERROR', String(e).slice(0, 200))));
    await page.goto(BASE + '/');
    await page.waitForSelector('.grid .card', { timeout: 20000 });
    // seed the kit and the drafts through the app's own modules (createCreatorDraft's twin that also takes words)
    const K = KITS[S.kit];
    const ids = await page.evaluate(async ({ K, kitKey, list, photos, lists }) => {
      const { oklchToHex } = await import('/src/creator/oklch.ts');
      const { NEUTRAL_KIT } = await import('/src/creator/neutral.ts');
      const { kitStore } = await import('/src/creator/kitStore.ts');
      const { JOBS, templateFor } = await import('/src/creator/jobs.ts');
      const { newDraft } = await import('/src/ui/Editor.tsx');
      const { loadFile, PREVIEW_SIDE } = await import('/src/engine/photo.ts');
      const { newId } = await import('/src/drafts/store.ts');
      const { saver } = await import('/src/drafts/queue.ts');
      const { templateOf } = await import('/src/drafts/codec.ts');
      const { setPendingReel } = await import('/src/music/handoff.ts');
      const { offerMusic } = await import('/src/templates/creator/offerMusic.ts');
      const col = Object.fromEntries(Object.entries(K.c).map(([k, v]) => [k, oklchToHex(...v)]));
      const kit = { ...NEUTRAL_KIT, name: K.name, kind: K.kind, lang: K.lang, city: K.city, handle: K.handle, signature: K.signature, colour: { ...col, ink: '#1B1714', paper: '#F6F1E9' }, wa: { number: K.wa, app: 'wa' }, priceLists: lists };
      await kitStore.put(kit);
      const out = {};
      for (const d of list) {
        const tpl = templateOf(templateFor(d.job, d.fmt));
        if (tpl.beat && d.job === 'cr-offer') setPendingReel({ tplId: tpl.id, len: 'short', music: offerMusic(kit.kind) });
        const base = newDraft(tpl);
        const raw = await Promise.all(base.raw.map(async (_, i) => {
          const p = d.photos[i];
          if (!p) return null;
          const f = new File([Uint8Array.from(atob(photos[p.n]), (c) => c.charCodeAt(0))], p.n + '.jpg', { type: 'image/jpeg' });
          const img = await loadFile(f, PREVIEW_SIDE);
          if (img.info) Object.assign(img.info, { ow: p.hr ? 2000 : img.w, oh: p.hr ? 2500 : img.h, state: 'done' });
          for (let t = 0; img.info && img.info.state !== 'done' && t < 2500; t += 40) await new Promise((r) => setTimeout(r, 40));
          return img;
        }));
        const draft = { ...base, raw, watermark: false, text: { ...base.text, ...d.text }, creator: { job: d.job, fmt: d.fmt, look: { ...JOBS[d.job].defaults(kit), ...(d.look || {}) } } };
        const id = newId();
        saver.save(id, draft, undefined, 'draft');
        out[d.name] = id;
      }
      await saver.flush();
      return out;
    }, { K, kitKey: S.kit, list, photos: Object.fromEntries([...new Set([...PHOTOS.offer[S.kit], ...PHOTOS.prices[S.kit]].map((p) => p.n))].map((n) => [n, b64(n)])), lists: PRICELISTS[S.kit] });
    for (const d of list) {
      await page.reload();
      await page.waitForSelector('.grid .card', { timeout: 20000 });
      await page.waitForTimeout(900);
      await putKit(page, K, PRICELISTS[S.kit]);
      const row = page.locator(`.dc[data-draft="${ids[d.name]}"] .dc-open`);
      await row.scrollIntoViewIfNeeded();
      await row.tap();
      await page.waitForSelector('.editor.v2', { timeout: 20000 });
      await page.waitForTimeout(2200);
      if (d.tool) {
        await page.locator('.editor.v2 button', { hasText: d.tool === 'look' ? /^(Look|लुक)$/ : d.tool === 'music' ? /^(Music|संगीत)$/ : /^(Words|शब्द)$/ }).last().tap();
        await page.waitForTimeout(900);
        if (d.tool === 'words') {
          await page.locator('.editor.v2 textarea, .editor.v2 input[type=text]').first().tap().catch(() => {});
          await page.waitForTimeout(500);
        }
      }
      await page.screenshot({ path: join(out, `${lk}-${w}-${d.name}.png`) });
      console.log('shot', lk, w, d.name);
      await page.goBack().catch(() => {});
      await page.waitForTimeout(300);
    }
    await ctx.close();
  }
}
await browser.close();
console.log('page errors:', errors);
process.exit(errors ? 1 : 0);
