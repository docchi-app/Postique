/*
 * Music W3a, Templates for this song (AC-A5) at 390x844 and 360x800, en + hi. Against a built site (npm run build && npx vite preview --port 4173).
 *   node qa/music-song.mjs
 * Expected Short / Long labels come from the real plan compiler (src/engine/beat/plan.ts, bundled with esbuild as in qa/beat.mjs).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'esbuild';
import { pathToFileURL } from 'node:url';
import { boot, FIX, index, makeChecker, openMusic } from './music-common.mjs';

const root = path.resolve(import.meta.dirname, '..');
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pq-plan-')), 'plan.mjs');
await build({ stdin: { contents: "export * from './src/engine/beat/plan';", resolveDir: root, loader: 'ts' }, bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error' });
const { compilePlan } = await import(pathToFileURL(out).href);
const SPEC = { cutEvery: { short: 2, long: 2 }, accents: 'bar', autoPref: 'flash' };
const expected = (e, len) => {
  const map = JSON.parse(fs.readFileSync(path.join(FIX, e.map), 'utf8'));
  const t = compilePlan(SPEC, len, { bpm: map.bpm, beats: map.beats.filter((b) => b >= e.hook - 1e-3) });
  return `${(t.frames / 30).toFixed(1)} s · ${t.bars * 4} beats`;
};
const hiExpected = (e, len) => expected(e, len).replace(' s · ', ' सेकंड · ').replace(' beats', ' बीट');

const { st, check } = makeChecker();
const CFGS = [
  { w: 390, h: 844, lang: 'en' },
  { w: 360, h: 800, lang: 'hi' },
];
const dhol = index.tracks.find((t) => t.id === 'punjabi-dhol-bounce');

for (const cfg of CFGS) {
  const tag = `${cfg.w}x${cfg.h} ${cfg.lang}`;
  const b = await boot({ ...cfg, tab: true });
  const { page } = b;
  const goSong = async (id) => {
    await page.locator(`.ms-row[data-song="own:${id}"] .ms-hit`).click();
    await page.waitForSelector('.ms-sheet');
    await page.waitForTimeout(500);
    await page.locator('.ms-sheet .primary.wide').click();
    await page.waitForSelector('.ms-song .rl-split', { timeout: 15000 });
    await page.waitForTimeout(500);
  };
  await goSong(dhol.id);
  const subs = await page.locator('.ms-song .rl-split button small').allInnerTexts();
  const want = cfg.lang === 'hi' ? hiExpected : expected;
  check(`[${tag}] Short label equals plan.ts for Dhol Bounce`, subs[0] === want(dhol, 'short'), `${subs[0]} vs ${want(dhol, 'short')}`);
  check(`[${tag}] Long label equals plan.ts`, subs[1] === want(dhol, 'long'), `${subs[1]} vs ${want(dhol, 'long')}`);
  check(`[${tag}] Long is enabled for a full-length song and no note shows`, !(await page.locator('.rl-split button:last-child').isDisabled()) && (await page.locator('.ms-note').count()) === 0);
  const nCards = await page.locator('.ms-tgrid .card').count();
  check(`[${tag}] the grid lists the beat templates, each with the "On the beat" badge`, nCards >= 2 && (await page.locator('.ms-tgrid .card-badge').count()) === nCards, nCards);
  const geo = await page.evaluate(() => [...document.querySelectorAll('.ms-tgrid .card-frame')].map((e) => e.getBoundingClientRect()).map((r) => [Math.round(r.width), Math.round(r.height)]));
  check(`[${tag}] cards are 9:16, 2 columns`, geo.every(([w, h]) => Math.abs(h / w - 16 / 9) < 0.03), JSON.stringify(geo));
  // song bar ▶ plays the reel section
  await page.locator('.ms-songbar .ms-pp').click();
  await page.waitForFunction(() => window.__pqMusic.player.state().playing && window.__pqMusic.player.state().tag === 'reel', null, { timeout: 8000 });
  check(`[${tag}] the song bar ▶ plays the song's Reel section on loop`, true);
  // pick the first card
  const tid = await page.locator('.ms-tgrid .card').first().getAttribute('data-tid');
  await page.locator('.ms-tgrid .card').first().click();
  await page.waitForSelector('.editor.v2', { timeout: 15000 });
  await page.waitForTimeout(800);
  // The new draft took the handoff (nothing is left pending) and opened on the Music tool with the song set.
  const left = await page.evaluate((id) => window.__pqMusic.handoff.takePendingReel(id), tid);
  const onTool = await page.locator('.v2-tool.on .lbl').innerText();
  const who = await page.locator('.mu-who b').innerText().catch(() => '');
  const title = cfg.lang === "hi" ? dhol.titleHi || dhol.title : dhol.title;
  check(`[${tag}] the editor gets the song: handoff taken, Music tool open, the song set`, left === null && /Music|संगीत/.test(onTool) && (who.startsWith(title) || who.startsWith(dhol.title)), `${JSON.stringify(left)} · ${onTool} · ${who}`);
  check(`[${tag}] opening the editor stopped the song`, await page.evaluate(() => window.__pqMusic.player.state().id === null));
  // back: editor -> Templates for this song -> Music
  // The editor closes its open tool sheet first (existing behaviour); then the next Back leaves it.
  for (let i = 0; i < 3 && (await page.locator('.editor.v2').count()); i++) {
    await page.evaluate(() => window.__capApp.backButton());
    await page.waitForTimeout(1400);
  }
  check(`[${tag}] Back from the editor returns to Templates for this song`, (await page.locator('.ms-song .rl-split').count()) === 1 && (await page.locator('.ms-tab').evaluate((e) => e.hidden)));
  await page.evaluate(() => window.__capApp.backButton());
  await page.waitForTimeout(900);
  check(`[${tag}] ...then to Music, segment and list kept`, (await page.locator('.ms-tab:not([hidden]) .ms-row').count()) === index.tracks.length);
  await b.close();
}

// a 14 s song: Long is off, with the note
{
  const short = JSON.parse(JSON.stringify(index));
  short.tracks.find((t) => t.id === dhol.id).length = 14;
  const b = await boot({ tab: true, indexBody: short });
  const { page } = b;
  await page.locator(`.ms-row[data-song="own:${dhol.id}"] .ms-hit`).click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(500);
  await page.locator('.ms-sheet .primary.wide').click();
  await page.waitForSelector('.ms-song .rl-split', { timeout: 15000 });
  await page.waitForTimeout(400);
  const lastDisabled = await page.locator('.rl-split button:last-child').isDisabled();
  const subs = await page.locator('.ms-song .rl-split button small').allInnerTexts();
  const note = await page.locator('.ms-note').innerText().catch(() => '');
  check('a 14 s song: Long is disabled and says "Song too short"', lastDisabled && subs[1] === 'Song too short', subs.join(' | '));
  check('a 14 s song: the note says only Short works', /0:14/.test(note) && /only Short works/.test(note), note);
  await page.locator('.rl-split button:last-child').click({ force: true }).catch(() => undefined);
  await page.waitForTimeout(300);
  check('a 14 s song: Short stays selected after tapping Long', (await page.locator('.rl-split button.on b').innerText()) === 'Short');
  await b.close();
}
// A song-first open that Back drops while the photos load must not make the next Reel open on the Music tool (review fix: the musicFirst flag).
{
  const b = await boot({ tab: true });
  const { page } = b;
  await page.locator(`.ms-row[data-song="own:${dhol.id}"] .ms-hit`).click();
  await page.waitForSelector('.ms-sheet');
  await page.waitForTimeout(500);
  await page.locator('.ms-sheet .primary.wide').click();
  await page.waitForSelector('.ms-song .ms-tgrid .card', { timeout: 15000 });
  await page.waitForTimeout(400);
  const tid = await page.locator('.ms-tgrid .card').first().getAttribute('data-tid');
  // Sample photos answer slowly, so the editor is still loading when Back comes.
  await b.ctx.route('**/samples/**', async (r) => (await new Promise((ok) => setTimeout(ok, 2500)), r.continue()));
  await page.locator('.ms-tgrid .card').first().click();
  await page.waitForTimeout(150);
  await page.evaluate(() => window.__capApp.backButton());
  await page.waitForTimeout(3500);
  const dropped = (await page.locator('.editor.v2').count()) === 0;
  await b.ctx.unroute('**/samples/**');
  // Templates for this song -> Music -> Templates, then the same Reel from Home.
  for (let i = 0; i < 2 && (await page.locator('.ms-song, .ms-tab:not([hidden])').count()); i++) {
    await page.evaluate(() => window.__capApp.backButton());
    await page.waitForTimeout(900);
  }
  await page.locator(`.card[data-tid="${tid}"], [data-tid="${tid}"]`).first().click();
  await page.waitForSelector('.editor.v2', { timeout: 15000 });
  await page.waitForTimeout(800);
  const onTool = await page.locator('.v2-tool.on .lbl').innerText();
  check('a song-first open dropped by Back leaves no Music-first behind: the next Reel from Home opens on Photos', dropped && !/Music|संगीत/.test(onTool), `dropped ${dropped} · ${onTool}`);
  await b.close();
}
console.log(st.bad ? `\n${st.bad} of ${st.n} FAILED` : `\nall ${st.n} passed`);
process.exit(st.bad ? 1 : 0);
