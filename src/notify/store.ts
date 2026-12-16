/** What the notification code keeps in localStorage: the ledger of what was planned and sent, the person's switches, and where the soft-ask stands. */
import type { LedgerEntry, Prefs } from './plan';

export const LEDGER_KEY = 'pq.notify.v1';
const PREFS_KEY = 'pq.notify.prefs.v1';
const ASK_KEY = 'pq.notify.ask.v1';

function load<T>(key: string, empty: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) || 'null');
    return v == null ? empty : (v as T);
  } catch {
    return empty;
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    // Storage blocked or full: the notifications fall back to "nothing planned", never to an error.
  }
}

export const loadLedger = (): LedgerEntry[] => {
  const l = load<unknown>(LEDGER_KEY, []);
  return Array.isArray(l) ? (l as LedgerEntry[]).filter((e) => e && typeof e.id === 'string' && typeof e.at === 'number') : [];
};
export const saveLedger = (l: LedgerEntry[]) => save(LEDGER_KEY, l);

/** Both off until the person turns them on (the soft-ask or Settings). */
export const loadPrefs = (): Prefs => {
  const p = load<Partial<Prefs>>(PREFS_KEY, {});
  return { draft: p.draft === true, newDesigns: p.newDesigns === true, resetAt: typeof p.resetAt === 'number' ? p.resetAt : 0 };
};
export const savePrefs = (p: Prefs) => save(PREFS_KEY, p);

/** Where the permission soft-ask stands. `saves`: drafts saved so far. `asks`: times the sheet was answered. `osDenied`: times Android's own prompt was refused. */
export type AskState = { saves: number; asks: number; askedAtSaves: number; osDenied: number; done: boolean };
export const loadAsk = (): AskState => {
  const a = load<Partial<AskState>>(ASK_KEY, {});
  return { saves: a.saves ?? 0, asks: a.asks ?? 0, askedAtSaves: a.askedAtSaves ?? 0, osDenied: a.osDenied ?? 0, done: a.done === true };
};
export const saveAsk = (a: AskState) => save(ASK_KEY, a);
