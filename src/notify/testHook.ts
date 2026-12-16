/**
 * CI only: the hook android/ci/notify.sh drives over the WebView's DevTools socket (window.__pqTestNotify). Imported from boot.ts only when `__PQ_TEST__` is
 * true (`PQ_TEST=1 vite build --mode native`), so no other build contains this file or the name. It makes drafts and switches without driving the whole
 * UI, and reports what the code decided; what the PHONE did (notifications in the shade, taps, alarms) the script reads from Android itself.
 */
import * as db from '../drafts/db';
import { VERSION, encode } from '../drafts/codec';
import { draftsChanged } from '../drafts/bus';
import { newDraft } from '../ui/Editor';
import { TEMPLATES } from '../templates';
import { forgetSeen, HOME_IDS, SEEN_KEY, unseenIds } from './seen';
import { Notify } from './native';
import { loadLedger, loadPrefs, savePrefs, saveAsk, saveLedger, loadAsk } from './store';

const hook = {
  /** Turns both switches on, as if the soft-ask had been accepted (Android's permission is granted by the script with `pm grant`). */
  switchOn() {
    savePrefs({ draft: true, newDesigns: true, resetAt: 0 });
    saveAsk({ ...loadAsk(), done: true });
    return loadPrefs();
  },
  /** An unfinished draft on the phone: `have` of `total` photos filled. `updated` orders drafts (newest is nudged first). */
  async seedDraft(o: { tpl?: string; have?: number; total?: number; status?: 'draft' | 'saved'; updated?: number } = {}) {
    const t = TEMPLATES.find((x) => x.id === (o.tpl ?? 'w0-dump'));
    if (!t) throw new Error('no template ' + o.tpl);
    const json = encode(newDraft(t), () => 'none');
    const id = 'pqt' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
    await db.putDraft({ id, v: VERSION, tplId: t.id, json, updated: o.updated ?? Date.now(), status: o.status ?? 'draft', bytes: json.length, photoIds: [], have: o.have ?? 5, total: o.total ?? 8 });
    draftsChanged(true);
    return id;
  },
  /** Deletes drafts the way the app does (the notification code is told). */
  async deleteDraft(id: string) {
    await db.deleteDrafts([id]);
    draftsChanged(true);
  },
  /** Marks a draft "Saved ✓" without telling the notification code (as if it had been finished on another route), so its notification can still be tapped. */
  async finishQuietly(id: string) {
    const r = await db.getDraft(id);
    if (r) await db.putDraft({ ...r, status: 'saved' });
    draftsChanged(true);
  },
  /** Removes every draft (a clean start for the next scenario). */
  async clearDrafts() {
    await db.deleteDrafts((await db.listDrafts()).map((r) => r.id));
    draftsChanged(true);
  },
  /** What the web layer knows: ledger, switches, templates not yet seen. */
  state() {
    return { ledger: loadLedger(), prefs: loadPrefs(), unseen: unseenIds(), homeIds: HOME_IDS, seen: JSON.parse(localStorage.getItem(SEEN_KEY) || 'null') };
  },
  /** Pretends `id` is a template this phone has never shown (as after an update that adds it): takes it out of the seen list. Needs a cold start to show. */
  forgetSeen,
  clearLedger() {
    saveLedger([]);
  },
  /** What is waiting on the phone to ring. */
  pending: () => Notify.getPending(),
};

(window as unknown as { __pqTestNotify: typeof hook }).__pqTestNotify = hook;
console.log('[pqTest] notify hook ready');
