// node --test worker/test   (Node 22+: node:sqlite stands in for D1, so the SQL really runs)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { handle } from '../src/index.js';

const NOW = Date.parse('2026-12-16T10:00:00Z');
const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');

/** The slice of the D1 API the worker uses, over node:sqlite. */
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(schema);
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    run: async () => db.prepare(sql).run(...args),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return { db, prepare: (sql) => stmt(sql), batch: async (list) => Promise.all(list.map((s) => s.run())) };
}
const rows = (env) => env.DB.db.prepare('SELECT * FROM counts ORDER BY day, tid').all().map((r) => ({ ...r }));
const mkenv = () => ({ DB: fakeD1(), TRENDING_READ_KEY: 'k'.repeat(40) });
let ipn = 0;
const post = (env, body, h = {}, now = NOW) =>
  handle(new Request('https://w.example/c', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'cf-connecting-ip': '10.0.0.' + ++ipn, 'content-type': 'text/plain', ...h } }), env, now);
const item = (t = 'w0-dump', d = '2026-12-16') => ({ t, d });

test('a valid batch adds one count per template, on the server\'s day', async () => {
  const env = mkenv();
  const r = await post(env, { v: 1, items: [item(), item('booth', '2026-12-15')] });
  assert.equal(r.status, 204);
  assert.deepEqual(rows(env), [{ day: '2026-12-16', tid: 'booth', n: 1 }, { day: '2026-12-16', tid: 'w0-dump', n: 1 }]);
  await post(env, { v: 1, items: [item(), item()] }); // duplicate inside one request counts once
  assert.equal(rows(env).find((x) => x.tid === 'w0-dump').n, 2);
});

test('one request cannot spread counts over many days (backdated records all land on today)', async () => {
  const env = mkenv();
  const days = Array.from({ length: 15 }, (_, k) => new Date(NOW - k * 86_400_000).toISOString().slice(0, 10));
  await post(env, { v: 1, items: days.map((d) => item('booth', d)) });
  assert.deepEqual(rows(env), [{ day: '2026-12-16', tid: 'booth', n: 1 }]);
});

test('rejects what the app never sends (400)', async () => {
  const env = mkenv();
  const bad = [
    'not json',
    { v: 2, items: [item()] },
    { v: 1, items: [] },
    { v: 1, items: [item('nope')] }, // nothing countable
    { v: 1, items: [item('gridrun')] }, // hidden template
    { v: 1, items: [item('booth', '2026-12-01')] }, // older than 14 days
    { v: 1, items: [item('booth', '2026-12-18')] }, // after tomorrow
    { v: 1, items: [item('booth', '2026-13-40')] },
    { v: 1, items: [{ t: 'booth', d: '2026-12-16', extra: 1 }] },
    { v: 1, items: Array.from({ length: 21 }, () => item()) },
    '{"v":1,"items":[' + JSON.stringify(item()).repeat(1) + ']}' + ' '.repeat(2100),
  ];
  for (const b of bad) assert.equal((await post(env, b)).status, 400, JSON.stringify(b).slice(0, 60));
  assert.deepEqual(rows(env), []);
});

test('a record the worker cannot count is skipped; the rest of the batch still counts', async () => {
  const env = mkenv();
  const r = await post(env, { v: 1, items: [item('brand-new-template'), item('booth'), item('booth', '2026-11-01')] });
  assert.equal(r.status, 204);
  assert.deepEqual(rows(env), [{ day: '2026-12-16', tid: 'booth', n: 1 }]);
});

test('rate limit: 31st request from one address in 10 minutes is 429', async () => {
  const env = mkenv();
  const h = { 'cf-connecting-ip': '203.0.113.9' };
  for (let i = 0; i < 30; i++) assert.equal((await post(env, { v: 1, items: [item()] }, h)).status, 204);
  assert.equal((await post(env, { v: 1, items: [item()] }, h)).status, 429);
  assert.equal((await post(env, { v: 1, items: [item()] }, h, NOW + 11 * 60_000)).status, 204);
  assert.equal(rows(env)[0].n, 31);
});

test('the RL binding can refuse too', async () => {
  const env = { ...mkenv(), RL: { limit: async () => ({ success: false }) } };
  assert.equal((await post(env, { v: 1, items: [item()] })).status, 429);
});

test('CORS: only the app and the website', async () => {
  const env = mkenv();
  const ok = await post(env, { v: 1, items: [item()] }, { origin: 'https://docchi-app.github.io' });
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://docchi-app.github.io');
  const app = await post(env, { v: 1, items: [item()] }, { origin: 'https://localhost' });
  assert.equal(app.headers.get('access-control-allow-origin'), 'https://localhost');
  assert.equal((await post(env, { v: 1, items: [item()] }, { origin: 'https://evil.example' })).status, 403);
  const pre = await handle(new Request('https://w.example/c', { method: 'OPTIONS', headers: { origin: 'https://localhost' } }), env, NOW);
  assert.equal(pre.status, 204);
});

test('GET /x needs the read key and returns rows', async () => {
  const env = mkenv();
  await post(env, { v: 1, items: [item()] });
  const get = (auth, q = '?days=28') => handle(new Request('https://w.example/x' + q, { headers: auth ? { authorization: 'Bearer ' + auth } : {} }), env, NOW);
  assert.equal((await get()).status, 401);
  assert.equal((await get('wrong')).status, 401);
  const r = await get('k'.repeat(40));
  assert.equal(r.status, 200);
  assert.deepEqual((await r.json()).rows, [{ day: '2026-12-16', tid: 'w0-dump', n: 1 }]);
  assert.equal((await handle(new Request('https://w.example/x'), { ...env, TRENDING_READ_KEY: '' }, NOW)).status, 401);
});

test('old rows are pruned and the table holds only day, tid, n', async () => {
  const env = mkenv();
  env.DB.db.exec("INSERT INTO counts VALUES ('2026-01-01','booth',5)");
  await post(env, { v: 1, items: [item()] });
  assert.equal(rows(env).length, 1);
  assert.deepEqual(env.DB.db.prepare('PRAGMA table_info(counts)').all().map((c) => c.name), ['day', 'tid', 'n']);
});

test('the worker source never logs', () => {
  assert.doesNotMatch(readFileSync(new URL('../src/index.js', import.meta.url), 'utf8'), /console\./);
});

test('unknown routes are 404', async () => {
  assert.equal((await handle(new Request('https://w.example/'), mkenv(), NOW)).status, 404);
});
