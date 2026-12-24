#!/usr/bin/env node
/*
 * Shows a design: node qa/design-engine/show.mjs my-design.json [out folder] [--big]
 * Also:  --bodies 8 (that many middle slides)   --keep 2,3 (only these middle slides; with --plain-set: plain photos)   --one (the same photo in every spot)   --alone (each slide drawn alone = the strip?)
 *        --no-finder (plain photos as before the face finder answers, or where it cannot run: only <name>-plain-nofinder.jpg)   --found (what the finder sees in the plain photos)
 *        --faces (only the faces set)   --find (runs the app's face finder on the faces photos again and saves its boxes)
 *        --only en (one set: en, hindi, plain or faces)
 *        --words (the words for a post started from photos, `plain` in the file)
 *        --covers a.json b.json … [out folder]   (the covers side by side at 110 px wide: covers.jpg)
 *        --old w5-album,w5-torn (old carousels, with a pixel hash)
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = createRequire(import.meta.url)('playwright');

const args = process.argv.slice(2);
const flag = (n) => args.includes('--' + n);
const val = (n) => (flag(n) ? args.splice(args.indexOf('--' + n) + 1, 1)[0] : undefined);
const bodies = Number(val('bodies')) || undefined;
const keep = val('keep')?.split(',').map(Number);
const old = val('old');
const only = val('only');
const files = args.filter((a) => !a.startsWith('--'));
const find = flag('find');
const covers = flag('covers') ? files.filter((f) => f.endsWith('.json')) : null;
if (!old && !find && !files[0]) throw new Error('Give a design file: node qa/design-engine/show.mjs my-design.json [out folder]');
const k = flag('big') ? 2 : 1;
const design = old || find || covers ? null : JSON.parse(readFileSync(files[0], 'utf8'));
if (design && flag('words')) for (const p of design.slides.flatMap((x) => x.parts)) if (p.kind === 'word') p.text = p.plain ?? p.text;
const out = resolve((covers ? files.find((f) => !f.endsWith('.json')) : old ? files[0] : files[1]) ?? 'design-out');
if (!find) mkdirSync(out, { recursive: true });

const root = fileURLToPath(new URL('../../', import.meta.url));
const server = await createServer({ root, base: '/', logLevel: 'error', server: { port: 0, host: '127.0.0.1', hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch();
let failed = false;
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  // The app's own font list.
  const fonts = /<link[^>]*fonts\.googleapis\.com\/css2[^>]*>/s.exec(readFileSync(join(root, 'index.html'), 'utf8'))?.[0] ?? '';
  await page.route('**/show.html', async (r) => r.fulfill({ contentType: 'text/html', body: readFileSync(new URL('./show.html', import.meta.url), 'utf8').replace('<!--fonts-->', fonts) }));
  await page.goto(server.resolvedUrls.local[0] + 'qa/design-engine/show.html');
  await page.waitForFunction(() => window.api, null, { timeout: 20000 });
  await page.evaluate(() => window.api.fonts());
  const save = (name, url) => {
    writeFileSync(join(out, name), Buffer.from(url.split(',')[1], 'base64'));
    console.log(join(out, name));
  };
  if (covers) save('covers.jpg', await page.evaluate((list) => window.api.covers(list), covers.map((f) => JSON.parse(readFileSync(f, 'utf8')))));
  else if (find) {
    const list = await page.evaluate(() => window.api.find());
    writeFileSync(new URL('./faces/faces.json', import.meta.url), '[\n' + list.map((e) => ' ' + JSON.stringify(e)).join(',\n') + '\n]\n');
    for (const e of list) console.log(e.id, `${e.found.length} of ${e.people}`);
  } else if (old) {
    for (const id of old.split(',')) {
      const r = await page.evaluate(([i, z]) => window.api.old(i, z), [id, k]);
      save(`${id}.jpg`, r.url);
      console.log(id, r.hash);
    }
  } else {
    const name = basename(files[0], '.json');
    if (keep) save(`${name}-keep${keep.join('')}${flag('plain-set') ? '-plain' : ''}.jpg`, await page.evaluate(([d, o, z]) => window.api.other(d, o, z), [design, { keep, set: flag('plain-set') ? 'plain' : 'en' }, k]));
    else if (bodies || flag('one')) save(`${name}-${bodies ?? 'one'}.jpg`, await page.evaluate(([d, o, z]) => window.api.other(d, o, z), [design, { bodies, one: flag('one') }, k]));
    else if (flag('found')) for (const l of await page.evaluate((d) => window.api.plainFaces(d), design)) console.log(l);
    else if (flag('no-finder')) {
      await page.evaluate(() => void (window.facesMode = 'off'));
      save(`${name}-plain-nofinder.jpg`, await page.evaluate(([d, z]) => window.api.show(d, 'plain', z), [design, k]));
    } else for (const set of only ? [only] : flag('faces') ? ['faces'] : ['en', 'hindi', 'plain', 'faces']) save(`${name}${set === 'en' ? '' : '-' + set}.jpg`, await page.evaluate(([d, s, z]) => window.api.show(d, s, z), [design, set, k]));
    for (const line of await page.evaluate((d) => window.api.notes(d), design)) console.log('note:', line);
    if (flag('alone')) console.log('pixels that differ when a slide is drawn alone:', await page.evaluate(([d, s, b]) => window.api.alone(d, s, b), [design, flag("faces") ? "faces" : only === "plain" ? "plain" : "en", bodies]));
  }
} catch (e) {
  failed = true;
  console.log(String(e.message).split('\n')[0]);
} finally {
  await browser.close();
  await server.close();
}
process.exit(failed ? 1 : 0);
