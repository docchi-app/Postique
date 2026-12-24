// B1 helper: open a Creator draft (job, fmt) in the editor on a phone viewport. Needs a vite dev server (env URL, default http://127.0.0.1:5173).
import '../shell-on.mjs';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/node22/lib/node_modules/playwright')); }
export const url = process.env.URL || 'http://127.0.0.1:5173';
export const SAMPLES = new URL('../../public/samples/full/', import.meta.url).pathname;
export const pic = (name) => fs.readFileSync(SAMPLES + name);
export async function launch() { return chromium.launch({ args: ['--no-sandbox'] }); }
/** o: {w,h,lang,job,fmt,photo,kit:{...}} */
export async function openCreator(browser, o) {
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: o.dpr || 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 200)); });
  const at = o.url || url;
  await page.goto(at);
  await page.evaluate((l) => (localStorage.clear(), localStorage.setItem('postique.lang', l), localStorage.setItem('postique.dev.creator', '1')), o.lang || 'en');
  await page.reload();
  await page.waitForTimeout(800);
  const b64 = pic(o.photo || 'bangles-hands.15f17f.jpg').toString('base64');
  const id = await page.evaluate(async ({ b64, job, fmt, kit }) => {
    const bin = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const blob = new Blob([bin], { type: 'image/jpeg' });
    if (kit) { const ks = await import('/src/creator/kitStore.ts'); const nk = await import('/src/creator/neutral.ts'); await ks.kitStore.put({ ...nk.NEUTRAL_KIT, ...kit }); }
    const m = await import('/src/creator/draft.ts');
    return m.createCreatorDraft({ job, fmt, photos: [{ blob, ow: 2000, oh: 1500 }] });
  }, { b64, job: o.job, fmt: o.fmt, kit: o.kit });
  await page.reload();
  await page.waitForTimeout(800);
  await page.evaluate(async (kit) => { if (!kit) return; const ks = await import('/src/creator/kitStore.ts'); const nk = await import('/src/creator/neutral.ts'); await ks.kitStore.put({ ...nk.NEUTRAL_KIT, ...kit }); }, o.kit);
  await page.waitForTimeout(500);
  return { ctx, page, id };
}
