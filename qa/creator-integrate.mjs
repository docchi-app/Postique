#!/usr/bin/env node
/*
 * Creator R1: the whole integration checklist in one run, one suite at a time (never two at once), on the CURRENT checkout (the integration branch):
 *   1 tsc   2 build (web + native)   3 same.mjs flag off incl. the Personal editor at both detents (vs BASE)   4 creator-b0 contract smoke
 *   5 creator-check (every option × 3 kits × formats + long names)   6 creator-diff sheets   7 creator-colour unit tests   8 creator-a (kit, setup, Home, Today) at 390x844 en + 360x640 hi
 *   9 creator-feed (scroll budget)   10 creator-share* (whatever qa/creator-share*.mjs exist)   11 b2 (B2's unit maths + pre-flight)   12 x1 (B1's X1 sweep, qa/b1/x1.mjs)
 *   13 back (android-back rules, built site)   14 sheet-sweep (+ a warning while it is not yet at 360x640 / keyboard)
 *
 *   node qa/creator-integrate.mjs [--base <ref, default: merge-base with origin/main>] [--out qa-out/integrate] [--only tsc,build,same,...] [--skip same,feed]
 * Needs: node_modules installed, playwright (global /opt/node22 or local), git history for --base. Exit 1 when any step fails. Results: OUT/summary.md + one log per step.
 */
import { spawn, execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => (process.argv.includes('--' + n) ? process.argv[process.argv.indexOf('--' + n) + 1] : d);
// The commit the branch left main from: same.mjs compares against it, so work that landed on main since is not counted as a difference.
const BASE = arg('base', execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], { cwd: root, encoding: 'utf8' }).trim());
const OUT = path.resolve(arg('out', 'qa-out/integrate'));
const only = (arg('only', '') || '').split(',').filter(Boolean);
const skip = (arg('skip', '') || '').split(',').filter(Boolean);
fs.mkdirSync(OUT, { recursive: true });

const P = { devHead: 5199, devBase: 5198, prevHead: 4176, prevBase: 4175, native: 4180 };
const bg = [];
const VITE_BIN = path.join(root, 'node_modules/vite/bin/vite.js');
const VITE = process.execPath;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
let baseDir = null;

