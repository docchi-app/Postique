/**
 * What Share remembers between posts, on this phone only (D-042): the last target, which WhatsApp, and when "Not now" was
 * said to the number question (it waits 7 days). The number itself is part of the kit (live kit, B0 seam 5), not stored here.
 */
export type TargetId = 'wab' | 'wa' | 'status' | 'igpost' | 'igstory' | 'igreel' | 'save';

type Mem = { last?: TargetId; skipUntil?: number };
const KEY = 'postique.creator.share';
const WEEK = 7 * 24 * 60 * 60 * 1000;
const IDS: TargetId[] = ['wab', 'wa', 'status', 'igpost', 'igstory', 'igreel', 'save'];

function read(): Mem {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}') as Mem;
    return { last: IDS.includes(o.last as TargetId) ? o.last : undefined, skipUntil: typeof o.skipUntil === 'number' ? o.skipUntil : undefined };
  } catch {
    return {};
  }
}
function write(m: Mem) {
  try {
    localStorage.setItem(KEY, JSON.stringify(m));
  } catch {
    // Storage blocked: remembering is a nicety, sharing still works.
  }
}

export const lastTarget = (): TargetId | undefined => read().last;
export const rememberTarget = (t: TargetId) => write({ ...read(), last: t });
/** "Not now": the number question stays away for 7 days. */
export const askLater = (now = Date.now()) => write({ ...read(), skipUntil: now + WEEK });
export const askSnoozed = (now = Date.now()) => (read().skipUntil ?? 0) > now;
export const clearAskSnooze = () => write({ ...read(), skipUntil: undefined });
