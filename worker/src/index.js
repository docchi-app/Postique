/*
 * Postique counter (docs/team/features/trending.md).
 *  POST /c  {v:1, items:[{t: template id, d: "YYYY-MM-DD"}]}  -> adds 1 to counts(day, tid) for each distinct item. Body <= 2 KB, <= 20 items.
 *  GET  /x?days=28   (Authorization: Bearer TRENDING_READ_KEY)  -> {days, rows:[{day, tid, n}]}, read by the daily job.
 * It stores only (day, tid, n). The caller's address is used for one in-memory rate limit and is never written anywhere. No logging.
 */
import IDS from '../ids.json' with { type: 'json' };

const KNOWN = new Set(IDS);
const MAX_BODY = 2048;
const MAX_ITEMS = 20;
const PAST_DAYS = 14;
const KEEP_DAYS = 60;
const DAY = 86_400_000;
const ORIGINS = new Set(['https://localhost', 'https://docchi-app.github.io']);
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

// Per-IP window in this isolate's memory only: 30 requests per 10 minutes. (The RL binding, when present, adds a short burst limit.)
const WINDOW = 10 * 60_000;
const LIMIT = 30;
const seen = new Map();

const utcDay = (ms) => new Date(ms).toISOString().slice(0, 10);

function limited(ip, now) {
  if (seen.size > 5000) for (const [k, v] of seen) if (v.reset <= now) seen.delete(k);
  let e = seen.get(ip);
  if (!e || e.reset <= now) seen.set(ip, (e = { n: 0, reset: now + WINDOW }));
  return ++e.n > LIMIT;
}

function reply(status, body, origin) {
  const h = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (origin) Object.assign(h, { 'access-control-allow-origin': origin, vary: 'Origin' });
  if (body === undefined) return new Response(null, { status, headers: h });
  h['content-type'] = 'application/json';
  return new Response(JSON.stringify(body), { status, headers: h });
}

/**
 * The template ids worth counting (each once), or null if the request is malformed or nothing in it can be counted.
 * The client's day is only checked against the 14-day window: the count is stored on the server's own UTC day (see handle()),
 * so one request can never add to many different days.
 */
export function validate(text, now) {
  if (new TextEncoder().encode(text).length > MAX_BODY) return null;
  let o;
  try {
    o = JSON.parse(text);
  } catch {
    return null;
  }
  if (!o || o.v !== 1 || !Array.isArray(o.items) || !o.items.length || o.items.length > MAX_ITEMS) return null;
  const oldest = utcDay(now - PAST_DAYS * DAY);
  const newest = utcDay(now + DAY);
  const out = new Set();
  for (const i of o.items) {
    if (!i || typeof i.t !== 'string' || typeof i.d !== 'string' || !DAY_RE.test(i.d) || Object.keys(i).length !== 2 || Number.isNaN(Date.parse(i.d))) return null;
    // A template this worker does not know yet (a newer app), or a day outside the window: skip that record, count the rest.
    if (!KNOWN.has(i.t) || i.d < oldest || i.d > newest) continue;
    out.add(i.t); // one count per template per request
  }
  return out.size ? [...out.values()] : null;
}

function same(a, b) {
  if (a.length !== b.length) return false;
  let x = 0;
  for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return x === 0;
}

export async function handle(req, env, now = Date.now()) {
  const url = new URL(req.url);
  const origin = req.headers.get('origin');
  const cors = origin && ORIGINS.has(origin) ? origin : null;

  if (req.method === 'OPTIONS') return cors ? reply(204, undefined, cors) : reply(403, { error: 'origin' });

  if (url.pathname === '/c' && req.method === 'POST') {
    if (origin && !cors) return reply(403, { error: 'origin' });
    const len = Number(req.headers.get('content-length') || 0);
    if (len > MAX_BODY) return reply(400, { error: 'bad' }, cors);
    const ip = req.headers.get('cf-connecting-ip') || 'unknown';
    if (limited(ip, now) || (env.RL && !(await env.RL.limit({ key: ip })).success)) return reply(429, { error: 'slow down' }, cors);
    const tids = validate(await req.text(), now);
    if (!tids) return reply(400, { error: 'bad' }, cors);
    const day = utcDay(now);
    const up = env.DB.prepare('INSERT INTO counts (day, tid, n) VALUES (?1, ?2, 1) ON CONFLICT (day, tid) DO UPDATE SET n = n + 1');
    await env.DB.batch([
      ...tids.map((t) => up.bind(day, t)),
      env.DB.prepare('DELETE FROM counts WHERE day < ?1').bind(utcDay(now - KEEP_DAYS * DAY)),
    ]);
    return reply(204, undefined, cors);
  }

  if (url.pathname === '/x' && req.method === 'GET') {
    const key = env.TRENDING_READ_KEY;
    const got = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
    if (!key || !same(got, key)) return reply(401, { error: 'no' });
    const days = Math.min(60, Math.max(1, Math.floor(Number(url.searchParams.get('days'))) || 28));
    const { results } = await env.DB.prepare('SELECT day, tid, n FROM counts WHERE day >= ?1 ORDER BY day, tid')
      .bind(utcDay(now - days * DAY))
      .all();
    return reply(200, { days, rows: results });
  }

  return reply(404, { error: 'no' });
}

export default { fetch: (req, env) => handle(req, env) };
