/*
 * The daily Trending ranking (docs/team/features/trending.md). One small file made by CI: {v:1, day, items:[{id, rank}]}, ranks only.
 * Anything wrong with it (missing, broken, older than 7 days, offline) means no chips and no error.
 */
import { TRENDING_URL } from './config';
import { utcDay } from './queue';

const MAX_AGE_DAYS = 7;
const MAX_ITEMS = 5;

/** The ids to mark "Trending", best first. Resolves to [] on any problem; never rejects. */
export async function loadTrending(known: ReadonlySet<string>): Promise<string[]> {
  try {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 6000);
    const res = await fetch(TRENDING_URL, { signal: ctl.signal, credentials: 'omit', cache: 'no-cache' }).finally(() => clearTimeout(timer));
    if (!res.ok) return [];
    return parseTrending(await res.json(), known);
  } catch {
    return [];
  }
}

export function parseTrending(o: unknown, known: ReadonlySet<string>, now = Date.now()): string[] {
  const f = o as { v?: unknown; day?: unknown; items?: unknown } | null;
  if (!f || f.v !== 1 || typeof f.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f.day) || !Array.isArray(f.items)) return [];
  const age = (Date.parse(utcDay(now)) - Date.parse(f.day)) / 86_400_000;
  if (!(age >= -1 && age <= MAX_AGE_DAYS)) return [];
  const ranked: { id: string; rank: number }[] = [];
  for (const i of f.items as { id?: unknown; rank?: unknown }[]) {
    if (i && typeof i.id === 'string' && typeof i.rank === 'number' && known.has(i.id)) ranked.push({ id: i.id, rank: i.rank });
  }
  return ranked
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX_ITEMS)
    .map((i) => i.id);
}
