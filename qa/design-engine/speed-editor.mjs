#!/usr/bin/env node
/*
 * How fast is a design in the real editor? Time to open it, and the frames while a photo is dragged, processor slowed 4x.
 *   node qa/design-engine/speed-editor.mjs /tmp/base [design.json] [rounds]     (/tmp/base: another checkout, node_modules linked)
 * The two trees take turns. Run nothing else at the same time.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { tmpdir } from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');
const here = fileURLToPath(new URL('../../', import.meta.url));
const [base, file = here + 'src/templates/designs/two-days-udaipur.json', rounds = 3] = process.argv.slice(2);
const design = JSON.parse(readFileSync(file, 'utf8'));
const dir = here + 'qa/design-engine/faces/';
const photos = readdirSync(dir).filter((f) => f.endsWith('.jpg')).slice(0, 12).map((f) => dir + f);
const inject = `\nimport { compileDesign } from '../engine/design/compile';\nTEMPLATES[TEMPLATES.findIndex((t) => t.id === 'w5-album')] = compileDesign(${JSON.stringify({ ...design, id: 'w5-album' })});\n`;
const browser = await chromium.launch();
const serve = async (root, i) => {
  const s = await createServer({ root, base: '/', logLevel: 'silent', cacheDir: join(tmpdir(), 'design-speed-' + i), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null }, plugins: [{ name: 'test-design', enforce: 'pre', transform: (code, id) => (id.endsWith('/src/templates/index.ts') ? code + inject : null) }] });
  await s.listen();
  return s;
};
const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
async function once(url) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  await page.goto(url);
  const card = page.locator('.grid .card', { has: page.locator('.card-name', { hasText: new RegExp('^' + design.name + '$') }) }).first();
  await card.waitFor({ timeout: 90000 });
  await page.waitForTimeout(2500);
  const cdp = await ctx.newCDPSession(page);
  const slow = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate });
  await slow(4);
  // From the tap to the second frame after the preview is there.
  const open = await card.evaluate((el) => new Promise((done) => {
    const t = performance.now();
    const look = () => (document.querySelector('.v2 .preview-canvas canvas') ? requestAnimationFrame(() => requestAnimationFrame(() => done(performance.now() - t))) : requestAnimationFrame(look));
    el.click();
    look();
  }));
  await slow(1);
  await page.locator('input[type=file][multiple]').first().setInputFiles(photos);
  // The photos, then the finder's answers.
  await page.waitForTimeout(9000);
  const canvas = page.locator('.v2 .preview-canvas canvas').first();
  const b = await canvas.boundingBox();
  const [x, y] = [b.x + b.width / 2, b.y + b.height * 0.45];
  const touch = (type, dx = 0, dy = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy }] });
  await touch('touchStart');
  await touch('touchEnd');
  await page.waitForTimeout(700);
  await slow(4);
  const pic = () => canvas.evaluate((c) => c.toDataURL());
  const was = await pic();
  // Work per frame: from a frame's start until its tasks are over. Frame gaps alone hide anything under 16 ms.
  await page.evaluate(() => {
    const w = (window.work = { on: true, busy: [], gap: [] });
    let last = 0;
    const ch = new MessageChannel();
    let t0 = 0;
    ch.port1.onmessage = () => w.busy.push(performance.now() - t0);
    const f = (t) => {
      if (last) w.gap.push(t - last);
      last = t;
      t0 = t;
      ch.port2.postMessage(0);
      if (w.on) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  });
  await touch('touchStart');
  for (let i = 1; i <= 60; i++) await touch('touchMove', 30 * Math.sin(i / 6), 24 * Math.sin(i / 9));
  const { busy, gap } = await page.evaluate(() => ((window.work.on = false), window.work));
  await touch('touchEnd');
  await slow(1);
  const moved = (await pic()) !== was;
  await ctx.close();
  return { open, busy: mid(busy), gap: mid(gap), slowest: gap.sort((a, b) => a - b)[Math.floor(gap.length * 0.95)], moved };
}
const trees = [['base', resolve(base)], ['here', here]];
const servers = await Promise.all(trees.map(([, r], i) => serve(r, i)));
const all = { base: [], here: [] };
try {
  // One round to warm the servers, not counted.
  for (let i = 0; i <= rounds; i++) for (const [k, [name]] of trees.entries()) {
    const r = await once(servers[k].resolvedUrls.local[0]);
    if (i) all[name].push(r);
  }
} finally {
  await browser.close();
  await Promise.all(servers.map((s) => s.close()));
}
let bad = 0;
for (const k of ['open', 'busy', 'gap', 'slowest']) {
  const [a, b] = [mid(all.base.map((r) => r[k])), mid(all.here.map((r) => r[k]))];
  if (b > a * 1.1) bad++;
  console.log(`${k.padEnd(8)} base ${a.toFixed(1)} ms, here ${b.toFixed(1)} ms (${b >= a ? '+' : ''}${Math.round((b / a - 1) * 100)}%)   base ${all.base.map((r) => Math.round(r[k]))} here ${all.here.map((r) => Math.round(r[k]))}`);
}
console.log('the photo moved:', [...all.base, ...all.here].every((r) => r.moved));
process.exit(bad ? 1 : 0);
