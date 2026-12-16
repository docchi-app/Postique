/*
 * Anonymous usage counts for Trending (docs/team/features/trending.md). When a post is saved, ONE record {t: template id, d: UTC day}
 * is queued on the device; a small batch is sent later. Nothing else is ever sent: no device id, no cookie, no locale, no version, no photos or words.
 * The queue lives in localStorage (pq.usage.v1) so counts survive being offline.
 *  - once per template per day, at most 10 templates a day, queue of at most 50, records older than 14 days are dropped;
 *  - a flush only happens when something is queued, sends at most 20 records, and removes them on 2xx or a 4xx answer
 *    (the server refused them for good); offline, a 5xx, or a busy server (408, 429) keeps them for next time.
 */
import { COUNTER_URL } from './config';

type Item = { t: string; d: string };
type State = { v: 1; q: Item[]; s: { d: string; t: string[] } };

const KEY = 'pq.usage.v1';
const PER_DAY = 10;
const MAX_QUEUE = 50;
const BATCH = 20;
const KEEP_DAYS = 14;
const DAY = 86_400_000;

/** The UTC calendar day, "2026-12-16". */
export const utcDay = (ms = Date.now()) => new Date(ms).toISOString().slice(0, 10);

const empty = (): State => ({ v: 1, q: [], s: { d: '', t: [] } });

function read(): State {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (o && o.v === 1 && Array.isArray(o.q) && o.s && Array.isArray(o.s.t)) {
      o.q = o.q.filter((i: Item) => i && typeof i.t === 'string' && typeof i.d === 'string');
      return o;
    }
  } catch {
    // Missing or damaged: start over.
  }
  return empty();
}

function write(st: State) {
  try {
    localStorage.setItem(KEY, JSON.stringify(st));
  } catch {
    // Storage full or blocked: this count is lost, nothing else is affected.
  }
}

/** A post was saved or shared with this template. Queues at most one count per template per day. */
export function recordSave(templateId: string, now = Date.now()) {
  if (!COUNTER_URL) return;
  const today = utcDay(now);
  const st = read();
  if (st.s.d !== today) st.s = { d: today, t: [] };
  if (st.s.t.includes(templateId) || st.s.t.length >= PER_DAY) return;
  st.s.t.push(templateId);
  st.q.push({ t: templateId, d: today });
  prune(st, now);
  write(st);
}

function prune(st: State, now: number) {
  const oldest = utcDay(now - KEEP_DAYS * DAY);
  st.q = st.q.filter((i) => i.d >= oldest).slice(-MAX_QUEUE);
}

let sending = false;

/** Sends what is queued, if anything. Never throws. */
export async function flushUsage(now = Date.now()): Promise<void> {
  if (!COUNTER_URL || sending) return;
  const st = read();
  if (!st.q.length) return;
  prune(st, now);
  write(st); // keeps the pruning even when the send fails
  if (!st.q.length) return;
  const items = st.q.slice(0, BATCH);
  sending = true;
  try {
    const res = await fetch(COUNTER_URL + '/c', {
      method: 'POST',
      // text/plain is a "simple" request: no preflight, so one round trip.
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({ v: 1, items }),
      keepalive: true,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    const gone = res.ok || (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429);
    if (gone) {
      // Re-read: a save may have been queued while the request was in flight.
      const cur = read();
      cur.q = cur.q.filter((q) => !items.some((i) => i.t === q.t && i.d === q.d));
      write(cur);
    }
  } catch {
    // Offline or blocked: keep the counts for next time.
  } finally {
    sending = false;
  }
}

let started = false;

/** Called once Home is on screen: sends what is queued now (a moment later, off the busy start) and whenever the page is hidden. */
export function startUsage() {
  if (started || !COUNTER_URL) return;
  started = true;
  setTimeout(() => void flushUsage(), 3000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flushUsage();
  });
}
