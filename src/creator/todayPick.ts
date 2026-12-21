/*
 * Today's post (AC-A6): one filled post per day, chosen from device state only (no calendar, no network, no notifications in R1).
 *   - a photo added in the last 48 h  -> New in, from that photo
 *   - otherwise the days cycle Offer -> Restock -> Prices (New in only for a fresh photo: "New this week" on an old photo would be a false claim)
 *   - "Skip" moves to the next photo and counts; after 3 skips in a row the post needs no photo (Prices, type-led Offer)
 * Pure and import-free so qa/creator-colour.test.mjs can run it in Node.
 */
export type TodayJob = 'cr-newin' | 'cr-offer' | 'cr-restock' | 'cr-prices' | 'cr-reel' | 'cr-fest';

export type TodayPhoto = { id: string; ts: number };
export type TodayState = { day: string; skips: number; /** which photo, counted from the newest */ at: number };
export type Today = { job: TodayJob; /** null: a photo-free post */ photo: TodayPhoto | null; skips: number };

export const FRESH_MS = 48 * 36e5;
export const MAX_SKIPS = 3;
const CYCLE: TodayJob[] = ['cr-offer', 'cr-restock', 'cr-prices'];
const ALL: TodayJob[] = ['cr-newin', ...CYCLE];
const PHOTO_FREE: TodayJob[] = ['cr-prices', 'cr-offer'];
/** Photo-led jobs; the others can run without one. */
const NEEDS_PHOTO = new Set<TodayJob>(['cr-newin', 'cr-restock']);

/** Local calendar day, "2026-12-19". */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayNumber = (d: Date) => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);

/** `photos` newest first. `jobs` = the jobs that exist (hidden templates never come up). */
export function pickToday(now: Date, photos: TodayPhoto[], st: TodayState | null, jobs: readonly TodayJob[] = ALL): Today {
  const same = st && st.day === dayKey(now) ? st : null;
  const skips = same?.skips ?? 0;
  const at = same?.at ?? 0;
  const has = (j: TodayJob) => jobs.includes(j);
  if (skips >= MAX_SKIPS || !photos.length) {
    const free = PHOTO_FREE.filter(has);
    const list = free.length ? free : jobs.filter((j) => !NEEDS_PHOTO.has(j));
    const job = list.length ? list[(dayNumber(now) + skips) % list.length] : jobs[0];
    return { job, photo: null, skips };
  }
  const photo = photos[at % photos.length];
  const fresh = photos.some((p) => now.getTime() - p.ts <= FRESH_MS);
  if (fresh && has('cr-newin') && at === 0) return { job: 'cr-newin', photo: photos[0], skips };
  const list = CYCLE.filter(has);
  const job = list.length ? list[(dayNumber(now) + at) % list.length] : jobs[0];
  return { job, photo, skips };
}

/** The state after "Skip": the next photo, one more skip. */
export const skipped = (now: Date, st: TodayState | null, photoCount: number): TodayState => {
  const same = st && st.day === dayKey(now) ? st : { day: dayKey(now), skips: 0, at: 0 };
  return { day: same.day, skips: same.skips + 1, at: photoCount ? (same.at + 1) % photoCount : 0 };
};
