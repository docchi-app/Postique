#!/usr/bin/env node
/*
 * Drafts AC9 (zero new network hosts) and the static half of AC10 (no notification plugin code in the web build).
 *
 *   AC9 static   every http(s) host named in any file of the feature build's dist that is not in the main build's dist (expect none);
 *                no fetch( / XMLHttpRequest / sendBeacon / WebSocket / EventSource in src/drafts/*.ts, Settings, DraftRow, CapPicker, undoToast
 *   AC9 runtime  every request host (Playwright 'request' event, also websockets) while the feature build goes through Home, open template,
 *                add photos, edit, Back, restore, Settings, Settings > Drafts, delete / Undo, export; and the main build through the steps it has
 *                (no drafts-only steps). Hosts only in the feature run (and not in the main run) must be none.
 *   AC10 static  counts in dist for local-notifications, LocalNotifications, scheduleNotification, Notification.requestPermission, new Notification(
 *                (expect 0), and package.json has no @capacitor/local-notifications
 *
 *   URL=http://localhost:4181 MAIN_URL=http://localhost:4182 DIST_FEAT=/tmp/pqB-dist DIST_MAIN=/tmp/pqMain-dist node qa/drafts-net.mjs
 *   (without MAIN_URL the runtime half is only reported for the feature build; without DIST_* the static dist scan is skipped)
 */
import fs from 'node:fs';
import path from 'node:path';
import { launch, makeChecker, openCard, photos, readDb } from './drafts-lib.mjs';
import { anyway } from './anyway.mjs';

const URL = process.env.URL || 'http://localhost:4173';
const MAIN_URL = process.env.MAIN_URL || '';
const DIST_FEAT = process.env.DIST_FEAT || '';
const DIST_MAIN = process.env.DIST_MAIN || '';
const root = path.resolve(import.meta.dirname, '..');
const { st, check } = makeChecker();

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
const read = (f) => fs.readFileSync(f).toString('latin1');
const hostsIn = (dir) => {
  const set = new Set();
  for (const f of walk(dir)) for (const m of read(f).matchAll(/https?:\/\/[a-zA-Z0-9.-]+/g)) set.add(m[0]);
  return set;
};
const countIn = (dir, needle) => walk(dir).reduce((n, f) => n + read(f).split(needle).length - 1, 0);

// ── static: hosts in dist
if (DIST_FEAT && DIST_MAIN) {
  const a = hostsIn(DIST_FEAT);
  const b = hostsIn(DIST_MAIN);
  const extra = [...a].filter((h) => !b.has(h));
  check('AC9 static: no host in the feature dist that is not in main dist', extra.length === 0, `feature ${a.size} hosts, main ${b.size}${extra.length ? ', NEW: ' + extra.join(' ') : ''}`);
  console.log('     hosts (both builds): ' + [...a].sort().join(' '));
  // Network APIs in the bundles: informational, compared with main (a library may carry them).
  for (const needle of ['sendBeacon', 'WebSocket', 'XMLHttpRequest', 'EventSource', 'fetch(']) {
    const x = countIn(DIST_FEAT, needle);
    const y = countIn(DIST_MAIN, needle);
    check(`AC9 static: "${needle}" occurs no more often in the feature dist than in main`, x <= y, `feature ${x}, main ${y}`);
  }
  // AC10
  for (const needle of ['local-notifications', 'LocalNotifications', 'scheduleNotification', 'Notification.requestPermission', 'new Notification(']) {
    const x = countIn(DIST_FEAT, needle);
    const y = countIn(DIST_MAIN, needle);
    check(`AC10 dist has no "${needle}"`, x === 0, `feature ${x}, main ${y}`);
  }
} else console.log('skip static dist scan (set DIST_FEAT and DIST_MAIN)');

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const deps = { ...pkg.dependencies, ...pkg.devDependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies };
check('AC10 package.json has no @capacitor/local-notifications', !('@capacitor/local-notifications' in deps) && !/local-notifications/.test(JSON.stringify(pkg)));
const lock = fs.existsSync(path.join(root, 'package-lock.json')) ? fs.readFileSync(path.join(root, 'package-lock.json'), 'utf8') : '';
check('AC10 package-lock.json has no local-notifications', !/local-notifications/.test(lock));

