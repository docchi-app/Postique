// Daily Trending ranking (docs/team/features/trending.md). Pure ranking in rank(); the command line below runs in pages.yml.
//   node scripts/trending.mjs --out dist/trending/v1.json --live https://<owner>.github.io/<repo>/trending/v1.json
// Reads the counter (src/usage/counter.json url + TRENDING_READ_KEY), writes {v:1, day, items:[{id, rank}]} (ranks only).
// Counter unreachable, not set up, or no key: the file that is live now is carried forward unchanged. Nothing at all: no file, exit 0.
// TRENDING_FLAG (pages.yml dispatch): keep | off (write an empty list and keep it off) | on (clear "off").
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

export const CFG = {
  window: 14, // days of counts that score
  halfLife: 3, // score weight = 2^(-age / halfLife)
  clipMin: 50, // one day's count for one template is cut at max(clipMin, clipMult x that day's median)
  clipMult: 3,
  minWeek: 20, // eligible: at least this many saves in the last 7 days ...
  minDays: 3, // ... on at least this many different days
  coldTotal: 200, // fewer saves than this in 7 days (all templates), or fewer eligible than coldEligible: nothing trends yet
  coldEligible: 3,
  top: 5,
  keep: 8, // a template already trending stays while it is still within the top 8
  newDays: 7, // a template first counted less than this many days ago is boosted ...
  newMax: 3, // ... by 7 / days live, at most this
};

const DAY = 86_400_000;
export const utcDay = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

function median(v) {
  const s = [...v].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0;
}

/**
 * rows: [{day, tid, n}] from the counter. ids: ids shown on Home (hidden templates never rank). day: today, UTC.
 * prev: ids that trend now (for hysteresis). block: ids that must not trend. Returns [{id, rank}] best first, or [] on a cold start.
 */
export function rank({ rows, ids, day, prev = [], block = [], cfg = CFG }) {
  const visible = new Set(ids);
  const blocked = new Set(block);
  const live = rows.filter((r) => visible.has(r.tid) && r.n > 0 && daysBetween(r.day, day) >= 0);

  const perDay = new Map();
  for (const r of live) (perDay.get(r.day) ?? perDay.set(r.day, []).get(r.day)).push(r.n);
  const clip = new Map([...perDay].map(([d, ns]) => [d, Math.max(cfg.clipMin, cfg.clipMult * median(ns))]));

  const stat = new Map();
  let total7 = 0;
  for (const r of live) {
    const age = daysBetween(r.day, day);
    const s = stat.get(r.tid) ?? stat.set(r.tid, { score: 0, week: 0, days: new Set(), first: r.day }).get(r.tid);
    if (r.day < s.first) s.first = r.day;
    if (age < cfg.window) s.score += Math.min(r.n, clip.get(r.day)) * 2 ** (-age / cfg.halfLife);
    if (age < 7) {
      s.week += r.n;
      s.days.add(r.day);
      total7 += r.n;
    }
  }

  const eligible = [];
  for (const [id, s] of stat) {
    if (blocked.has(id) || s.week < cfg.minWeek || s.days.size < cfg.minDays) continue;
    // A template first counted less than a week ago is boosted by 7 / days live, up to x3, so a new arrival can reach the list.
    const age = daysBetween(s.first, day);
    eligible.push({ id, score: s.score * (age < cfg.newDays ? Math.min(cfg.newMax, cfg.newDays / Math.max(age, 1)) : 1) });
  }
  if (total7 < cfg.coldTotal || eligible.length < cfg.coldEligible) return [];

  eligible.sort((a, b) => b.score - a.score || (a.id < b.id ? -1 : 1));
  const near = new Set(eligible.slice(0, cfg.keep).map((e) => e.id));
  const chosen = new Set(prev.filter((id) => near.has(id)).slice(0, cfg.top));
  for (const e of eligible) if (chosen.size < cfg.top) chosen.add(e.id);
  return eligible.filter((e) => chosen.has(e.id)).map((e, i) => ({ id: e.id, rank: i + 1 }));
}

/** A trending file that is well formed (anything else is treated as missing). */
export function validFile(o) {
  return !!o && o.v === 1 && /^\d{4}-\d{2}-\d{2}$/.test(o.day) && Array.isArray(o.items) && o.items.every((i) => typeof i.id === 'string' && Number.isInteger(i.rank));
}

/** The parsed JSON; null when the address has nothing (404); undefined when it could not be read (down, timeout, bad answer). */
async function getJson(url, init = {}, ms = 20_000) {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
    if (res.status === 404) return null;
    return res.ok ? await res.json() : undefined;
  } catch {
    return undefined;
  }
}

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i > 0 ? process.argv[i + 1] : fallback;
}

async function main() {
  const out = arg('out', 'dist/trending/v1.json');
  const day = arg('day', utcDay());
  const flag = (process.env.TRENDING_FLAG || 'keep').trim() || 'keep';
  const url = (arg('counter', '') || JSON.parse(readFileSync(new URL('../src/usage/counter.json', import.meta.url), 'utf8')).url || '').replace(/\/+$/, '');
  const key = process.env.TRENDING_READ_KEY || '';
  const ids = JSON.parse(readFileSync(arg('ids', new URL('../worker/ids.json', import.meta.url)), 'utf8'));
  const block = JSON.parse(readFileSync(arg('block', new URL('./trending-block.json', import.meta.url)), 'utf8')).block ?? [];

  const liveUrl = arg('live', '');
  // Both reads start together; the counter's answer is only used if the file is not switched off.
  const [liveRaw, data] = await Promise.all([
    liveUrl ? getJson(liveUrl, { cache: 'no-store' }, 15_000) : null,
    url && key ? getJson(url + '/x?days=28', { headers: { authorization: 'Bearer ' + key } }) : null,
  ]);
  const live = validFile(liveRaw) ? liveRaw : null;
  // The off switch lives in the live file: if that file cannot be read right now, do not publish a ranking that might switch chips back on.
  if (liveUrl && liveRaw === undefined && flag === 'keep') return console.log('trending: could not read the live file (it may hold the off switch): nothing written');

  const write = (file, why) => {
    mkdirSync(dirname(out), { recursive: true });
    writeFileSync(out, JSON.stringify(file) + '\n');
    console.log(`trending: ${why}; ${file.items.length} item(s)`);
  };

  if (flag === 'off' || (flag === 'keep' && live?.off)) return write({ v: 1, day, items: [], off: true }, 'switched off');

  if (data && Array.isArray(data.rows)) {
    const items = rank({ rows: data.rows, ids, day, prev: live?.items.map((i) => i.id) ?? [], block });
    return write({ v: 1, day, items }, 'ranked from ' + data.rows.length + ' rows');
  }
  if (live) return write(live, 'counter not available (not set up, no key, or down): carried the live file forward');
  console.log('trending: counter not available and no live file: nothing written');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
