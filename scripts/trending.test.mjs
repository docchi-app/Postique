// node --test scripts/trending.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { CFG, rank, validFile } from './trending.mjs';

const DAY = '2026-12-16';
const IDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'];
const shift = (d, k) => new Date(Date.parse(d) - k * 86_400_000).toISOString().slice(0, 10);
/** counts: { id: [n today, n yesterday, ...] } -> rows */
const mk = (counts) => Object.entries(counts).flatMap(([tid, ns]) => ns.map((n, age) => ({ day: shift(DAY, age), tid, n })).filter((r) => r.n > 0));
const ids = (items) => items.map((i) => i.id);
const run = (o) => rank({ ids: IDS, day: DAY, ...o });
// Ten templates with a steady 30 a day for 10 days: well past the cold start, none new.
const steady = () => Object.fromEntries(IDS.map((id) => [id, Array(10).fill(30)]));

test('cold start: too few saves, or fewer than 3 eligible, gives []', () => {
  assert.deepEqual(run({ rows: mk({ a: [5, 5, 5, 5], b: [5, 5, 5, 5], c: [5, 5, 5, 5] }) }), []); // 60 saves a week
  assert.deepEqual(run({ rows: mk({ a: Array(7).fill(40), b: Array(7).fill(40), c: [200, 1] }) }), []); // 560 saves, only 2 eligible
  assert.equal(run({ rows: mk(steady()) }).length, 5);
});

test('minimum counts: needs 20 saves in 7 days over at least 3 days', () => {
  const rows = mk({ ...steady(), x: [25, 0, 0, 0, 0, 0, 0], y: [10, 9, 0, 0, 0, 0, 0], z: [8, 8, 8, 0, 0, 0, 0] });
  const out = rank({ rows, ids: [...IDS, 'x', 'y', 'z'], day: DAY, cfg: { ...CFG0(), top: 20, keep: 20 } });
  assert.ok(!ids(out).includes('x'), 'one day only');
  assert.ok(!ids(out).includes('y'), 'two days');
  assert.ok(ids(out).includes('z'), '24 saves on 3 days');
});

const CFG0 = () => CFG;

test('decay: with the same total, recent days outrank older ones', () => {
  const rows = mk({ ...steady(), old: [0, 0, 0, 40, 40, 40, 40, 0, 0, 0], recent: [40, 40, 40, 40, 0, 0, 0, 0, 0, 0] });
  const out = rank({ rows, ids: [...IDS, 'old', 'recent'], day: DAY, cfg: { ...CFG0(), top: 12, keep: 12, newMax: 1 } });
  const pos = (id) => ids(out).indexOf(id);
  assert.ok(pos('recent') !== -1 && pos('old') !== -1 && pos('recent') < pos('old'));
});

test('clip: a huge day (manipulation) counts as max(50, 3 x that day\'s median), so steady use wins', () => {
  const cfg = { ...CFG0(), top: 12, keep: 12, newMax: 1 };
  const one = mk({ ...steady(), spike: [100000, 0, 0, 0, 0, 0, 0, 0, 0, 0] });
  assert.ok(!ids(rank({ rows: one, ids: [...IDS, 'spike'], day: DAY, cfg })).includes('spike'), 'one day only: not eligible');
  const three = mk({ ...steady(), spike: [100000, 100000, 100000, 0, 0, 0, 0, 0, 0, 0], real: Array(10).fill(80) });
  const out = ids(rank({ rows: three, ids: [...IDS, 'spike', 'real'], day: DAY, cfg }));
  assert.equal(out[0], 'real');
  assert.ok(out.indexOf('spike') > out.indexOf('real'), 'without the new-template boost a clipped spike is far below steady use');
});

test('hidden templates (not in ids) and blocked ones never rank', () => {
  const rows = mk({ ...steady(), ghost: Array(10).fill(500) });
  assert.ok(!ids(run({ rows })).includes('ghost'));
  const top = ids(run({ rows: mk({ ...steady(), a: Array(10).fill(80) }) }));
  assert.equal(top[0], 'a');
  assert.ok(!ids(run({ rows: mk({ ...steady(), a: Array(10).fill(80) }), block: ['a'] })).includes('a'));
});

