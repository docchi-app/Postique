// A measurement, not a check: holds one wait and presses Another design with turned words. node qa/another-hold.mjs blob|idb|font|worker
const root = (await import('node:url')).fileURLToPath(new URL('../', import.meta.url));
await import(root + 'qa/shell-on.mjs');
const { fileURLToPath } = await import('node:url');
const { createServer } = await import(root + 'node_modules/vite/dist/node/index.js');
const { chromium, photos } = await import(root + 'qa/drafts-lib.mjs');
const { finderFiles } = await import(root + 'qa/design-engine/page.mjs');
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const hold = process.argv[2], n = 7, cpu = 1;
let fontsHeld = false; const parked = [];
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
const page = await ctx.newPage(); page.setDefaultTimeout(60000);
page.on('pageerror', (e) => console.log('ERR', String(e).slice(0, 200)));
await finderFiles(page);
await ctx.route('**/fonts/design/*', (r) => (fontsHeld ? parked.push(r) : r.continue()));
await page.addInitScript(() => { window.hold = {};
const tb = HTMLCanvasElement.prototype.toBlob; HTMLCanvasElement.prototype.toBlob = function (cb, ...a) { if (window.hold.blob) { window.hold.hit = (window.hold.hit || 0) + 1; return; } return tb.call(this, cb, ...a); };
const d = Object.getOwnPropertyDescriptor(IDBTransaction.prototype, 'oncomplete'); Object.defineProperty(IDBTransaction.prototype, 'oncomplete', { configurable: true, get: d.get, set(fn) { d.set.call(this, (e) => { if (window.hold.idb && this.mode === 'readwrite') { window.hold.hit = 1; return; } fn?.call(this, e); }); } });
const W = window.Worker; window.Worker = class extends W { constructor(u, o) { super(u, o); this.pick = String(u).includes('choose.worker'); } postMessage(m, l) { if (this.pick && window.hold.worker && m.job) return; super.postMessage(m, l); } };
window.said = []; new MutationObserver(() => { const t = [...document.querySelectorAll('body > div[role=status], .a-title.status')].map((x) => x.textContent).join('|'); if (t && window.said.at(-1) !== t) window.said.push(t); }).observe(document, { subtree: true, childList: true, characterData: true }); });
const cdp = await ctx.newCDPSession(page);
await page.goto(base + 'qa/design-engine/swp-draft.html');
await page.waitForSelector('body[data-ready]', { state: 'attached' });
await page.evaluate(() => { const i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.id = 'f'; document.body.prepend(i); });
await page.setInputFiles('#f', photos.slice(0, n));
await page.evaluate(() => window.t.begin([...document.getElementById('f').files]));
await page.waitForSelector('.editor.v2 .swp-two'); await page.waitForTimeout(1000);

const turn = (r) => page.evaluate((r) => { const x = window.t.draft(); const k = Object.keys(x.text)[0]; window.t.set({ edit: { place: { a: { [k]: { x: 500, y: 500, r } } } } }); }, r);
const state = () => page.evaluate(async () => ({ tpl: window.t.state().tpl, drafts: (await (await import('/src/drafts/db.ts')).listDrafts().catch(() => [])).length }));
const press = async (label, words = true, limit = 40000) => {
  if (words) await turn(Math.random() * 30); await page.waitForTimeout(150);
  const before = await page.evaluate(() => window.t.state().tpl);
  await page.evaluate(() => (window.said = []));
  const t0 = Date.now();
  await page.evaluate(() => [...document.querySelectorAll('.swp-two')].find((x) => x.offsetWidth).lastChild.click());
  await page.waitForTimeout(60);
  let stuck = false;
  await page.waitForFunction(() => !document.querySelector('.swp-b[aria-busy=true]'), null, { timeout: limit }).catch(() => (stuck = true));
  await page.waitForTimeout(200);
  const after = await page.evaluate(() => window.t.state().tpl);
  console.log(`[${hold}] ${label.padEnd(28)} ${Date.now() - t0}ms ${stuck ? 'STUCK(busy)' : before === after ? 'SAME' : 'new '} hit=${await page.evaluate(() => window.hold.hit || 0)} ${(await page.evaluate(() => window.said.join(' / '))).slice(0, 80)}`);
};

if (hold === 'font') { fontsHeld = true; } else await page.evaluate((h) => (window.hold[h] = true), hold);
if (hold === 'worker') { await page.evaluate(() => (window.t.one, 0)); }
for (let i = 1; i <= 8; i++) await press('#' + i);
await browser.close(); await server.close(); process.exit(0);