// ── static: sources of the feature
const srcFiles = [...fs.readdirSync(path.join(root, 'src/drafts')).filter((f) => f.endsWith('.ts')).map((f) => 'src/drafts/' + f), 'src/ui/Settings.tsx', 'src/ui/DraftRow.tsx', 'src/ui/CapPicker.tsx', 'src/ui/undoToast.ts'];
const noComments = (t) => t.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' ')).replace(/(^|[^:])\/\/.*$/gm, '$1');
const apis = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|importScripts|https?:\/\//;
let hits = [];
for (const f of srcFiles) {
  const t = fs.readFileSync(path.join(root, f), 'utf8');
  const code = noComments(t).split('\n');
  code.forEach((l, i) => apis.test(l) && hits.push(`${f}:${i + 1}: ${l.trim().slice(0, 80)}`));
}
check(`AC9 static: no fetch / XMLHttpRequest / sendBeacon / WebSocket / EventSource / URL literal in ${srcFiles.length} drafts source files (comments ignored)`, hits.length === 0, hits.join(' | '));
const inComments = srcFiles.flatMap((f) => fs.readFileSync(path.join(root, f), 'utf8').split('\n').map((l, i) => [f, i + 1, l]).filter(([, , l]) => /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket/.test(l) && /(\/\/|\*)/.test(l)));
if (inComments.length) console.log('     (only in comments: ' + inComments.map(([f, n]) => f + ':' + n).join(', ') + ')');

// ── runtime
async function flow(url, feature) {
  const L = await launch({ w: 390, h: 844, dpr: 1 });
  const p = L.page;
  const ws = [];
  p.on('websocket', (w) => ws.push(w.url()));
  const nonHttp = {};
  p.on('request', (r) => {
    const proto = r.url().split(':')[0];
    if (!/^https?$/.test(proto)) nonHttp[proto] = (nonHttp[proto] || 0) + 1;
  });
  const steps = [];
  let before = new Set();
  const step = async (name, fn) => {
    try {
      await fn();
    } catch (e) {
      steps.push({ name, err: String(e).slice(0, 100), added: [] });
      return;
    }
    await p.waitForTimeout(400);
    const added = [...L.hosts].filter((h) => !before.has(h));
    before = new Set(L.hosts);
    steps.push({ name, added });
  };
  const discardIfAsked = async () => {
    // Main build: Back after an edit asks "Discard?" (the secondary button leaves).
    if (await p.locator('.note-wrap .note').count()) await p.locator('.note .secondary').click();
  };
  const addAndEdit = async () => {
    await openCard(p, 'Album pages'); // the card that leads Home has no text field to fill
    await p.locator('input[type=file][multiple]').first().setInputFiles(photos.slice(0, 4));
    await p.waitForTimeout(2000);
    await p.locator('.v2-bar .v2-tool:nth-child(2)').click();
    await p.waitForTimeout(400);
    await p.locator('.a-sheet .fields input[data-key]').first().fill('hello there');
    await p.waitForTimeout(1500);
  };
  const exportFiles = async () => {
    await p.locator('.v2-top .v2-preview').click();
    await p.waitForTimeout(800);
    const dl = p.waitForEvent('download', { timeout: 90000 }).catch(() => null);
    await p.locator('.pv-actions .primary').click();
    await anyway(p);
    // The sheet makes the files and downloads them by itself. A MAIN_URL from before that still asks what to make first.
    await p.waitForSelector('.sheet-body .result, .sheet-body button.kind', { timeout: 90000 });
    if (await p.locator('.sheet-body button.kind').count()) {
      const vid = p.locator('button.kind.tick[aria-checked=true]', { hasText: 'Swipe video' });
      if (await vid.count()) await vid.click(); // slides only: the video encoder is slow and not the point here
      await p.locator('.sheet-body .primary.wide').click();
      await p.waitForSelector('.sheet-body .result', { timeout: 90000 });
      await p.locator('.sheet-body .secondary.wide').click();
    }
    await dl;
    await p.waitForTimeout(4500); // the downloads go one after another
  };
  await step('Home', async () => {
    await p.goto(url);
    await p.waitForSelector('.grid .card');
    await p.waitForTimeout(800);
  });
  await step('open template + add photos + edit', addAndEdit);
  await step('Back', async () => {
    await p.locator('.v2-top .v2-back').click();
    await p.waitForTimeout(800);
    await discardIfAsked();
    await p.waitForSelector('.grid .card');
  });
  if (feature) {
    await step('restore (Continue editing)', async () => {
      await p.locator('.dr .dc-open').first().click();
      await p.waitForSelector('.editor.v2 .a-sheet', { timeout: 20000 });
      await p.waitForTimeout(2000);
    });
    await step('Back (silent save)', async () => {
      await p.locator('.v2-top .v2-back').click();
      await p.waitForSelector('.grid .card');
      await p.waitForTimeout(800);
    });
    await step('Settings', async () => {
      await p.locator('.gb').click();
      await p.waitForSelector('.settings');
      await p.waitForTimeout(600);
    });
    await step('Settings > Drafts', async () => {
      await p.locator('.setrow').first().click();
      await p.waitForSelector('.dm-list, .dm-empty');
      await p.waitForTimeout(800);
      await p.locator('.st-top .ib').click();
      await p.waitForTimeout(400);
      await p.locator('.st-top .ib').click();
      await p.waitForSelector('.grid .card');
    });
    await step('delete + Undo', async () => {
      await p.locator('.dr .dc-m').first().click();
      await p.locator('.dc-menu [role=menuitem]').first().click();
      await p.waitForTimeout(800);
      await p.locator('.undo-toast.show button').click();
      await p.waitForTimeout(800);
    });
    await step('restore + export', async () => {
      await p.locator('.dr .dc-open').first().click();
      await p.waitForSelector('.editor.v2 .a-sheet', { timeout: 20000 });
      await p.waitForTimeout(2000);
      await exportFiles();
    });
    await step('Back + delete (committed)', async () => {
      await p.goto(url);
      await p.waitForSelector('.dr .dc-m');
      await p.locator('.dr .dc-m').first().click();
      await p.locator('.dc-menu [role=menuitem]').first().click();
      await p.waitForTimeout(5800);
    });
  } else {
    await step('open template + add photos + export (main)', async () => {
      await addAndEdit();
      await exportFiles();
    });
  }
  const dbn = feature ? (await readDb(p).catch(() => ({ drafts: [] }))).drafts.length : null;
  const res = { hosts: [...L.hosts].sort(), steps, ws, nonHttp, errors: L.errors, dbn };
  await L.close();
  return res;
}