test('new templates are boosted by 7/days live, up to x3', () => {
  // 10 steady templates at 30/day; "fresh" has been counted for 2 days only (3 distinct days needed: use 3 days = age 2) with a lower raw score.
  const rows = mk({ ...steady(), fresh: [26, 26, 26, 0, 0, 0, 0, 0, 0, 0] });
  const plain = rank({ rows: rows.filter((r) => r.tid !== 'fresh').concat(rows.filter((r) => r.tid === 'fresh')), ids: [...IDS, 'fresh'], day: DAY, cfg: { ...CFG0(), newMax: 1 } });
  const boosted = rank({ rows, ids: [...IDS, 'fresh'], day: DAY, cfg: CFG0() });
  // The ship date decides, not the first counted day: shipped 3 weeks ago = no boost even if quiet until now; shipped 2 days ago = boosted.
  const old = rank({ rows, ids: [...IDS, 'fresh'], day: DAY, cfg: CFG0(), firstSeen: { fresh: shift(DAY, 21) } });
  assert.ok(ids(old).indexOf('fresh') === -1 || ids(old).indexOf('fresh') >= ids(boosted).indexOf('fresh'), 'an old template gets no boost');
  const p = (o) => ids(o).indexOf('fresh');
  assert.ok(p(boosted) !== -1, 'boosted fresh reaches the list');
  assert.ok(p(plain) === -1 || p(boosted) < p(plain), 'boost moves it up');
});

test('hysteresis: a trending template stays while within the top 8, and is dropped below', () => {
  const base = Object.fromEntries(IDS.map((id, i) => [id, Array(10).fill(100 - i * 5)])); // a best ... j worst
  const rows = mk(base);
  assert.deepEqual(ids(run({ rows })), ['a', 'b', 'c', 'd', 'e']);
  // g is 7th by score. Without history it is out; it was trending, so it stays and displaces the 5th.
  assert.deepEqual(ids(run({ rows, prev: ['a', 'b', 'c', 'd', 'g'] })).sort(), ['a', 'b', 'c', 'd', 'g']);
  // j is 10th: outside the top 8, so it is dropped even though it trended before.
  assert.ok(!ids(run({ rows, prev: ['a', 'b', 'c', 'd', 'j'] })).includes('j'));
  assert.deepEqual(run({ rows, prev: [] }).map((i) => i.rank), [1, 2, 3, 4, 5]);
});

test('rows from the future and non-positive counts are ignored', () => {
  const rows = [...mk(steady()), { day: '2026-12-20', tid: 'a', n: 99999 }, { day: DAY, tid: 'b', n: 0 }];
  assert.equal(rank({ rows, ids: IDS, day: DAY }).length, 5);
});

test('validFile', () => {
  assert.ok(validFile({ v: 1, day: DAY, items: [{ id: 'a', rank: 1 }] }));
  assert.ok(validFile({ v: 1, day: DAY, items: [] }));
  for (const bad of [null, {}, { v: 2, day: DAY, items: [] }, { v: 1, day: 'x', items: [] }, { v: 1, day: DAY, items: [{ id: 1, rank: 1 }] }]) assert.ok(!validFile(bad));
});

// ---- command line: carry-forward and no-op behaviour (a local server stands in for Pages and for the counter) ----
function serve(routes) {
  return new Promise((ok) => {
    const srv = createServer((req, res) => {
      const r = routes[req.url.split('?')[0]];
      if (!r) return res.writeHead(404).end();
      if (r.auth && req.headers.authorization !== 'Bearer ' + r.auth) return res.writeHead(401).end();
      res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(r.body));
    }).unref().listen(0, '127.0.0.1', () => ok({ srv, base: 'http://127.0.0.1:' + srv.address().port }));
  });
}
function cli(args, env = {}) {
  args = [...args, '--ids', IDS_FILE, '--block', BLOCK_FILE]; // a test's own --block comes first and wins
  return new Promise((ok) => {
    const p = spawn(process.execPath, ['scripts/trending.mjs', ...args], { env: { ...process.env, TRENDING_READ_KEY: '', TRENDING_FLAG: '', ...env } });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', (code) => ok({ code, out }));
  });
}
const tmp = () => join(mkdtempSync(join(tmpdir(), 'trend-')), 'dist', 'trending', 'v1.json');
const IDS_FILE = join(mkdtempSync(join(tmpdir(), 'trend-ids-')), 'ids.json');
writeFileSync(IDS_FILE, JSON.stringify(IDS));
// Not the repo's own file: that one is "off" until launch, and the tests must not depend on it.
const BLOCK_FILE = join(mkdtempSync(join(tmpdir(), 'trend-on-')), 'block.json');
writeFileSync(BLOCK_FILE, JSON.stringify({ block: [] }));
const LIVE = { v: 1, day: '2026-12-15', items: [{ id: 'a', rank: 1 }] };

