/**
 * What to notify and when: pure functions, no DOM, no storage, no native calls, so the rules can be tested with a fake clock (qa/notify-plan.mjs).
 * Rules (docs/team/features/drafts.md, "R2 build spec"):
 *  - A notification lands only between 10:00 and 20:00 local time (end excluded). Draft nudge: ~3 h after leaving; if that falls outside the
 *    window, at the first 19:00 after it. "New designs": ~4 h after leaving, else the first 11:00 after it.
 *  - At most one notification a day (either kind), 3 draft nudges and 2 "new designs" in any 7 days. Too many: the next day's slot, and so on.
 *  - A draft is nudged once in its life (counted when delivered, not when scheduled); the most recently edited unfinished one that was not nudged.
 *  - "New designs": once for a set of templates (ids already named in a delivered notification are not announced again); a day with a draft
 *    nudge is skipped, the draft wins.
 *  - Three notifications in a row with no tap stop everything until a tap or a change of the switches in Settings.
 * The caller (run.ts) reads the stored ledger, the drafts and the unseen templates, calls plan(), writes the copy and hands the result to the phone.
 */
export type Kind = 'draft' | 'new';
export type LedgerState = 'scheduled' | 'delivered' | 'tapped';
/** One notification, from the moment it was planned. `at` is when it was due (ms). */
export type LedgerEntry = {
  id: string;
  kind: Kind;
  draftId?: string;
  ids?: string[];
  at: number;
  state: LedgerState;
  /** The phone listed it as waiting after schedule() (run.ts). Only then may "due, and no longer waiting" count as delivered; see reconcile(). */
  armed?: boolean;
};
export type DraftInfo = { id: string; status: 'draft' | 'saved'; updated: number };
export type Prefs = { draft: boolean; newDesigns: boolean; /** Streaks of ignored notifications start counting after this moment (ms). */ resetAt: number };
export type Config = {
  /** Nudge this long after leaving. */
  delayMs: number;
  /** New-designs notification this long after leaving. */
  newDelayMs: number;
  /** Allowed hours [start, end) in local time; null = any time (the emulator test). */
  window: { start: number; end: number } | null;
  /** Where a nudge goes when its time is outside the window (hour of day, local). */
  draftRollHour: number;
  newRollHour: number;
  draftsPerWeek: number;
  newPerWeek: number;
  /** This many untapped notifications in a row stop everything. */
  ignoredStop: number;
  /** One notification a day, either kind. */
  oneADay: boolean;
};
export type Planned = { id: string; kind: Kind; at: number; draftId?: string; ids?: string[] };

const HOUR = 3600000;
const DAY = 24 * HOUR;

export const DEFAULTS: Config = {
  delayMs: 3 * HOUR,
  newDelayMs: 4 * HOUR,
  window: { start: 10, end: 20 },
  draftRollHour: 19,
  newRollHour: 11,
  draftsPerWeek: 3,
  newPerWeek: 2,
  ignoredStop: 3,
  oneADay: true,
};
/** The emulator test (PQ_TEST build): seconds instead of hours, any time of day, and none of the caps (one test run makes many notifications in minutes). */
export const TEST_CONFIG: Config = { ...DEFAULTS, delayMs: 20000, newDelayMs: 25000, window: null, oneADay: false, draftsPerWeek: 999, newPerWeek: 999, ignoredStop: 999 };

const dayKey = (ms: number) => {
  const d = new Date(ms);
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};

/** The `hour`:00 of the local day `ms` is in, moved by `days` calendar days. */
function localAt(ms: number, days: number, hour: number): number {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, hour, 0, 0, 0).getTime();
}

/** The first `hour`:00 (local) strictly after `ms`. */
function nextAt(ms: number, hour: number): number {
  const today = localAt(ms, 0, hour);
  return today > ms ? today : localAt(ms, 1, hour);
}

function inWindow(ms: number, w: Config['window']): boolean {
  if (!w) return true;
  const d = new Date(ms);
  const m = d.getHours() * 60 + d.getMinutes();
  return m >= w.start * 60 && m < w.end * 60;
}

/** Notifications that really went out (delivered, or tapped): what the caps and the streak count. Planned-but-not-yet-sent ones are re-planned each time. */
const sent = (ledger: LedgerEntry[]) => ledger.filter((e) => e.state !== 'scheduled').sort((a, b) => a.at - b.at);

/** How many of the latest notifications went unanswered, since `resetAt`. A tap ends the streak. */
export function ignoredStreak(ledger: LedgerEntry[], resetAt: number): number {
  const list = sent(ledger).filter((e) => e.at >= resetAt);
  let n = 0;
  for (let i = list.length - 1; i >= 0 && list[i].state === 'delivered'; i--) n++;
  return n;
}

