/* A measurement, not a check: real taps on "Another design" from Home at 360x640. node qa/another-probe.mjs <photos,..> <cpu> <first photo> <presses>; NOFACE=1: no face finder; REST=ms before the first tap. */
import './shell-on.mjs';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { chromium, photos } from './drafts-lib.mjs';
import { finderFiles } from './design-engine/page.mjs';
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const ns = (process.argv[2] ?? '5,8,12').split(',').map(Number), cpu = +(process.argv[3] ?? 1), from = +(process.argv[4] ?? 0), presses = +(process.argv[5] ?? 6);
for (const n of ns) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage(); page.setDefaultTimeout(60000);
  page.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
  if (!process.env.NOFACE) await finderFiles(page);
  const cdp = await ctx.newCDPSession(page);
  await page.goto(base); await page.waitForSelector('.st-photos');
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const files = [...Array(n).keys()].map((i) => ({ name: `p${i}.jpg`, mimeType: 'image/jpeg', buffer: fs.readFileSync(photos[(from + i) % photos.length]) }));
  await page.setInputFiles('input[data-start-photos]', files);
  await page.waitForSelector('.editor.v2 .swp-two', { timeout: 120000 });
  await page.waitForTimeout(+(process.env.REST ?? 500));
  const sig = () => page.evaluate(() => [document.querySelector('.v2-top')?.innerText, [...document.querySelectorAll('.h-panel.hz .h-thumb:not(.spare)')].length].join('~') );
  const toast = () => page.evaluate(() => [...document.querySelectorAll('.undo-toast, body > div[role=status], .a-title.status')].map((x) => x.textContent).join('|').slice(0, 90));
  for (let k = 0; k < presses; k++) {
    const b = page.locator('.swp-two:visible .swp-b').last();
    const t0 = Date.now(); const t1 = await toast();
    await b.tap({ timeout: 5000 }).catch((e) => console.log('TAP', String(e).slice(0, 300)));
    await page.waitForTimeout(50);
    let stuck = false;
    await page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: 40000 }).catch(() => (stuck = true));
    const ms = Date.now() - t0;
    await page.waitForTimeout(250);
    const t2 = await toast();
    console.log(`n${n} #${k + 1} ${ms}ms ${stuck ? 'STUCK' : t1 === t2 ? 'SILENT' : 'ok'} ${t2}`);
  }
  await ctx.close();
}
await browser.close(); await server.close(); process.exit(0);