test('cli: no counter url and no key and no live file: exits 0, writes nothing', async () => {
  const out = tmp();
  const r = await cli(['--out', out, '--day', DAY]);
  assert.equal(r.code, 0);
  assert.ok(!existsSync(out));
});

test('cli: counter not configured, live file exists: carried forward byte for byte (old day kept)', async () => {
  const { srv, base } = await serve({ '/trending/v1.json': { body: LIVE } });
  const out = tmp();
  const r = await cli(['--out', out, '--day', DAY, '--live', base + '/trending/v1.json']);
  srv.closeAllConnections(); srv.close();
  assert.equal(r.code, 0);
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), LIVE);
});

test('cli: counter down (401 / not there): live carried forward; counter up: ranked with the live file as history', async () => {
  const rows = mk(steady());
  const { srv, base } = await serve({ '/trending/v1.json': { body: LIVE }, '/x': { auth: 'secret', body: { days: 28, rows } } });
  const live = base + '/trending/v1.json';
  let out = tmp();
  await cli(['--out', out, '--day', DAY, '--live', live, '--counter', base], { TRENDING_READ_KEY: 'wrong' });
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), LIVE, 'bad key: carry forward');
  out = tmp();
  const r = await cli(['--out', out, '--day', DAY, '--live', live, '--counter', base], { TRENDING_READ_KEY: 'secret' });
  srv.closeAllConnections(); srv.close();
  assert.equal(r.code, 0, r.out);
  const f = JSON.parse(readFileSync(out, 'utf8'));
  assert.ok(validFile(f));
  assert.equal(f.day, DAY);
  assert.equal(f.items.length, 5);
  assert.ok(Object.keys(f).sort().join() === 'day,items,v', 'ranks only');
});

test('cli: off switch is repo state (TRENDING_OFF or "off" in the block file), not live-file state', async () => {
  const rows = mk(steady());
  const { srv, base } = await serve({ '/trending/v1.json': { body: LIVE }, '/x': { auth: 'secret', body: { rows } } });
  const args = (o, extra = []) => ['--out', o, '--day', DAY, '--live', base + '/trending/v1.json', '--counter', base, ...extra];
  let out = tmp();
  await cli(args(out), { TRENDING_READ_KEY: 'secret', TRENDING_OFF: 'true' });
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')), { v: 1, day: DAY, items: [] });
  const blockFile = join(mkdtempSync(join(tmpdir(), 'trend-block-')), 'block.json');
  writeFileSync(blockFile, JSON.stringify({ block: [], off: true }));
  out = tmp();
  await cli(args(out, ['--block', blockFile]), { TRENDING_READ_KEY: 'secret' });
  assert.deepEqual(JSON.parse(readFileSync(out, 'utf8')).items, []);
  out = tmp();
  await cli(args(out), { TRENDING_READ_KEY: 'secret' });
  srv.closeAllConnections();
  srv.close();
  assert.equal(JSON.parse(readFileSync(out, 'utf8')).items.length, 5, 'not off: ranked');
});

test('cli: live file unreadable (5xx) is not special: the counter still ranks', async () => {
  const rows = mk(steady());
  const srv = createServer((req, res) => (req.url.startsWith('/x') ? res.writeHead(200).end(JSON.stringify({ rows })) : res.writeHead(500).end())).unref(); // a failed check must end the run, not leave it waiting on this server
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const out = tmp();
  const r = await cli(['--out', out, '--day', DAY, '--live', base + '/trending/v1.json', '--counter', base], { TRENDING_READ_KEY: 'secret' });
  srv.closeAllConnections();
  srv.close();
  assert.equal(r.code, 0);
  assert.equal(JSON.parse(readFileSync(out, 'utf8')).items.length, 5);
});
