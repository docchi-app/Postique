// Job 2b/2c of review 4: a draft saved on MAIN opens and exports the same on the BRANCH. One small server on one port swaps the build under the same
// origin; the profile main saved is copied, so main (twice: the control) and the branch each open the very same draft.
//   MAIN=<dist> BRANCH=<dist> PORT=4201 OUT=dir node qa/smooth-review/kept.mjs album|sealine|words|scrapbook|fresh-album|fresh-dabba …
import '../shell-on.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { launch, readDb, throughPage, tmpProfile } from '../drafts-lib.mjs';
import { addPhotosFrom, backToHome, openDraftCard, pickFilter, seedRandom, settle, setWord, summary, useTool } from '../drafts-ui.mjs';
import { anyway } from '../anyway.mjs';
const { MAIN, BRANCH, PORT = 4201, OUT = 'kept' } = process.env;
const url = `http://localhost:${PORT}/`, sha = (b) => createHash('sha256').update(b).digest('hex').slice(0, 16);
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2', wasm: 'application/wasm' };
let dist = MAIN;
http.createServer((q, r) => {
  let f = path.join(dist, decodeURIComponent(new URL(q.url, url).pathname)); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, b) => (e ? r.writeHead(404).end() : r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'no-store' }).end(b)));
}).listen(+PORT);
const CASES = {
  album: { id: 'w5-album', photos: 10 },
  sealine: { id: 'd-sea-line-b', photos: 9 },
  words: { id: 'd-dabba', photos: 7, edit: true },
  scrapbook: { id: 'w1-scrapbook', photos: 5, edit: true },
  'fresh-album': { id: 'w5-album', photos: 8, fresh: true },
  'fresh-dabba': { id: 'd-dabba', photos: 7, fresh: true },
};
const open = async (dir) => { const L = await launch({ dir, w: 390, h: 844, dpr: 2, reduce: true, init: seedRandom }); await L.page.goto(url); await L.page.waitForSelector('.grid .card'); await L.page.waitForTimeout(700); return L; };
async function make(page, c) {
  await page.locator(`.grid .card[data-tid="${c.id}"]`).first().click();
  await throughPage(page); await page.waitForSelector('.editor.v2 .a-sheet'); await page.waitForTimeout(1200);
  await addPhotosFrom(page, c.photos, 5);
  if (!c.edit) return '';
  await pickFilter(page, 2);
  await useTool(page, 'words');
  const key = await page.locator('.fields input[data-key], .fields textarea[data-key]').first().getAttribute('data-key');
  await setWord(page, key, 'Kept words 42');
  await page.locator(`.fields [data-key="${key}"]`).first().focus();
  const turn = page.locator('.w-turn input');
  const turns = await turn.waitFor({ timeout: 4000 }).then(() => true, () => false); // words of some templates cannot be turned
  if (turns) await turn.fill('17'); await page.waitForTimeout(500);
  return `${key} turned ${turns ? await turn.inputValue() : 'NOT (this template has no turning)'}, filter ${JSON.stringify((await page.evaluate(() => document.querySelector('.v2-sub')?.textContent)) ?? '')}`;
}
async function save(page) {
  const got = []; page.on('download', (d) => got.push(d));
  await page.locator('.v2-top .v2-preview').click(); await page.locator('.pv-actions').waitFor(); await page.waitForTimeout(1200);
  await page.locator('.pv-actions button.primary').click(); await anyway(page);
  await page.locator('.sheet .result').waitFor({ timeout: 100000 });
  for (let n = -1; n !== got.length || !got.length; ) { n = got.length; await page.waitForTimeout(2000); }
  return (await Promise.all(got.map(async (d) => ({ name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path()) })))).sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
}
const far = (page, a, b) => page.evaluate(async ([a, b]) => {
  const px = async (s) => { const i = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + s)).blob()); const g = new OffscreenCanvas(i.width, i.height).getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, i.width, i.height); };
  const p = await px(a), q = await px(b); if (p.width !== q.width || p.height !== q.height) return 'size';
  let n = 0, max = 0; for (let i = 0; i < p.data.length; i++) { const e = Math.abs(p.data[i] - q.data[i]); if (e) n++, (max = Math.max(max, e)); } return `${n} values, largest ${max}`;
}, [a.toString('base64'), b.toString('base64')]);
const bad = [];
for (const name of process.argv.slice(2)) {
  const c = CASES[name], runs = [['main', MAIN], ['main again', MAIN], ['branch', BRANCH]], res = [];
  let kept, note = '', saved = '';
  if (!c.fresh) {
    dist = MAIN; kept = tmpProfile('kept'); const L = await open(kept);
    note = await make(L.page, c); await L.page.waitForTimeout(1500); await backToHome(L.page); await L.page.waitForTimeout(800);
    const db = await readDb(L.page); saved = `${db.drafts.length} draft, ${db.photos.length} photos, json ${sha(db.drafts[0].json)}`; await L.close();
  }
  for (const [who, d] of runs) {
    dist = d; const dir = tmpProfile('run'); if (kept) fs.cpSync(kept, dir, { recursive: true });
    const L = await open(dir); const js = await L.page.evaluate(() => [...document.scripts].map((s) => s.src).find((s) => /index-/.test(s))?.split('/').pop());
    const before = kept ? sha((await readDb(L.page)).drafts[0].json) : '';
    if (kept) await openDraftCard(L.page); else await make(L.page, c);
    // How it opens: photo count, slides, tool and sheet, and the settled picture in the editor.
    const looks = sha(JSON.stringify(await summary(L.page))) + ' ' + ((await settle(L.page)) < 0 ? 'never settled' : sha(await L.page.evaluate(() => document.querySelector('.v2-prev .preview canvas').toDataURL())));
    if ((res.looks ??= looks) !== looks) bad.push(`${name} ${who} opens differently`);
    const files = await save(L.page); res.push(files);
    const same = files.filter((f, i) => res[0][i] && f.name === res[0][i].name && f.bytes.equals(res[0][i].bytes)).length;
    console.log(`${name} ${who} (${js}) draft ${before} opens as ${looks}: ${files.length} files ${files.map((f) => sha(f.bytes).slice(0, 6)).join(' ')}; same bytes as first main ${same}/${res[0].length}; errors ${L.errors.length} ${L.errors[0] || ''}`);
    if (same !== files.length || files.length !== res[0].length) { bad.push(`${name} ${who}`); for (let i = 0; i < files.length; i++) if (res[0][i] && !files[i].bytes.equals(res[0][i].bytes) && /jpe?g|png/.test(files[i].name)) console.log('   ', files[i].name, await far(L.page, res[0][i].bytes, files[i].bytes)); }
    fs.mkdirSync(`${OUT}/${name}-${who.replace(' ', '-')}`, { recursive: true }); for (const f of files) fs.writeFileSync(`${OUT}/${name}-${who.replace(' ', '-')}/${f.name}`, f.bytes);
    await L.close(); fs.rmSync(dir, { recursive: true, force: true });
  }
  if (kept) console.log(`${name}: kept on main: ${saved}; ${note}`), fs.rmSync(kept, { recursive: true, force: true });
}
console.log(bad.length ? 'DIFFERENT: ' + bad.join(', ') : 'ALL THE SAME'); process.exit(bad.length ? 1 : 0);