function run(name, cmd, args, { env = {}, cwd = root, timeout = 20 * 60e3 } = {}) {
  const log = path.join(OUT, name + '.log');
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd, env: { ...process.env, ...env }, encoding: 'utf8', timeout, maxBuffer: 1 << 28 });
  fs.writeFileSync(log, `$ ${cmd} ${args.join(' ')}\n${r.stdout ?? ''}\n${r.stderr ?? ''}\n`);
  return { ok: r.status === 0, secs: Math.round((Date.now() - t0) / 1000), log, out: (r.stdout ?? '') + (r.stderr ?? '') };
}
function serve(cmd, args, cwd, port) {
  const p = spawn(cmd, args, { cwd, stdio: 'ignore', detached: false });
  bg.push(p);
  return waitUp(port);
}
async function waitUp(port) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/`)).ok) return true;
    } catch {
      /* not yet */
    }
    await sleep(500);
  }
  throw new Error('server on ' + port + ' did not start');
}
const wanted = (n) => (!only.length || only.includes(n)) && !skip.includes(n);
const record = (name, r, note = '') => {
  results.push({ name, status: r === 'SKIP' ? 'SKIP' : r.ok ? 'PASS' : 'FAIL', secs: r === 'SKIP' ? 0 : r.secs, note: note || (r === 'SKIP' ? '' : r.ok ? '' : 'see ' + path.basename(r.log)) });
  const x = results.at(-1);
  console.log(`${x.status.padEnd(5)} ${name.padEnd(18)} ${String(x.secs).padStart(4)} s  ${x.note}`);
};
const step = (name, fn) => {
  if (!wanted(name)) return record(name, 'SKIP', 'not selected');
  return fn();
};
const tail = (r, re) => (r.out.match(re) ?? [''])[0].slice(0, 120);

try {
  const HEAD = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: root, encoding: 'utf8' }).trim();
  console.log(`Creator integration run on ${HEAD} vs ${BASE}, logs in ${OUT}\n`);

  await step('tsc', () => record('tsc', run('tsc', 'npx', ['tsc', '-b'])));
  await step('build', () => {
    const a = run('build-web', 'npm', ['run', 'build']);
    const b = a.ok ? run('build-native', 'npm', ['run', 'build:native'], { env: { PQ_COMMIT_TIME: '1' } }) : a;
    record('build', { ok: a.ok && b.ok, secs: a.secs + b.secs, log: b.log });
  });

  // Servers: head dev (harness, creator pages) + head preview (built site); the base ones only when same.mjs runs.
  const needDev = ['same', 'b0', 'check', 'diff', 'a', 'share', 'b2', 'x1', 'music'].some(wanted);
  if (needDev) await serve(VITE, [VITE_BIN, '--port', String(P.devHead), '--strictPort', '--host', '127.0.0.1'], root, P.devHead);
  const URL_DEV = `http://127.0.0.1:${P.devHead}`;

  await step('same', async () => {
    baseDir = path.join(os.tmpdir(), 'creator-integrate-base-' + process.pid);
    execFileSync('git', ['worktree', 'add', '-f', '--detach', baseDir, BASE], { cwd: root, stdio: 'ignore' });
    fs.symlinkSync(path.join(root, 'node_modules'), path.join(baseDir, 'node_modules'));
    const bb = run('same-base-build', process.execPath, [VITE_BIN, 'build'], { cwd: baseDir });
    if (!bb.ok) return record('same', bb);
    await serve(VITE, [VITE_BIN, '--port', String(P.devBase), '--strictPort', '--host', '127.0.0.1'], baseDir, P.devBase);
    await serve(VITE, [VITE_BIN, 'preview', '--port', String(P.prevBase), '--strictPort', '--host', '127.0.0.1'], baseDir, P.prevBase);
    await serve(VITE, [VITE_BIN, 'preview', '--port', String(P.prevHead), '--strictPort', '--host', '127.0.0.1'], root, P.prevHead);
    const r = run('same', 'node', ['qa/same.mjs'], {
      env: { URL_A: `http://127.0.0.1:${P.devBase}`, URL_B: URL_DEV, SITE_A: `http://127.0.0.1:${P.prevBase}`, SITE_B: `http://127.0.0.1:${P.prevHead}` },
    });
    record('same', r, r.ok ? tail(r, /personal editor[^\n]*/) : 'see same.log');
  });
  // The preview of the head build also serves creator-feed and back.
  if ((wanted('feed') || wanted('back')) && !wanted('same')) await serve(VITE, [VITE_BIN, 'preview', '--port', String(P.prevHead), '--strictPort', '--host', '127.0.0.1'], root, P.prevHead);

  await step('b0', () => record('b0', run('b0', 'node', ['qa/creator-b0.mjs'], { env: { URL: URL_DEV } })));
  await step('check', () => {
    const r = run('check', 'node', ['qa/creator-check.mjs'], { env: { URL: URL_DEV } });
    record('check', r, tail(r, /\d+\/\d+ pass in [\d.]+ s/));
  });
  await step('diff', () => {
    const r = run('diff', 'node', ['qa/creator-diff-docs.mjs'], { env: { URL: URL_DEV, OUT: path.join(OUT, 'diff-sheets') } });
    record('diff', r, r.ok ? tail(r, /\d+ diff sheets/) : '');
  });
  await step('colour', () => {
    if (!fs.existsSync(path.join(root, 'qa/creator-colour.test.mjs'))) return record('colour', 'SKIP', 'no qa/creator-colour.test.mjs on this branch');
    record('colour', run('colour', 'node', ['--import', './qa/ts-resolve.mjs', '--test', 'qa/creator-colour.test.mjs']));
  });
  await step('a', () => {
    if (!fs.existsSync(path.join(root, 'qa/creator-a.mjs'))) return record('a', 'SKIP', 'no qa/creator-a.mjs on this branch');
    const runs = [
      ['390x844', 'en'],
      ['360x640', 'hi'],
    ].map(([size, lang]) => run('a-' + size + '-' + lang, 'node', ['qa/creator-a.mjs'], { env: { URL: URL_DEV + '/', SIZE: size, LANG_APP: lang, SHOTS: path.join(OUT, 'a-shots-' + size + '-' + lang) } }));
    record('a', { ok: runs.every((x) => x.ok), secs: runs.reduce((n, x) => n + x.secs, 0), log: (runs.find((x) => !x.ok) ?? runs[0]).log });
  });
  await step('feed', () => {
    if (!fs.existsSync(path.join(root, 'qa/creator-feed.mjs'))) return record('feed', 'SKIP', 'no qa/creator-feed.mjs on this branch');
    record('feed', run('feed', 'node', ['qa/creator-feed.mjs'], { env: { URL: `http://127.0.0.1:${P.prevHead}/` } }));
  });
  await step('share', () => {
    const files = fs.readdirSync(path.join(root, 'qa')).filter((f) => /^creator-share.*\.mjs$/.test(f));
    if (!files.length) return record('share', 'SKIP', 'no qa/creator-share*.mjs on this branch');
    const runs = files.map((f) => run(f.replace('.mjs', ''), 'node', ['qa/' + f], { env: { URL: URL_DEV + '/' } }));
    record('share', { ok: runs.every((x) => x.ok), secs: runs.reduce((n, x) => n + x.secs, 0), log: (runs.find((x) => !x.ok) ?? runs[0]).log });
  });
  await step('b2', () => {
    if (!fs.existsSync(path.join(root, 'qa/creator-b2-unit.mjs'))) return record('b2', 'SKIP', 'no B2 scripts on this branch');
    // B2's pre-flight draws with the mockups' own photos and fonts: take them from the design branch into a temp dir.
    const mock = fs.mkdtempSync(path.join(os.tmpdir(), 'creator-mock-'));
    const tar = execFileSync('git', ['archive', 'origin/design/business-templates', 'docs/team/mockups/business/templates/_renderer'], { cwd: root, maxBuffer: 1 << 30 });
    execFileSync('tar', ['-x', '-C', mock], { input: tar });
    const runs = [run('b2-unit', 'node', ['qa/creator-b2-unit.mjs']), run('b2-check', 'node', ['qa/creator-b2-check.mjs'], { env: { URL: URL_DEV, MOCK: path.join(mock, 'docs/team/mockups/business/templates') } })];
    record('b2', { ok: runs.every((x) => x.ok), secs: runs.reduce((n, x) => n + x.secs, 0), log: (runs.find((x) => !x.ok) ?? runs[0]).log });
  });
  await step('x1', () => {
    if (!fs.existsSync(path.join(root, 'qa/b1/x1.mjs'))) return record('x1', 'SKIP', 'no qa/b1/x1.mjs on this branch');
    record('x1', run('x1', 'node', ['qa/b1/x1.mjs', path.join(OUT, 'x1-shots')], { env: { URL: URL_DEV }, timeout: 40 * 60e3 }));
  });
  await step('music', () => {
    if (!fs.existsSync(path.join(root, 'qa/music-half.mjs'))) return record('music', 'SKIP', 'no qa/music-half.mjs on this branch');
    record('music', run('music-half', 'node', ['qa/music-half.mjs'], { env: { URL: URL_DEV } }));
  });
  await step('back', () => record('back', run('back', 'node', ['qa/back.mjs'], { env: { URL: `http://127.0.0.1:${P.prevHead}` } })));
  await step('sweep', () => {
    const src = fs.readFileSync(path.join(root, 'qa/sheet-sweep.mjs'), 'utf8');
    const r = run('sweep', 'node', ['qa/sheet-sweep.mjs', path.join(OUT, 'sweep')], { env: { DIST: 'dist-native', PORT: String(P.native) } });
    const gaps = [!/360,\s*640/.test(src) && '360x640', !/keyboard/i.test(src) && 'keyboard pass'].filter(Boolean);
    record('sweep', r, gaps.length ? `WARN sheet-sweep.mjs does not yet cover: ${gaps.join(', ')} (X1)` : 'Personal sheets; the Creator tools + keyboard are the x1 step');
  });
} finally {
  bg.forEach((p) => p.kill());
  if (baseDir) spawnSync('git', ['worktree', 'remove', '--force', baseDir], { cwd: root });
  const md = ['| step | result | secs | note |', '|---|---|---|---|', ...results.map((r) => `| ${r.name} | ${r.status} | ${r.secs} | ${r.note} |`)].join('\n');
  fs.writeFileSync(path.join(OUT, 'summary.md'), md + '\n');
  console.log('\n' + md);
}
process.exit(results.some((r) => r.status === 'FAIL') ? 1 : 0);
