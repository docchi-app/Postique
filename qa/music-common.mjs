/*
 * Shared by the W3a music QA scripts (qa/music-*.mjs): a phone-sized browser whose /music/v1/ is served from the committed folder (counted, can be
 * cut or changed), the dev hooks on, and the helpers the Music tab checks use. Against a built site: npm run build && npx vite preview --port 4173.
 */
import './shell-on.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { launch, makeChecker, URL_, tmpProfile, photos } from './drafts-lib.mjs';

export { makeChecker, URL_, tmpProfile, photos };
export const FIX = path.resolve(import.meta.dirname, '../music/v1');
export const index = JSON.parse(fs.readFileSync(path.join(FIX, 'index.json'), 'utf8'));

/** Opens the app with the library mocked. `music: '0'` turns the Music tab off; `tab: true` opens the Music tab. */
export async function boot({ w = 390, h = 844, lang = 'en', dir, extra = '', music = '1', dpr = 1, tab = false, mock = true, indexBody = null, online = true, delay = 0 } = {}) {
  const b = await launch({ w, h, lang, dir, dpr, init: `try{localStorage.setItem('postique.dev.hooks','1');localStorage.setItem('postique.dev.reels','1');localStorage.setItem('postique.dev.music','${music}');${extra}}catch(e){}` });
  const net = { on: online, index: indexBody ? JSON.stringify(indexBody) : null, hits: {}, delay };
  if (mock)
    await b.ctx.route('**/music/v1/**', async (route) => {
      const name = route.request().url().split('/music/v1/')[1].split('?')[0];
      net.hits[name] = (net.hits[name] || 0) + 1;
      if (!net.on) return route.abort('internetdisconnected');
      if (net.delay) await new Promise((r) => setTimeout(r, net.delay));
      if (name === 'index.json') return route.fulfill({ status: 200, contentType: 'application/json', body: net.index ?? fs.readFileSync(path.join(FIX, name)) });
      const f = path.join(FIX, name);
      if (!fs.existsSync(f)) return route.fulfill({ status: 404, body: 'no' });
      return route.fulfill({ status: 200, contentType: name.endsWith('.m4a') ? 'audio/mp4' : 'application/json', body: fs.readFileSync(f) });
    });
  await b.page.goto(URL_);
  await b.page.waitForSelector('.grid .card');
  await b.page.mouse.click(5, 5);
  if (tab) await openMusic(b.page);
  return { ...b, net };
}

export async function openMusic(page) {
  await page.locator('.tabs button', { hasText: /Music|म्यूज़िक/ }).click();
  await page.waitForSelector('.ms-tab:not([hidden]) .ms-head');
  await page.waitForTimeout(400);
}

/** Opens the Add music sheet the way the editor does (its event), suggesting the desi vibe. */
export async function openAddMusic(page) {
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('pq-add-music', { detail: { suggest: ['desi'] } })));
  await page.waitForSelector('.ms-sheet.tall');
  await page.waitForTimeout(800);
}

export const songs = (net) => Object.keys(net.hits).filter((k) => k.endsWith('.m4a')).length;
export const jsons = (net) => Object.keys(net.hits).filter((k) => /\.[0-9a-f]{8}\.json$/.test(k)).length;
export const player = (page, fn, arg) => page.evaluate(`(async () => { const L = window.__pqMusic.library, P = window.__pqMusic.player; return (${fn.toString()})(L, P, ${JSON.stringify(arg ?? null)}); })()`);
