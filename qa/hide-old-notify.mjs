#!/usr/bin/env node
/*
 * A Reel notification planned by the app BEFORE the update (a build of origin/main), tapped AFTER it (this branch, all three switches '0').
 * One browser profile and one address: main's app build is served first, plans the notifications, then this branch's build takes its place.
 *   draft  the nudge for an unfinished Flash-cut Reel: opens the person's own draft (old Reels stay openable) or Home, never an empty screen
 *   new    "Flash-cut Reel just dropped": Home, with no Reel on it
 * Each is tapped twice: on a cold start (the tap started the app) and warm (the app is on Home).
 *
 *   git worktree add <dir> origin/main; in both: PQ_LOG=1 PQ_COMMIT_TIME=1 npm run build:native
 *   MAIN_DIR=<main dist-native> [DIR=<branch dist-native>] [OUT=<screenshots>] node qa/hide-old-notify.mjs
 * Imports the fake phone (which brings shell-on with it): the switches are set to '0' for the branch below.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { makeChecker, seed } from './drafts-lib.mjs';
import { appHome, calls, deliver, fireTap, launchApp, leaveApp, retainTap } from './notify-mock.mjs';

const root = path.resolve(import.meta.dirname, '..');
const MAIN_DIR = process.env.MAIN_DIR;
const DIR = process.env.DIR || path.join(root, 'dist-native');
const OUT = process.env.OUT;
const PORT = +(process.env.PORT || 4176);
if (!MAIN_DIR) {
  console.error('MAIN_DIR=<dist-native of origin/main> is needed');
  process.exit(2);
}
if (OUT) fs.mkdirSync(OUT, { recursive: true });
const { st, check } = makeChecker();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* Not notify-mock's serve(): it reuses whatever already answers on the port, and its stop() leaves vite running behind npx. Here the build must change. */
const url = `http://localhost:${PORT}`;
const page0 = () => fetch(url).then((r) => r.text(), () => null);
async function serve(dir) {
  if ((await page0()) !== null) throw new Error(`port ${PORT} is already in use`);
  const p = spawn(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--outDir', path.resolve(dir), '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 60 && (await page0()) === null; i++) await sleep(500);
  const same = (await page0()) === fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const gone = new Promise((r) => p.once('exit', r));
  const stop = async () => (p.kill(), await gone);
  if (!same) {
    await stop();
    throw new Error(`${url} does not serve ${dir}`);
  }
  return { url, stop };
}

for (const [kind, when] of [['draft', 'cold'], ['draft', 'warm'], ['new', 'cold'], ['new', 'warm']]) {
  const name = `${kind} ${when}`;
  let server = await serve(MAIN_DIR);
  const L = await launchApp({ enabled: true });
  const { page, ctx, errors } = L;
  const logs = [];
  page.on('console', (m) => logs.push(m.text()));
  try {
    await appHome(page, server.url);
    if (kind === 'draft') await seed(page, [{ id: 'oldReel', tplId: 'flashcut', have: 3, total: 5, updatedAgo: 10 }]);
    await page.evaluate((k) => {
      localStorage.setItem('pq.notify.prefs.v1', JSON.stringify({ draft: k === 'draft', newDesigns: k === 'new', resetAt: 0 }));
      localStorage.setItem('pq.notify.ask.v1', JSON.stringify({ done: true }));
      // "new": the phone has seen every card but the Flash-cut Reel.
      if (k === 'new') {
        const key = Object.keys(localStorage).find((x) => /seen/i.test(x) && x.startsWith('pq.'));
        localStorage.setItem(key, JSON.stringify(JSON.parse(localStorage.getItem(key)).filter((id) => id !== 'flashcut')));
      }
    }, kind);
    await page.reload();
    await page.waitForSelector('.grid .card');
    await sleep(1500);
    await leaveApp(page);
    await sleep(2000);
    const item = (await calls(page, 'schedule')).flatMap((c) => c.options?.items ?? []).find((x) => x.kind === kind);
    check(`${name}: main plans it for a Reel`, !!item && (kind === 'draft' ? item.draftId === 'oldReel' && /Reel/.test(item.title) : item.ids?.[0] === 'flashcut' && /Reel/.test(item.body)), JSON.stringify(item));
    if (!item) continue;
    await deliver(page, item.id);
    const tap = { v: 1, id: item.id, kind, draftId: item.draftId, ids: item.ids };

    // The update: the same address now serves this branch, with Reels, music and Hindi off.
    await server.stop();
    server = await serve(DIR);
    await ctx.addInitScript(() => {
      for (const k of ['music', 'reels', 'hindi']) localStorage.setItem('postique.dev.' + k, '0');
    });
    const from = errors.length;
    if (when === 'cold') await retainTap(page, tap);
    await page.reload();
    if (when === 'warm') {
      await page.waitForSelector('.grid .card');
      await sleep(1500);
      await fireTap(page, tap);
    }
    await sleep(5000);
    const seen = await page.evaluate(() => ({
      switches: ['music', 'reels', 'hindi'].map((k) => localStorage.getItem('postique.dev.' + k)).join(''),
      editor: !!document.querySelector('.editor.v2'),
      sheet: !!document.querySelector('.editor.v2 .a-sheet'),
      cards: [...document.querySelectorAll('.grid .card .card-name')].map((e) => e.textContent),
      text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 2000),
    }));
    if (OUT) await page.screenshot({ path: path.join(OUT, name.replace(' ', '-') + '.png') });
    check(`${name}: the branch runs with all switches off`, seen.switches === '000', seen.switches);
    check(`${name}: not an empty screen`, seen.editor ? seen.sheet : seen.cards.length > 10, `editor ${seen.editor}, ${seen.cards.length} cards`);
    if (kind === 'draft') console.log(`     ${name}: lands on ${seen.editor ? 'the editor of the person’s own old draft' : 'Home'}; "${seen.text.slice(0, 160)}"`);
    else {
      check(`${name}: lands on Home`, !seen.editor && seen.cards.length > 10);
      const reel = [...seen.cards.filter((c) => /reel/i.test(c)), seen.text.match(/.{0,60}\breels?\b.{0,60}/i)?.[0]].filter(Boolean);
      check(`${name}: no Reel is offered`, reel.length === 0, reel.join(' | '));
    }
    const bad = errors.slice(from).filter((e) => !/Transition was skipped|Blocked call to navigator.vibrate/.test(e));
    check(`${name}: 0 page errors`, bad.length === 0, bad.join(' | ').slice(0, 300));
  } finally {
    await L.close();
    await server.stop();
  }
}
console.log(`\n${st.bad ? "FAIL" : "PASS"} hide-old-notify (${st.n - st.bad} of ${st.n})`);
process.exit(st.bad ? 1 : 0);
