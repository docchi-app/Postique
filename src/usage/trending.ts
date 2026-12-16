/*
 * The daily Trending ranking (docs/team/features/trending.md). One small file made by CI: {v:1, day, items:[{id, rank}]}, ranks only.
 * Anything wrong with it (missing, broken, older than 7 days, offline) means no chips and no error.
 */
import { TRENDING_URL } from './config';

const MAX_AGE_DAYS = 7;
const MAX_ITEMS = 5;

let cached: { at: number; ids: string[] } | null = null;
const FRESH_MS = 30 * 60_000;

/** The ids already read this session (the ranking changes once a day), so a Home that comes back from the editor paints its chips at once. */
export const trendingNow = (): string[] => cached?.ids ?? [];

/** The ids to mark "Trending", best first. Resolves to [] on any problem; never rejects. Reads the file at most once in 30 minutes. */
export async function loadTrending(): Promise<string[]> {
  if (cached && Date.now() - cached.at < FRESH_MS) return cached.ids;
  const ids = await fetchTrending();
  // Only a read that worked is kept: a failure (offline, slow) must not hide the chips for half an hour.
  if (ids) cached = { at: Date.now(), ids };
  return ids ?? cached?.ids ?? [];
}

/** null = the read failed; [] = it worked and nothing trends. */
async function fetchTrending(): Promise<string[] | null> {
  try {
    const res = await fetch(TRENDING_URL, { signal: AbortSignal.timeout(6000), credentials: 'omit', cache: 'no-cache' });
    if (res.status === 404) return []; // no ranking published (yet)
    return res.ok ? parseTrending(await res.json()) : null;
  } catch {
    return null;
  }
}

/** Ids not on Home are harmless: a card only looks itself up in this list. */
export function parseTrending(o: unknown, now = Date.now()): string[] {
  const f = o as { v?: unknown; day?: unknown; items?: unknown } | null;
  if (!f || f.v !== 1 || typeof f.day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(f.day) || !Array.isArray(f.items)) return [];
  const age = (now - Date.parse(f.day)) / 86_400_000;
  if (!(age >= -1 && age <= MAX_AGE_DAYS)) return [];
  const ranked: { id: string; rank: number }[] = [];
  for (const i of f.items as { id?: unknown; rank?: unknown }[]) {
    if (i && typeof i.id === 'string' && typeof i.rank === 'number') ranked.push({ id: i.id, rank: i.rank });
  }
  return ranked
    .sort((a, b) => a.rank - b.rank)
    .slice(0, MAX_ITEMS)
    .map((i) => i.id);
}