const fres = await flow(URL, true);
const origin = new globalThis.URL(URL).host;
console.log('     feature steps: ' + fres.steps.map((s) => `${s.name}${s.err ? ' [ERR ' + s.err + ']' : ''}${s.added.length ? ' +' + s.added.filter((h) => h !== origin).join(',') : ''}`).join(' | '));
console.log('     feature hosts: ' + fres.hosts.join(' '));
check('AC9 runtime: every feature step ran (Home..export)', fres.steps.every((s) => !s.err), fres.steps.filter((s) => s.err).map((s) => s.name + ': ' + s.err).join('; '));
check('AC9 runtime: no websocket opened (feature)', fres.ws.length === 0, fres.ws.join(','));
check('AC9 runtime: 0 console errors (feature)', fres.errors.length === 0, fres.errors.slice(0, 2).join(' | '));
if (MAIN_URL) {
  const mres = await flow(MAIN_URL, false);
  const morigin = new globalThis.URL(MAIN_URL).host;
  console.log('     main hosts:    ' + mres.hosts.join(' '));
  const norm = (h, o) => (h === o ? 'ORIGIN' : h);
  const fset = new Set(fres.hosts.map((h) => norm(h, origin)));
  const mset = new Set(mres.hosts.map((h) => norm(h, morigin)));
  const extra = [...fset].filter((h) => !mset.has(h));
  check('AC9 runtime: no request host in the feature run that the main run did not use', extra.length === 0, `feature ${fset.size} hosts (incl. own origin), main ${mset.size}${extra.length ? ', NEW: ' + extra.join(' ') : ''}`);
  check('AC9 runtime: main run had no websocket either', mres.ws.length === 0);
  console.log(`     non-http request schemes: feature ${JSON.stringify(fres.nonHttp)} main ${JSON.stringify(mres.nonHttp)}`);
}
console.log(`${st.bad ? 'FAIL' : 'ok  '} drafts-net: ${st.n - st.bad}/${st.n} checks`);
process.exit(st.bad ? 1 : 0);
