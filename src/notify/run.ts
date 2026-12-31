/**
 * Runs the plan on the phone (the web layer decides, the Notify plugin keeps and shows).
 *  - The app goes to the background (hidden / paused): plan from the drafts, the ledger and the templates not yet seen, write the words,
 *    and give the phone the whole list (it replaces what was waiting).
 *  - The app comes to the front (or starts): ask the phone what it did since, update the ledger, then cancel everything still waiting and clear
 *    the shade: the person is here.
 * Both go through one queue, so they never overlap. Nothing here touches the network.
 */
import { App as CapApp } from '@capacitor/app';
import * as db from '../drafts/db';
import { templateOf, VERSION } from '../drafts/codec';
import { commitDeletes } from '../drafts/store';
import { saver } from '../drafts/queue';
import { homeNameOf, notifNameOf } from '../ui/homeSplit';
import { draftCopy, newCopy, PUBLIC_DRAFT, PUBLIC_NEW, rotationOf } from './copy';
import { available, Notify, type NativeItem, type TapEvent } from './native';
import { applyTap, DEFAULTS, plan, prune, reconcile, TEST_CONFIG, type DraftInfo, type LedgerEntry, type Planned } from './plan';
import { refreshOs } from './ask';
import { unseenIds } from './seen';
import { loadLedger, loadPrefs, saveLedger } from './store';
import { routeOf, pushTap } from './tap';

const cfg = () => (__PQ_TEST__ ? TEST_CONFIG : DEFAULTS);

let chain: Promise<unknown> = Promise.resolve();
const queue = (fn: () => Promise<void>) => {
  chain = chain.then(fn).catch((e) => console.log('[postique] notify:', String(e)));
  return chain;
};

function toNative(p: Planned, recs: db.DraftRecord[]): NativeItem | null {
  if (p.kind === 'draft') {
    const r = recs.find((x) => x.id === p.draftId);
    if (!r) return null;
    const total = r.total ?? 0;
    // A post with the plain words is not called by the design's name.
    const c = draftCopy(r.plain ? 'post' : notifNameOf(r.tplId), Math.max(0, total - (r.have ?? 0)), total, rotationOf(r.id));
    return { id: p.id, kind: 'draft', at: p.at, draftId: r.id, ...c, publicTitle: PUBLIC_DRAFT.title, publicBody: PUBLIC_DRAFT.body };
  }
  const names = (p.ids ?? []).map(homeNameOf);
  return { id: p.id, kind: 'new', at: p.at, ids: p.ids, ...newCopy(names), publicTitle: PUBLIC_NEW.title, publicBody: PUBLIC_NEW.body };
}

async function leave() {
  if (!(await available())) return;
  const prefs = loadPrefs();
  if (!prefs.draft && !prefs.newDesigns) return;
  if (!(await Notify.areEnabled()).enabled) return;
  // What is on screen is written first: a post just edited, a delete just made.
  await commitDeletes().catch(() => undefined);
  await saver.flush(false).catch(() => false);
  const recs = await db.listDrafts().catch(() => [] as db.DraftRecord[]);
  const drafts: DraftInfo[] = recs.filter((r) => !!templateOf(r.tplId) && r.v <= VERSION).map((r) => ({ id: r.id, status: r.status, updated: r.updated }));
  const now = Date.now();
  // Planned-but-unsent entries are replaced by this plan.
  const kept = prune(loadLedger().filter((e) => e.state !== 'scheduled'), now, new Set(recs.map((r) => r.id)));
  const planned = plan(now, kept, drafts, unseenIds(), prefs, cfg());
  const items: NativeItem[] = [];
  const entries: LedgerEntry[] = [];
  for (const p of planned) {
    const it = toNative(p, recs);
    if (!it) continue;
    items.push(it);
    entries.push({ ...p, state: 'scheduled' });
  }
  // Saved first (the app may be frozen right after the call); taken back if the phone refused, so a nudge that never rang is not counted as sent.
  saveLedger([...kept, ...entries]);
  try {
    await Notify.schedule({ items });
  } catch {
    saveLedger(kept);
    return;
  }
  // Marked as accepted only once the phone lists them as waiting: reconcile() counts a due entry the phone no longer lists as delivered only then,
  // so an app that died before this point (list saved, phone never told) does not lose the draft's one nudge.
  try {
    const waiting = new Set((await Notify.getPending()).pending.map((x) => x.id));
    const accepted = new Set(entries.map((e) => e.id).filter((id) => waiting.has(id)));
    if (accepted.size) saveLedger(loadLedger().map((e) => (accepted.has(e.id) ? { ...e, armed: true } : e)));
  } catch {
    // Not marked: if it rings, the phone's delivered log says so; if not, the entry is dropped rather than counted.
  }
}

async function resume() {
  if (!(await available())) return;
  try {
    const [n] = await Promise.all([Notify.getPending(), refreshOs()]);
    saveLedger(reconcile(loadLedger(), n, Date.now()));
    if (n.delivered.length) await Notify.ackDelivered({ ids: n.delivered.map((d) => d.id) });
  } catch {
    // The ledger stays as it was; a lost count is better than a crash.
  }
  await Notify.cancelAll({ showing: true });
}

/** A tap: the ledger learns it (it ends the "ignored" streak) and the app is told where to go. */
export function recordTap(e: TapEvent) {
  const route = routeOf(e);
  void queue(async () => {
    if (e && typeof e.id === 'string' && (e.kind === 'draft' || e.kind === 'new')) {
      saveLedger(applyTap(loadLedger(), { id: e.id, kind: e.kind, draftId: e.draftId || undefined, ids: e.ids }, Date.now()));
    }
  });
  pushTap(route);
}

let started = false;
export function startRun() {
  if (started) return;
  started = true;
  // The page going hidden and the app pausing are the same moment seen from two sides: whichever comes second finds it already done.
  let away = false;
  const go = (hidden: boolean) => {
    if (hidden === away) return;
    away = hidden;
    void queue(hidden ? leave : resume);
  };
  document.addEventListener('visibilitychange', () => go(document.visibilityState === 'hidden'));
  void CapApp.addListener('pause', () => go(true));
  void CapApp.addListener('resume', () => go(false));
  // A cold start counts as coming to the front.
  void queue(resume);
}
