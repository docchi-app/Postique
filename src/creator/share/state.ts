/**
 * What Share remembers between posts, on this phone only (D-042): the last target, and when "Not now" was said to the number question (it waits
 * 7 days). The number itself is part of the kit (live kit, B0 seam 5), not stored here.
 */
const IDS = ['wab', 'wa', 'status', 'igpost', 'igstory', 'igreel', 'save'] as const;
export type TargetId = (typeof IDS)[number];

type Mem = { last?: TargetId; skipUntil?: number; mode?: 'video' | 'photo'; /** What Save did last, by format. */ modes?: Record<string, 'video' | 'photo'> };
const KEY = 'postique.creator.share';
const WEEK = 7 * 24 * 60 * 60 * 1000;

function read(): Mem {
  try {
    const o = JSON.parse(localStorage.getItem(KEY) || '{}') as Mem;
    return { modes: o.modes && typeof o.modes === 'object' ? o.modes : undefined, mode: o.mode === 'photo' ? 'photo' : o.mode === 'video' ? 'video' : undefined, last: IDS.includes(o.last as TargetId) ? o.last : undefined, skipUntil: typeof o.skipUntil === 'number' ? o.skipUntil : undefined };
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
export const askLater = () => write({ ...read(), skipUntil: Date.now() + WEEK });
export const askSnoozed = () => (read().skipUntil ?? 0) > Date.now();
export const clearAskSnooze = () => write({ ...read(), skipUntil: undefined });
/** M1.4: what Save did last for this format, video or photo; undefined = never chosen (the sheet picks by format). */
export const lastMode = (fmt = ''): 'video' | 'photo' | undefined => {
  const m = read();
  // the one value kept before formats had their own: never for a Post, which starts on Photo
  return m.modes?.[fmt] ?? (fmt === 'feed45' ? undefined : m.mode);
};
export const rememberMode = (mode: 'video' | 'photo', fmt: string) => {
  const m = read();
  write({ ...m, mode, modes: { ...m.modes, [fmt]: mode } });
};
