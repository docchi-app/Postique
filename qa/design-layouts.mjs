#!/usr/bin/env node
/* R1 fix-3 layout contact sheets: OUT=<dir> (default docs/design). Per aspect: layouts-<fmt>.png (rows = photos per frame, cols = Now + options) and frames-<fmt>.png (the recommended layout × 8 frames). */
import fs from 'node:fs';
import path from 'node:path';
import { openPage, root, serve } from './creator-lib.mjs';
const OUT = path.resolve(process.env.OUT || path.join(root, 'docs/design'));
fs.mkdirSync(OUT, { recursive: true });
const P = path.join(root, 'public/samples/full');
const pick = [['cake-candles.dc1616', 50, 45], ['dupatta-turned.3c1b69', 50, 40], ['thali.87e867'], ['bangles-hands.15f17f']];
const photos = pick.map(([n, fx, fy]) => ({ b64: fs.readFileSync(path.join(P, n + '.jpg')).toString('base64'), fx, fy }));
const srv = await serve(5199);
const { browser, page } = await openPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 300)));
page.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text().slice(0, 300)));
await page.goto(srv.url + '/qa/design-layouts.html');
await page.waitForFunction(() => window.dl, null, { timeout: 60000 });
await page.evaluate((p) => window.dl.init(p), photos);
const REC = JSON.parse(process.env.REC || '{"feed45":{"1":"hero","2":"sbs","3":"hero2","4":"grid"},"status916":{"1":"hero","2":"sbs","3":"rows","4":"grid"}}');
const ROWFRAME = { 1: 'print', 2: 'scallop', 3: 'cameo', 4: 'stack' };
const FRAMES = ['print', 'deckle', 'cameo', 'scallop', 'stack', 'tag', 'roundel', 'garland'];
for (const fmt of ['feed45', 'status916']) {
  const opts = await page.evaluate((f) => window.dl.options(f), fmt);
  const rows = [1, 2, 3, 4].map((n) => ({
    head: `${n} per frame`.replace('1 per', '1 per'),
    tiles: [{ fmt, n, opt: 'now', frame: ROWFRAME[n], label: `today · ${ROWFRAME[n]}` }, ...opts[n].map((o) => ({ fmt, n, opt: o.id, frame: ROWFRAME[n], label: `${o.name} · ${ROWFRAME[n]}` }))],
  }));
  const title = `${fmt === 'feed45' ? 'Post 4:5 (1080x1350)' : 'Status 9:16 (1080x1920)'}: layout options per photos-per-frame. Real doc engine, cr-newin, sample photos. "today" = current layout.`;
  const b = await page.evaluate(([t, r]) => window.dl.sheet(t, r, 300), [title, rows]);
  fs.writeFileSync(path.join(OUT, `r1f3-layouts-${fmt}.png`), Buffer.from(b, 'base64'));
  const frows = [1, 2, 3, 4].map((n) => ({ head: `${n}`, tiles: FRAMES.map((fr) => ({ fmt, n, opt: REC[fmt][n], frame: fr, label: `${REC[fmt][n]} · ${fr}` })) }));
  const fb = await page.evaluate(([t, r]) => window.dl.sheet(t, r, 220), [`${fmt}: recommended layout per count across the frames`, frows]);
  fs.writeFileSync(path.join(OUT, `r1f3-frames-${fmt}.png`), Buffer.from(fb, 'base64'));
  console.log('done', fmt);
}
await browser.close();
await srv.close();