/** When a notification of this kind goes: its delay after `now` (moved into the window), then the first moment from there that every cap allows. */
function slotFor(kind: Kind, now: number, taken: LedgerEntry[], cfg: Config): number | null {
  const draft = kind === 'draft';
  const cap = draft ? cfg.draftsPerWeek : cfg.newPerWeek;
  const rollHour = draft ? cfg.draftRollHour : cfg.newRollHour;
  const t = now + (draft ? cfg.delayMs : cfg.newDelayMs);
  let at = inWindow(t, cfg.window) ? t : nextAt(t, rollHour);
  for (let tries = 0; tries < 21; tries++) {
    const day = dayKey(at);
    const dayTaken = taken.some((e) => dayKey(e.at) === day);
    const week = taken.filter((e) => e.kind === kind && e.at > at - 7 * DAY && e.at <= at).length;
    if ((!dayTaken || !cfg.oneADay) && week < cap) return at;
    // Next day's slot. Without a window (test) any time works: just move on a day.
    at = cfg.window ? localAt(at, 1, rollHour) : at + DAY;
  }
  return null;
}

export function plan(now: number, ledger: LedgerEntry[], drafts: DraftInfo[], unseen: string[], prefs: Prefs, cfg: Config = DEFAULTS): Planned[] {
  const out: Planned[] = [];
  if (ignoredStreak(ledger, prefs.resetAt) >= cfg.ignoredStop) return out;
  const done = sent(ledger);
  // The day and week counts include what this very call plans first (a draft nudge, then new designs).
  const taken = [...done];

  if (prefs.draft) {
    const nudged = new Set(done.filter((e) => e.kind === 'draft').map((e) => e.draftId));
    const pick = drafts.filter((d) => d.status === 'draft' && !nudged.has(d.id)).sort((a, b) => b.updated - a.updated)[0];
    if (pick) {
      const at = slotFor('draft', now, taken, cfg);
      if (at != null) {
        const p: Planned = { id: `d-${pick.id}-${at}`, kind: 'draft', at, draftId: pick.id };
        out.push(p);
        taken.push({ ...p, state: 'scheduled' });
      }
    }
  }

  if (prefs.newDesigns) {
    const told = new Set(done.filter((e) => e.kind === 'new').flatMap((e) => e.ids ?? []));
    const fresh = unseen.filter((id) => !told.has(id));
    if (fresh.length) {
      // The planned draft nudge (if any) is in `taken`, so a day with one is skipped: the draft wins.
      const at = slotFor('new', now, taken, cfg);
      if (at != null) out.push({ id: `n-${at}`, kind: 'new', at, ids: fresh });
    }
  }
  return out;
}

/* ------------------------------------------------------------ the ledger */

type NativeState = { pending: { id: string; at: number }[]; delivered: { id: string; at: number; posted: boolean }[] };

/**
 * Brings the ledger in line with what the phone says happened. A planned notification that was shown is "delivered"; one the phone did not show
 * (notifications were off then) or never rang is dropped; one the phone no longer lists at all and that was due counts as delivered, but only if
 * the phone had accepted it (`armed`): if the app died between saving the ledger and the phone taking the list, the nudge never existed and is dropped,
 * so a draft's one lifetime nudge is not used up without showing.
 * Called when the app comes to the front, just before everything still waiting is cancelled, so planned entries that remain are removed.
 */
export function reconcile(ledger: LedgerEntry[], native: NativeState, now: number): LedgerEntry[] {
  const delivered = new Map(native.delivered.map((d) => [d.id, d]));
  const pending = new Set(native.pending.map((p) => p.id));
  const out: LedgerEntry[] = [];
  for (const e of ledger) {
    if (e.state !== 'scheduled') {
      out.push(e);
      continue;
    }
    const d = delivered.get(e.id);
    if (d) {
      if (d.posted) out.push({ ...e, at: d.at || e.at, state: 'delivered' });
    } else if (e.armed && !pending.has(e.id) && e.at < now) {
      // Accepted by the phone, neither waiting nor in its delivered log (the log was cleared): due and gone, so it went out.
      out.push({ ...e, state: 'delivered' });
    }
    // Still waiting: about to be cancelled with everything else. Dropped.
  }
  return out;
}

/** A tap on notification `id`. One the ledger has never heard of (it was lost) is added, so the streak still ends. */
export function applyTap(ledger: LedgerEntry[], tap: { id: string; kind: Kind; draftId?: string; ids?: string[] }, now: number): LedgerEntry[] {
  if (ledger.some((e) => e.id === tap.id)) return ledger.map((e) => (e.id === tap.id ? { ...e, state: 'tapped' as const } : e));
  return [...ledger, { id: tap.id, kind: tap.kind, draftId: tap.draftId, ids: tap.ids, at: now, state: 'tapped' }];
}

/** Forgets old history: planned entries stay; sent ones older than 60 days go, except a nudge to a draft that still exists (one nudge per draft, for life). */
export function prune(ledger: LedgerEntry[], now: number, liveDraftIds: Set<string>): LedgerEntry[] {
  return ledger.filter((e) => e.state === 'scheduled' || now - e.at < 60 * DAY || (e.kind === 'draft' && !!e.draftId && liveDraftIds.has(e.draftId)));
}
