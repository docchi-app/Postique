#!/usr/bin/env node
/*
 * Which carousels hide a face? Every "faces" test photo in turn goes through every spot, and the part of each face that is seen is measured in
 * the finished picture, so a print on top, the next photo and the photo's own edge all count.
 *   node qa/design-engine/hidden.mjs [ids…] [--part 1/3] [--step 3] [--long 8] [--shots <folder>]
 * A report, not a pass or fail. "Hidden": less than 85% of the face is seen. "Cut": hidden, but not simply outside the frame.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = fileURLToPath(new URL('../../', import.meta.url));
const argv = process.argv.slice(2);
const opt = (name, def) => { const i = argv.indexOf('--' + name); return i < 0 ? def : argv.splice(i, 2)[1]; };
const [part, parts] = opt('part', '1/1').split('/').map(Number);
const step = Number(opt('step', 1));
const long = Number(opt('long', 0));
const shots = opt('shots', '');
if (shots) mkdirSync(shots, { recursive: true });
const server = await createServer({ root, base: '/', logLevel: 'error', cacheDir: join(tmpdir(), `hidden-${part}-${process.pid}`), server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
const page = await browser.newPage();
page.on('pageerror', (e) => console.log('page error:', e.message));
const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
const html = readFileSync(join(root, 'qa/design-engine/show.html'), 'utf8').replace('<!--fonts-->', fonts).replace('show.ts', 'hidden.ts');
await page.route('**/hidden.html', (r) => r.fulfill({ contentType: 'text/html', body: html }));
await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/hidden.html');
await page.waitForFunction(() => window.api, null, { timeout: 120000 });
await page.evaluate(() => window.api.fonts());
const count = await page.evaluate(() => window.api.count);
const all = await page.evaluate(() => window.api.ids());
const ids = (argv.length ? argv : all).filter((_, i) => i % parts === part - 1);
const pc = (v) => Math.round(v * 100) + '%';
for (const id of ids) {
  const rows = [];
  for (let from = 0; from < count; from += step) {
    const r = await page.evaluate(([i, f, l, s]) => window.api.turn(i, f, l, s), [id, from, long, !!shots]);
    rows.push(...r.rows.map((q) => ({ ...q, turn: from })));
    if (shots) {
      const p = await browser.newPage({ viewport: { width: r.w, height: 450 } });
      const box = r.marks.map((m) => `<i style="left:${m.x}px;top:${m.y}px;width:${m.w}px;height:${m.h}px;border:2px solid ${m.bad ? '#f33' : '#3f6'}"></i>`).join('');
      await p.setContent(`<style>body{margin:0;position:relative}img{display:block}i{position:absolute;box-sizing:border-box}b{position:absolute;top:0;height:450px;border-left:1px dashed #0ff}</style><img src="${r.url}">${box}${[...Array(r.w / 360 - 1)].map((_, j) => `<b style="left:${(j + 1) * 360}px"></b>`).join('')}`);
      await p.screenshot({ path: join(shots, `${id}-${from}.jpg`), type: 'jpeg', quality: 82 });
      await p.close();
    }
  }
  const bad = rows.filter((r) => r.seen < 0.85);
  // What the eye minds: a face cut or half covered (one wholly outside the frame is only missing), and a photo in which no face is whole.
  const cut = bad.filter((r) => r.seen > 0.03 || r.outside < 0.97).length;
  const shown = Map.groupBy(rows, (r) => `${r.turn}/${r.spot}`);
  const none = [...shown.values()].filter((l) => l.every((r) => r.seen < 0.85)).length;
  const joins = rows.filter((r) => r.join).length;
  const spots = [...new Set(rows.map((r) => r.spot))].sort((a, b) => a - b).map((s) => {
    const mine = rows.filter((r) => r.spot === s);
    const b = mine.filter((r) => r.seen < 0.85);
    const under = b.filter((r) => 1 - r.seen - r.outside > 0.1).length;
    return b.length ? `${s + 1}: ${b.length}/${mine.length} (${under} covered, worst ${pc(Math.min(...b.map((r) => r.seen)))} seen)` : '';
  }).filter(Boolean);
  console.log(`${id}\t${pc(bad.length / rows.length)} hidden\t${pc(cut / rows.length)} cut\t${pc(none / shown.size)} of photos without a whole face\t${pc(bad.filter((r) => r.seen < 0.5).length / rows.length)} more than half\t${pc(joins / rows.length)} on a join\t${spots.join('; ')}`);
}
await browser.close();
await server.close();
